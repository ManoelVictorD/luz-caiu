import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { SCENARIOS, runScenario } from "./engine.js";
import { OutageDetector } from "./outage.js";
import { isLocalWebhookUrl, parseCommand, parseTelemetry } from "./telemetry.js";

// ESP-14 (23/12/2026): camadas que a matriz agrupava ou omitia,
// agora com teste executavel rodando no CI do simulador.
const WALL0 = Date.UTC(2026, 11, 7, 20, 42, 0);

describe("ESP-14 estresse, soak e spike do detector", () => {
  it("estresse: 100 mil samples sem degradar nem inventar queda", () => {
    const detector = new OutageDetector();
    const inicio = performance.now();
    for (let i = 0; i < 100_000; i++) {
      detector.feed({ monoMs: i * 100, wallMs: WALL0 + i * 100, mains: true });
    }
    expect(detector.outageCount).toBe(0);
    expect(detector.currentState).toBe("com-energia");
    expect(performance.now() - inicio).toBeLessThan(5_000);
  });

  it("soak: cenario completo repetido 200 vezes, resultado estavel", () => {
    const cenario = SCENARIOS.find((s) => s.id === "apagao-grande-sp");
    if (!cenario) throw new Error("cenario ausente");
    let eventos = 0;
    for (let i = 0; i < 200; i++) {
      eventos = runScenario(cenario, WALL0).events.length;
    }
    expect(eventos).toBeGreaterThan(0);
    expect(runScenario(cenario, WALL0).events).toHaveLength(eventos);
  });

  it("spike: rajada de oscilacao vira oscilacao, nunca apagao falso", () => {
    const detector = new OutageDetector();
    let mono = 0;
    for (let i = 0; i < 2_000; i++) {
      mono += 50;
      detector.feed({ monoMs: mono, wallMs: WALL0 + mono, mains: i % 2 === 0 });
    }
    mono += 100;
    detector.feed({ monoMs: mono, wallMs: WALL0 + mono, mains: true });
    mono += 20_000;
    detector.feed({ monoMs: mono, wallMs: WALL0 + mono, mains: true });
    expect(detector.outageCount).toBe(0);
    expect(detector.currentState).toBe("com-energia");
  });
});

describe("ESP-14 pentest interno: rede hostil recusada", () => {
  it("telemetria e comando fora do contrato sao recusados", () => {
    expect(parseTelemetry(null)).toBeNull();
    expect(parseTelemetry({ deviceId: "x".repeat(500), mains: true, state: "sem-energia", openOutageMs: 0, clockStatus: "sincronizado", ts: 1 })).toBeNull();
    expect(parseTelemetry({ deviceId: "a", mains: "sim", state: "sem-energia", openOutageMs: 0, clockStatus: "sincronizado", ts: 1 })).toBeNull();
    expect(parseCommand({ action: "apagar-tudo" })).toBeNull();
    expect(parseCommand({ action: "testar" })).toEqual({ action: "testar" });
  });

  it("webhook so local: SSRF para a internet e recusado", () => {
    expect(isLocalWebhookUrl("http://192.168.0.10/hook")).toBe(true);
    expect(isLocalWebhookUrl("https://exemplo.invalid/hook")).toBe(false);
    expect(isLocalWebhookUrl("http://usuario:senha@192.168.0.10/hook")).toBe(false);
    expect(isLocalWebhookUrl("file:///etc/passwd")).toBe(false);
  });
});

describe("ESP-14 i18n, dispositivo e responsivo", () => {
  it("painel pt-BR com viewport e breakpoints de tablet e celular", () => {
    const html = readFileSync(new URL("../../web/index.html", import.meta.url), "utf8");
    expect(html).toContain('lang="pt-BR"');
    expect(html).toContain('name="viewport"');
    const css = readFileSync(new URL("../../web/src/styles.css", import.meta.url), "utf8");
    expect(css).toContain("@media (max-width: 960px)");
    expect(css).toContain("@media (max-width: 640px)");
    expect(css).toContain("prefers-reduced-motion");
  });
});
