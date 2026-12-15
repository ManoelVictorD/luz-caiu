import { describe, expect, it } from "vitest";
import { assessClock, detectClockJump, WALL_FLOOR_MS } from "./clock.js";

const WALL = Date.UTC(2026, 11, 7, 20, 42, 0);

describe("assessClock", () => {
  it("sincronizado recente", () => {
    expect(assessClock({ wallMs: WALL, monoMs: 60_000, lastSyncMonoMs: 0 })).toBe("sincronizado");
  });
  it("sincronia velha (>24 h) vira incerto", () => {
    expect(
      assessClock({ wallMs: WALL, monoMs: 25 * 3_600_000, lastSyncMonoMs: 0 }),
    ).toBe("incerto");
  });
  it("nunca sincronizou = sem-relogio", () => {
    expect(assessClock({ wallMs: WALL, monoMs: 0, lastSyncMonoMs: null })).toBe("sem-relogio");
  });
  it("parede absurda (boot sem NTP) = sem-relogio", () => {
    expect(
      assessClock({ wallMs: WALL_FLOOR_MS - 1, monoMs: 0, lastSyncMonoMs: 0 }),
    ).toBe("sem-relogio");
    expect(assessClock({ wallMs: null, monoMs: 0, lastSyncMonoMs: 0 })).toBe("sem-relogio");
    expect(assessClock({ wallMs: Number.NaN, monoMs: 0, lastSyncMonoMs: 0 })).toBe("sem-relogio");
  });
});

describe("detectClockJump", () => {
  it("passagem normal não é salto", () => {
    expect(
      detectClockJump({ wallMs: WALL, monoMs: 0 }, { wallMs: WALL + 60_000, monoMs: 60_000 }),
    ).toBe(false);
  });
  it("correção de NTP de 5 min é salto", () => {
    expect(
      detectClockJump(
        { wallMs: WALL, monoMs: 0 },
        { wallMs: WALL + 60_000 + 300_000, monoMs: 60_000 },
      ),
    ).toBe(true);
  });
  it("parede andando para trás é salto", () => {
    expect(
      detectClockJump({ wallMs: WALL, monoMs: 0 }, { wallMs: WALL - 10_000, monoMs: 60_000 }),
    ).toBe(true);
  });
  it("sem parede não há salto detectável", () => {
    expect(detectClockJump({ wallMs: null, monoMs: 0 }, { wallMs: WALL, monoMs: 1 })).toBe(false);
  });
});
