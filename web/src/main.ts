// luz-caiu — painel web + simulador sem hardware.
//
// O mesmo motor do firmware (simulator/src) roda aqui: desligue a
// "energia" no interruptor, veja a queda ser confirmada, os alertas
// chegarem no celular simulado e o dossiê nascer pronto. Cenários
// reencenam apagões reais em segundos.
//
// Frame-buster (A7/A39): o GitHub Pages não permite header
// Content-Security-Policy com frame-ancestors; sem essa diretiva na
// meta (ela geraria mensagem no console) e com esta trava, o site
// nunca roda dentro de um iframe de terceiros.
if (window.top !== null && window.top !== window.self) {
  window.top.location.href = window.self.location.href;
}

import {
  OutageDetector,
  SCENARIOS,
  buildDossier,
  dueAlerts,
  formatDuration,
  formatWall,
  pairOutages,
  restoreAlert,
  runScenario,
  summarize,
  type OutageEvent,
} from "../../simulator/src/index.js";

const app = document.getElementById("app");
if (!app) throw new Error("elemento #app ausente");

const START_WALL = Date.UTC(2026, 11, 7, 20, 42, 0); // 07/12/2026 17h42 -03

let detector = new OutageDetector();
let events: OutageEvent[] = [];
let mains = true;
let monoMs = 0;
let clockSynced = true;
let speed = 60; // 1 s real = 60 s simulados
let sentAlerts = new Set<string>();
let notifications: { title: string; body: string }[] = [];
let timer: number | null = null;

