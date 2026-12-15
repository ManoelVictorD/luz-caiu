// luz-caiu — detecção de queda e retorno de energia (lógica pura).
//
// O problema que esta máquina de estados resolve: a rede pisca. Uma
// oscilação de 200 ms não é um apagão, e um retorno que cai de novo em
// 3 s não é um retorno. Sem debounce, o registro vira ruído e o dossiê
// perde credibilidade na distribuidora.
//
// Regras:
// - Queda só é CONFIRMADA após `confirmOutageMs` contínuos sem energia;
//   o instante registrado é o do PRIMEIRO sample sem energia (não o da
//   confirmação) — é quando a luz caiu de verdade.
// - Retorno só é confirmado após `confirmRestoreMs` contínuos com
//   energia; o instante registrado é o do primeiro sample com energia.
// - Ausência mais curta que a confirmação é OSCILAÇÃO: contada à parte,
//   nunca vira evento de queda (mas fica no histórico como qualidade).
// - A DURAÇÃO é sempre medida no relógio monotônico (millis), nunca no
//   relógio de parede: NTP pode corrigir a hora no meio do apagão e a
//   duração não pode andar para trás. O horário de parede é registrado
//   para o dossiê, com a marca de confiabilidade vinda de clock.ts.
// - Sample inválido (NaN, monotônico andando para trás) é ignorado e
//   contado como falha — nunca quebra, nunca inventa evento (A10).

export interface Sample {
  /** Relógio monotônico em ms (millis do ESP32 / performance.now). */
  monoMs: number;
  /** Horário de parede em ms desde a epoch, ou null sem relógio. */
  wallMs: number | null;
  /** true = há energia na entrada monitorada. */
  mains: boolean;
}

export type OutageEventType = "queda" | "retorno" | "oscilacao";

export interface OutageEvent {
  type: OutageEventType;
  /** Instante monotônico do início da transição. */
  atMonoMs: number;
  /** Horário de parede do início, ou null se o relógio estava incerto. */
  atWallMs: number | null;
  /** Só em "retorno" e "oscilacao": duração medida no monotônico. */
  durationMs?: number;
}

export interface DetectorConfig {
  confirmOutageMs: number;
  confirmRestoreMs: number;
}

export const DEFAULT_CONFIG: DetectorConfig = {
  confirmOutageMs: 5_000,
  confirmRestoreMs: 10_000,
};

export type DetectorState =
  | "com-energia"
  | "suspeita-queda"
  | "sem-energia"
  | "suspeita-retorno";

export class OutageDetector {
  private readonly config: DetectorConfig;
  private state: DetectorState = "com-energia";
  private transitionStartMono = 0;
  private transitionStartWall: number | null = null;
  private outageStartMono = 0;
  private outageStartWall: number | null = null;
  private lastMono: number | null = null;
  private invalid = 0;
  private flickers = 0;
  private outages = 0;

  constructor(config: Partial<DetectorConfig> = {}) {
    const confirmOutageMs = config.confirmOutageMs ?? DEFAULT_CONFIG.confirmOutageMs;
    const confirmRestoreMs = config.confirmRestoreMs ?? DEFAULT_CONFIG.confirmRestoreMs;
    if (!Number.isFinite(confirmOutageMs) || confirmOutageMs < 0 || confirmOutageMs > 600_000) {
      throw new RangeError("confirmOutageMs fora da faixa (0–600000)");
    }
    if (!Number.isFinite(confirmRestoreMs) || confirmRestoreMs < 0 || confirmRestoreMs > 600_000) {
      throw new RangeError("confirmRestoreMs fora da faixa (0–600000)");
    }
    this.config = { confirmOutageMs, confirmRestoreMs };
  }

  get currentState(): DetectorState {
    return this.state;
  }

  get invalidSamples(): number {
    return this.invalid;
  }

  get flickerCount(): number {
    return this.flickers;
  }

  get outageCount(): number {
    return this.outages;
  }

  /** Duração da queda em andamento (0 se há energia). */
  openOutageMs(nowMonoMs: number): number {
    if (this.state !== "sem-energia" && this.state !== "suspeita-retorno") return 0;
    return Math.max(0, nowMonoMs - this.outageStartMono);
  }

  get openOutageStartWallMs(): number | null {
    return this.state === "sem-energia" || this.state === "suspeita-retorno"
      ? this.outageStartWall
      : null;
  }

