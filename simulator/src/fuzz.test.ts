import { describe, expect, it } from "vitest";
import { buildDossier } from "./dossier.js";
import { OutageDetector } from "./outage.js";
import { parseCommand, parseTelemetry } from "./telemetry.js";

// Fuzz determinístico (semente fixa): entradas aleatórias/hostis nunca
// quebram a máquina de estados nem os parsers, e os invariantes valem
// sempre — duração de retorno >= confirmação de queda, eventos de
// queda e retorno alternam, contadores nunca negativos.
function rng(seed: number) {
  let state = seed >>> 0;
  return () => {
    state = (state * 1_664_525 + 1_013_904_223) >>> 0;
    return state / 0x1_0000_0000;
  };
}

describe("fuzz determinístico", () => {
  it("10 mil samples aleatórios mantêm os invariantes", () => {
    const rand = rng(20_261_207);
    const detector = new OutageDetector();
    let mono = 0;
    let open = false;
    for (let i = 0; i < 10_000; i += 1) {
      mono += Math.floor(rand() * 3_000);
      const mains = rand() > 0.4;
      const wall = rand() > 0.2 ? Date.UTC(2026, 11, 7) + mono : null;
      const events = detector.feed({ monoMs: mono, wallMs: wall, mains });
      for (const event of events) {
        if (event.type === "queda") {
          expect(open).toBe(false);
          open = true;
        }
        if (event.type === "retorno") {
          expect(open).toBe(true);
          expect(event.durationMs ?? 0).toBeGreaterThanOrEqual(5_000);
          open = false;
        }
        if (event.type === "oscilacao") {
          expect(event.durationMs ?? 0).toBeLessThan(5_000);
        }
      }
    }
    expect(detector.invalidSamples).toBe(0);
    expect(detector.flickerCount).toBeGreaterThanOrEqual(0);
  });

  it("parsers e dossiê sobrevivem a lixo aleatório", () => {
    const rand = rng(42);
    const junk: unknown[] = [null, undefined, 0, "x", [], {}, Number.NaN, true];
    for (let i = 0; i < 1_000; i += 1) {
      const value = junk[Math.floor(rand() * junk.length)];
      expect(() => parseTelemetry(value)).not.toThrow();
      expect(() => parseCommand(value)).not.toThrow();
    }
    const text = buildDossier({
      titular: "\u0000".repeat(100),
      endereco: "a|b|c",
      unidadeConsumidora: "1",
      distribuidora: "X",
      records: [{ startWallMs: null, endWallMs: null, durationMs: -50 }],
      flickerCount: 0,
      clockStatus: "incerto",
      generatedAtWallMs: Date.UTC(2026, 11, 15),
    });
    expect(text).toContain("horário incerto");
  });
});