app.innerHTML = `
<header class="hero">
  <p class="kicker">IoT · ESP32 · prova do apagão</p>
  <h1>Luz Caiu</h1>
  <p class="sub">Em 07/12/2026, <strong>760.845 imóveis</strong> ficaram sem luz na Grande SP.
  Quem não tem prova do tempo sem energia não consegue compensação nem ressarcimento do aparelho queimado.
  O luz-caiu registra queda e retorno com horário, alerta no celular e monta o dossiê pronto
  para a distribuidora, a ANEEL e o Procon.</p>
  <p class="warn">Protótipo caseiro — não é medidor certificado. Segurança elétrica:
  nunca ligue o ESP32 direto na rede; a detecção é por sensor isolado (ver README).</p>
</header>

<section class="panel" aria-label="Simulador ao vivo">
  <div class="panel-head">
    <h2>Simulador ao vivo</h2>
    <span id="clock-badge" class="badge ok">relógio sincronizado (NTP)</span>
  </div>
  <div class="live-grid">
    <div class="switch-box">
      <button id="power" class="power on" aria-pressed="true" data-preset="1">
        <span class="power-icon" aria-hidden="true">⏻</span>
        <span id="power-label">Energia ligada</span>
      </button>
      <p class="hint">Toque para simular a queda. A confirmação leva 5 s simulados;
      piscadas curtas viram oscilação, não apagão.</p>
      <label class="field">Velocidade
        <select id="speed">
          <option value="1">tempo real</option>
          <option value="60" selected>60× (1 min por segundo)</option>
          <option value="600">600× (10 min por segundo)</option>
        </select>
      </label>
      <label class="check">
        <input type="checkbox" id="clock" checked /> Relógio sincronizado por NTP
      </label>
      <button id="reset" class="ghost">Recomeçar simulação</button>
    </div>
    <div class="status-box">
      <p class="status-label">Estado agora</p>
      <p id="state" class="state on">Com energia</p>
      <p id="elapsed" class="elapsed">—</p>
      <div class="stats">
        <div><strong id="stat-outages">0</strong><span>quedas</span></div>
        <div><strong id="stat-flickers">0</strong><span>oscilações</span></div>
        <div><strong id="stat-total">0 s</strong><span>total sem luz</span></div>
        <div><strong id="stat-longest">0 s</strong><span>maior queda</span></div>
      </div>
      <svg class="chart" id="timeline" viewBox="0 0 600 90" role="img"
           aria-label="Linha do tempo de energia"></svg>
    </div>
    <div class="phone" aria-label="Alertas no celular (simulado)">
      <p class="phone-title">Celular</p>
      <div id="notifications" class="notifications">
        <p class="empty">Nenhum alerta ainda. Derrube a energia e veja.</p>
      </div>
    </div>
  </div>
</section>

<section class="panel" aria-label="Cenários">
  <h2>Cenários (sem hardware)</h2>
  <div class="scenarios" id="scenarios"></div>
  <p id="scenario-result" class="scenario-result"></p>
</section>

<section class="panel" aria-label="Dossiê">
  <h2>Dossiê pronto para reclamar</h2>
  <p class="hint">Preencha e gere: o texto sai completo, com horários, durações,
  canais e checklist de documentos. Nada sai do seu navegador.</p>
  <div class="form-grid">
    <label class="field">Nome do titular <input id="f-titular" autocomplete="name" /></label>
    <label class="field">Endereço <input id="f-endereco" autocomplete="street-address" /></label>
    <label class="field">Unidade consumidora <input id="f-uc" inputmode="numeric" /></label>
    <label class="field">Distribuidora <input id="f-dist" /></label>
    <label class="field">Protocolo (se já abriu) <input id="f-protocolo" /></label>
    <label class="field">Prejuízos <input id="f-prejuizos" placeholder="ex.: geladeira queimou" /></label>
  </div>
  <div class="actions">
    <button id="gen" class="primary">Gerar dossiê</button>
    <button id="copy" class="ghost">Copiar</button>
    <button id="download" class="ghost">Baixar .txt</button>
    <span id="copy-feedback" role="status"></span>
  </div>
  <textarea id="dossier" rows="18" readonly aria-label="Texto do dossiê"></textarea>
</section>

<section class="panel" aria-label="Como funciona">
  <h2>Como funciona no hardware</h2>
  <ol class="steps">
    <li><strong>Sensor isolado</strong> detecta a presença de energia sem tocar na rede
    (optoacoplador ou fonte USB monitorada). O ESP32 roda em power bank para sobreviver ao apagão.</li>
    <li><strong>Debounce honesto:</strong> queda confirmada após 5 s, retorno após 10 s estáveis;
    piscada vira oscilação registrada, não apagão inventado.</li>
    <li><strong>Relógio com consciência:</strong> NTP quando há Wi-Fi; sem sincronia, o dossiê
    declara o horário incerto — a duração, medida no relógio monotônico, continua exata.</li>
    <li><strong>Alertas sem spam:</strong> caiu, 30 min, 2 h, 6 h e voltou — uma vez cada,
    por MQTT/webhook só na rede local.</li>
  </ol>
</section>

<footer>
  <p>Projeto aberto (MIT) de Manoel Victor Duarte ·
  <a href="https://github.com/ManoelVictorD/luz-caiu">github.com/ManoelVictorD/luz-caiu</a> ·
  Firmware ESP32 + simulador testado. Auxílio de registro do consumidor —
  não substitui a medição oficial da distribuidora.</p>
</footer>`;

const $ = <T extends HTMLElement>(id: string): T => {
  const el = document.getElementById(id);
  if (!el) throw new Error(`#${id} ausente`);
  return el as T;
};

const STATE_LABEL: Record<string, string> = {
  "com-energia": "Com energia",
  "suspeita-queda": "Confirmando a queda…",
  "sem-energia": "SEM ENERGIA",
  "suspeita-retorno": "Confirmando o retorno…",
};

function notify(title: string, body: string): void {
  notifications = [{ title, body }, ...notifications].slice(0, 8);
  // DOM + textContent (A88): título/corpo nunca viram HTML.
  const box = $("notifications");
  box.replaceChildren(
    ...notifications.map((n) => {
      const article = document.createElement("article");
      article.className = "notif";
      const strong = document.createElement("strong");
      strong.textContent = n.title;
      const p = document.createElement("p");
      p.textContent = n.body;
      article.append(strong, p);
      return article;
    }),
  );
}