  /** Alimenta um sample; devolve os eventos confirmados por ele. */
  feed(sample: Sample): OutageEvent[] {
    if (
      !Number.isFinite(sample.monoMs) ||
      sample.monoMs < 0 ||
      (this.lastMono !== null && sample.monoMs < this.lastMono)
    ) {
      this.invalid += 1;
      return [];
    }
    this.lastMono = sample.monoMs;
    const wall =
      sample.wallMs !== null && Number.isFinite(sample.wallMs) && sample.wallMs > 0
        ? sample.wallMs
        : null;
    const events: OutageEvent[] = [];

    switch (this.state) {
      case "com-energia":
        if (!sample.mains) {
          this.state = "suspeita-queda";
          this.transitionStartMono = sample.monoMs;
          this.transitionStartWall = wall;
          events.push(...this.maybeConfirmOutage(sample.monoMs));
        }
        break;
      case "suspeita-queda":
        if (sample.mains && sample.monoMs - this.transitionStartMono >= this.config.confirmOutageMs) {
          // Samples esparsos: a energia voltou depois do tempo de
          // confirmação sem sample intermediário — foi queda de verdade,
          // e o retorno entra em confirmação a partir de agora.
          events.push(...this.maybeConfirmOutage(sample.monoMs));
          this.state = "suspeita-retorno";
          this.transitionStartMono = sample.monoMs;
          this.transitionStartWall = wall;
        } else if (sample.mains) {
          // Voltou antes de confirmar: oscilação, não apagão.
          this.flickers += 1;
          events.push({
            type: "oscilacao",
            atMonoMs: this.transitionStartMono,
            atWallMs: this.transitionStartWall,
            durationMs: sample.monoMs - this.transitionStartMono,
          });
          this.state = "com-energia";
        } else {
          events.push(...this.maybeConfirmOutage(sample.monoMs));
        }
        break;
      case "sem-energia":
        if (sample.mains) {
          this.state = "suspeita-retorno";
          this.transitionStartMono = sample.monoMs;
          this.transitionStartWall = wall;
          events.push(...this.maybeConfirmRestore(sample.monoMs));
        }
        break;
      case "suspeita-retorno":
        if (!sample.mains && sample.monoMs - this.transitionStartMono >= this.config.confirmRestoreMs) {
          // Samples esparsos: o retorno já tinha se confirmado antes de
          // cair de novo — fecha a queda e abre suspeita de nova queda.
          events.push(...this.maybeConfirmRestore(sample.monoMs));
          this.state = "suspeita-queda";
          this.transitionStartMono = sample.monoMs;
          this.transitionStartWall = wall;
        } else if (!sample.mains) {
          // Retorno instável: continua a MESMA queda, sem evento novo.
          this.state = "sem-energia";
        } else {
          events.push(...this.maybeConfirmRestore(sample.monoMs));
        }
        break;
    }
    return events;
  }

  private maybeConfirmOutage(nowMonoMs: number): OutageEvent[] {
    if (nowMonoMs - this.transitionStartMono < this.config.confirmOutageMs) return [];
    this.state = "sem-energia";
    this.outageStartMono = this.transitionStartMono;
    this.outageStartWall = this.transitionStartWall;
    this.outages += 1;
    return [
      {
        type: "queda",
        atMonoMs: this.outageStartMono,
        atWallMs: this.outageStartWall,
      },
    ];
  }

  private maybeConfirmRestore(nowMonoMs: number): OutageEvent[] {
    if (nowMonoMs - this.transitionStartMono < this.config.confirmRestoreMs) return [];
    const durationMs = this.transitionStartMono - this.outageStartMono;
    const event: OutageEvent = {
      type: "retorno",
      atMonoMs: this.transitionStartMono,
      atWallMs: this.transitionStartWall,
      durationMs,
    };
    this.state = "com-energia";
    return [event];
  }
}

/** Formata duração em pt-BR: "2 h 14 min", "47 min", "38 s". */
export function formatDuration(durationMs: number): string {
  if (!Number.isFinite(durationMs) || durationMs < 0) return "duração desconhecida";
  const totalSeconds = Math.round(durationMs / 1000);
  if (totalSeconds < 60) return `${totalSeconds} s`;
  const totalMinutes = Math.floor(totalSeconds / 60);
  if (totalMinutes < 60) return `${totalMinutes} min`;
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;
  if (hours < 48) return minutes === 0 ? `${hours} h` : `${hours} h ${minutes} min`;
  const days = Math.floor(hours / 24);
  const restHours = hours % 24;
  return restHours === 0 ? `${days} d` : `${days} d ${restHours} h`;
}

/** Horário de parede em pt-BR (America/Sao_Paulo) ou marca de incerteza. */
export function formatWall(wallMs: number | null): string {
  if (wallMs === null || !Number.isFinite(wallMs)) return "horário incerto (relógio sem sincronia)";
  return new Intl.DateTimeFormat("pt-BR", {
    timeZone: "America/Sao_Paulo",
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: false,
  }).format(new Date(wallMs));
}
