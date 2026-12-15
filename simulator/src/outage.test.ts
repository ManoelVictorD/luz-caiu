import { describe, expect, it } from "vitest";
import { OutageDetector, formatDuration, formatWall, type Sample } from "./outage.js";

const WALL0 = Date.UTC(2026, 11, 7, 20, 42, 0); // 17h42 em São Paulo

function feedRange(
  detector: OutageDetector,
  fromSec: number,
  toSec: number,
  mains: boolean,
  wall = true,
) {
  const events = [];
  for (let s = fromSec; s <= toSec; s += 1) {
    const sample: Sample = {
      monoMs: s * 1000,
      wallMs: wall ? WALL0 + s * 1000 : null,
      mains,
    };
    events.push(...detector.feed(sample));
  }
  return events;
}

describe("OutageDetector", () => {
  it("confirma queda após 5 s e registra o instante do primeiro sample sem energia", () => {
    const d = new OutageDetector();
    expect(feedRange(d, 0, 9, true)).toEqual([]);
    expect(feedRange(d, 10, 14, false)).toEqual([]); // ainda suspeita
    const events = feedRange(d, 15, 20, false);
    expect(events).toHaveLength(1);
    expect(events[0]?.type).toBe("queda");
    expect(events[0]?.atMonoMs).toBe(10_000);
    expect(events[0]?.atWallMs).toBe(WALL0 + 10_000);
    expect(d.currentState).toBe("sem-energia");
  });

  it("oscilação curta não vira queda, mas é contada", () => {
    const d = new OutageDetector();
    feedRange(d, 0, 9, true);
    feedRange(d, 10, 12, false);
    const events = feedRange(d, 13, 30, true);
    expect(events).toHaveLength(1);
    expect(events[0]?.type).toBe("oscilacao");
    expect(events[0]?.durationMs).toBe(3_000);
    expect(d.flickerCount).toBe(1);
    expect(d.outageCount).toBe(0);
  });

  it("retorno exige 10 s estáveis e a duração é monotônica exata", () => {
    const d = new OutageDetector();
    feedRange(d, 0, 9, true);
    feedRange(d, 10, 3_609, false); // 1 h sem luz
    expect(feedRange(d, 3_610, 3_618, true)).toEqual([]);
    const events = feedRange(d, 3_619, 3_620, true);
    // confirma no sample em que completa 10 s desde o 1º com energia (3610→3620)
    const retorno = events.find((e) => e.type === "retorno");
    expect(retorno?.atMonoMs).toBe(3_610_000);
    expect(retorno?.durationMs).toBe(3_600_000);
  });

  it("retorno instável continua a mesma queda, sem evento duplicado", () => {
    const d = new OutageDetector();
    feedRange(d, 0, 9, true);
    const queda = feedRange(d, 10, 100, false);
    expect(queda.filter((e) => e.type === "queda")).toHaveLength(1);
    feedRange(d, 101, 104, true); // tentou voltar
    feedRange(d, 105, 200, false); // caiu de novo: mesma queda
    expect(d.outageCount).toBe(1);
    const events = feedRange(d, 201, 220, true);
    const retorno = events.find((e) => e.type === "retorno");
    expect(retorno?.durationMs).toBe(191_000); // 10s → 201s
  });

  it("sem relógio: evento com wallMs null, duração intacta", () => {
    const d = new OutageDetector();
    feedRange(d, 0, 9, true, false);
    const queda = feedRange(d, 10, 30, false, false);
    expect(queda[0]?.atWallMs).toBeNull();
    const events = feedRange(d, 31, 60, true, false);
    expect(events.find((e) => e.type === "retorno")?.durationMs).toBe(21_000);
  });

  it("sample inválido é ignorado e contado, nunca quebra", () => {
    const d = new OutageDetector();
    feedRange(d, 0, 9, true);
    expect(d.feed({ monoMs: Number.NaN, wallMs: null, mains: false })).toEqual([]);
    expect(d.feed({ monoMs: -5, wallMs: null, mains: false })).toEqual([]);
    expect(d.feed({ monoMs: 5_000, wallMs: null, mains: false })).toEqual([]); // monotônico p/ trás
    expect(d.invalidSamples).toBe(3);
    expect(d.currentState).toBe("com-energia");
  });

  it("openOutageMs mede a queda em andamento", () => {
    const d = new OutageDetector();
    feedRange(d, 0, 9, true);
    feedRange(d, 10, 30, false);
    expect(d.openOutageMs(70_000)).toBe(60_000);
    feedRange(d, 31, 60, true);
    expect(d.openOutageMs(70_000)).toBe(0);
  });

  it("samples esparsos: volta após a confirmação é queda, não oscilação", () => {
    const d = new OutageDetector();
    d.feed({ monoMs: 0, wallMs: WALL0, mains: true });
    d.feed({ monoMs: 10_000, wallMs: WALL0 + 10_000, mains: false });
    const events = d.feed({ monoMs: 70_000, wallMs: WALL0 + 70_000, mains: true });
    expect(events.map((e) => e.type)).toEqual(["queda"]);
    const retorno = d.feed({ monoMs: 85_000, wallMs: WALL0 + 85_000, mains: true });
    expect(retorno[0]?.type).toBe("retorno");
    expect(retorno[0]?.durationMs).toBe(60_000);
    expect(d.flickerCount).toBe(0);
  });

  it("config fora da faixa é rejeitada", () => {
    expect(() => new OutageDetector({ confirmOutageMs: -1 })).toThrow(RangeError);
    expect(() => new OutageDetector({ confirmRestoreMs: Number.NaN })).toThrow(RangeError);
  });
});

describe("formatDuration / formatWall", () => {
  it("formata durações em pt-BR", () => {
    expect(formatDuration(38_000)).toBe("38 s");
    expect(formatDuration(47 * 60_000)).toBe("47 min");
    expect(formatDuration((2 * 60 + 14) * 60_000)).toBe("2 h 14 min");
    expect(formatDuration(3 * 3_600_000)).toBe("3 h");
    expect(formatDuration(50 * 3_600_000)).toBe("2 d 2 h");
    expect(formatDuration(-1)).toBe("duração desconhecida");
    expect(formatDuration(Number.NaN)).toBe("duração desconhecida");
  });

  it("formata parede em America/Sao_Paulo e marca incerteza", () => {
    expect(formatWall(WALL0)).toContain("07/12/2026");
    expect(formatWall(WALL0)).toContain("17:42:00");
    expect(formatWall(null)).toContain("incerto");
  });
});