function renderTimeline(): void {
  const svg = $("timeline");
  const width = 600;
  const horizon = Math.max(monoMs, 60_000);
  const x = (ms: number): number => (ms / horizon) * (width - 16) + 8;
  const ns = "http://www.w3.org/2000/svg";
  const rect = (rx: number, w: number, cls: string): SVGRectElement => {
    const el = document.createElementNS(ns, "rect");
    el.setAttribute("x", String(rx));
    el.setAttribute("y", "30");
    el.setAttribute("width", String(w));
    el.setAttribute("height", "26");
    el.setAttribute("rx", cls === "tl-flicker" ? "3" : "6");
    el.setAttribute("class", cls);
    return el;
  };
  const nodes: Node[] = [rect(8, width - 16, "tl-on")];
  let openStart: number | null = null;
  for (const event of events) {
    if (event.type === "queda") openStart = event.atMonoMs;
    if (event.type === "retorno" && openStart !== null) {
      nodes.push(rect(x(openStart), Math.max(2, x(event.atMonoMs) - x(openStart)), "tl-off"));
      openStart = null;
    }
    if (event.type === "oscilacao") nodes.push(rect(x(event.atMonoMs), 3, "tl-flicker"));
  }
  if (openStart !== null) {
    nodes.push(rect(x(openStart), Math.max(2, x(monoMs) - x(openStart)), "tl-off"));
  }
  const texto = (tx: number, anchor: string | null, conteudo: string): SVGTextElement => {
    const el = document.createElementNS(ns, "text");
    el.setAttribute("x", String(tx));
    el.setAttribute("y", anchor ? "78" : "18");
    if (anchor) el.setAttribute("text-anchor", anchor);
    el.setAttribute("class", "tl-text");
    el.textContent = conteudo;
    return el;
  };
  nodes.push(texto(8, null, formatWall(clockSynced ? START_WALL : null)));
  nodes.push(texto(width - 8, "end", `agora: ${formatDuration(monoMs)} de simulação`));
  svg.replaceChildren(...nodes);
}

function render(): void {
  const state = detector.currentState;
  const stateEl = $("state");
  stateEl.textContent = STATE_LABEL[state] ?? state;
  stateEl.className = `state ${state === "sem-energia" ? "off" : mains ? "on" : "suspect"}`;
  const open = detector.openOutageMs(monoMs);
  $("elapsed").textContent =
    open > 0
      ? `há ${formatDuration(open)} sem luz (desde ${formatWall(detector.openOutageStartWallMs)})`
      : "rede estável no momento";
  const summary = summarize(events, Math.max(monoMs, 1));
  $("stat-outages").textContent = String(summary.outageCount);
  $("stat-flickers").textContent = String(summary.flickerCount);
  $("stat-total").textContent = formatDuration(summary.totalOutageMs);
  $("stat-longest").textContent = formatDuration(summary.longestMs);
  const badge = $("clock-badge");
  badge.textContent = clockSynced
    ? "relógio sincronizado (NTP)"
    : "sem relógio — horário incerto, duração exata";
  badge.className = `badge ${clockSynced ? "ok" : "bad"}`;
  renderTimeline();
}

function tick(): void {
  const stepMs = 250 * speed; // 4 ticks por segundo real
  const samples = Math.max(1, Math.round(stepMs / 1000));
  for (let i = 0; i < samples; i += 1) {
    monoMs += stepMs / samples;
    const emitted = detector.feed({
      monoMs,
      wallMs: clockSynced ? START_WALL + monoMs : null,
      mains,
    });
    for (const event of emitted) {
      events.push(event);
      if (event.type === "queda") {
        sentAlerts = new Set<string>();
        for (const alert of dueAlerts(0, sentAlerts)) {
          sentAlerts.add(alert.key);
          notify(alert.title, alert.body);
        }
      }
      if (event.type === "retorno") {
        const alert = restoreAlert(event.durationMs ?? 0);
        notify(alert.title, alert.body);
      }
    }
  }
  if (detector.currentState === "sem-energia") {
    for (const alert of dueAlerts(detector.openOutageMs(monoMs), sentAlerts)) {
      sentAlerts.add(alert.key);
      notify(alert.title, alert.body);
    }
  }
  render();
}

function startTimer(): void {
  if (timer !== null) window.clearInterval(timer);
  timer = window.setInterval(tick, 250);
}

$("power").addEventListener("click", () => {
  mains = !mains;
  const button = $("power");
  button.className = `power ${mains ? "on" : "off"}`;
  button.setAttribute("aria-pressed", String(mains));
  $("power-label").textContent = mains ? "Energia ligada" : "Energia cortada";
  tick();
});

$("speed").addEventListener("change", () => {
  speed = Number(($("speed") as HTMLSelectElement).value) || 60;
});

$("clock").addEventListener("change", () => {
  clockSynced = ($("clock") as HTMLInputElement).checked;
  render();
});

$("reset").addEventListener("click", () => {
  detector = new OutageDetector();
  events = [];
  monoMs = 0;
  mains = true;
  sentAlerts = new Set<string>();
  notifications = [];
  const vazio = document.createElement("p");
  vazio.className = "empty";
  vazio.textContent = "Nenhum alerta ainda. Derrube a energia e veja.";
  $("notifications").replaceChildren(vazio);
  const button = $("power");
  button.className = "power on";
  button.setAttribute("aria-pressed", "true");
  $("power-label").textContent = "Energia ligada";
  render();
});

const scenariosEl = $("scenarios");
for (const scenario of SCENARIOS) {
  const button = document.createElement("button");
  button.className = "scenario";
  button.dataset.scenario = scenario.id;
  const tituloCenario = document.createElement("strong");
  tituloCenario.textContent = scenario.title;
  const descCenario = document.createElement("span");
  descCenario.textContent = scenario.description;
  button.append(tituloCenario, descCenario);
  button.addEventListener("click", () => {
    const { events: scenarioEvents, observedMs } = runScenario(scenario, START_WALL);
    events = scenarioEvents;
    monoMs = observedMs;
    clockSynced = scenario.clockSynced;
    ($("clock") as HTMLInputElement).checked = clockSynced;
    const summary = summarize(events, observedMs);
    $("scenario-result").textContent =
      `${scenario.title}: ${summary.outageCount} queda(s), ` +
      `${summary.flickerCount} oscilação(ões), total ${formatDuration(summary.totalOutageMs)} sem luz, ` +
      `maior queda ${formatDuration(summary.longestMs)}` +
      (summary.availabilityPct !== null
        ? `, disponibilidade ${summary.availabilityPct.toFixed(2).replace(".", ",")}% no período.`
        : ".");
    render();
  });
  scenariosEl.appendChild(button);
}

function dossierText(): string {
  return buildDossier({
    titular: ($("f-titular") as HTMLInputElement).value,
    endereco: ($("f-endereco") as HTMLInputElement).value,
    unidadeConsumidora: ($("f-uc") as HTMLInputElement).value,
    distribuidora: ($("f-dist") as HTMLInputElement).value,
    protocolo: ($("f-protocolo") as HTMLInputElement).value,
    prejuizos: ($("f-prejuizos") as HTMLInputElement).value,
    records: pairOutages(events),
    flickerCount: summarize(events, Math.max(monoMs, 1)).flickerCount,
    clockStatus: clockSynced ? "sincronizado" : "sem-relogio",
    generatedAtWallMs: START_WALL + monoMs,
  });
}

$("gen").addEventListener("click", () => {
  ($("dossier") as HTMLTextAreaElement).value = dossierText();
});

$("copy").addEventListener("click", () => {
  const area = $("dossier") as HTMLTextAreaElement;
  if (!area.value) area.value = dossierText();
  area.select();
  const done = (): void => {
    $("copy-feedback").textContent = "Dossiê copiado.";
  };
  if (navigator.clipboard?.writeText) {
    navigator.clipboard.writeText(area.value).then(done, () => {
      document.execCommand("copy");
      done();
    });
  } else {
    document.execCommand("copy");
    done();
  }
});

$("download").addEventListener("click", () => {
  const area = $("dossier") as HTMLTextAreaElement;
  if (!area.value) area.value = dossierText();
  const blob = new Blob([area.value], { type: "text/plain;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = "dossie-luz-caiu.txt";
  link.click();
  URL.revokeObjectURL(url);
});

render();
startTimer();

// Estado carregando (A95): inicialização concluída — remove o skeleton
// inicial do HTML (sem ele, a tela nunca fica presa em "Carregando…").
document.querySelector('[data-estado="carregando"]')?.remove();
