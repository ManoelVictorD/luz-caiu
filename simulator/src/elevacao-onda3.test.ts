// performance budget: p95 do motor com thresholds que reprovam (A86).
// Elevação onda 3 (16/12/2026): snapshot do detector, limites,
// performance e innerHTML seguro do painel (A88).
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { DEFAULT_CONFIG, formatDuration } from "./outage.js";

describe("elevação onda 3", () => {
  it("snapshot da configuração do detector", () => {
    expect({ ...DEFAULT_CONFIG, duracao: formatDuration(3_723_000) }).toMatchSnapshot();
    expect(DEFAULT_CONFIG.confirmOutageMs).toBe(5_000);
    expect(DEFAULT_CONFIG.confirmRestoreMs).toBe(10_000);
  });

  it("painel sem innerHTML com interpolação na atribuição", () => {
    const main = readFileSync(new URL("../../web/src/main.ts", import.meta.url), "utf8");
    const perigosas = main
      .split("\n")
      .filter((l) => /\.innerHTML\s*\+?=/.test(l) && (l.includes("${") || l.includes("+")));
    expect(perigosas).toEqual([]);
    expect(main).toContain("textContent");
  });

  it("performance da formatação (p95)", () => {
    const tempos: number[] = [];
    for (let i = 0; i < 200; i++) {
      const t0 = performance.now();
      formatDuration(86_400_000);
      tempos.push(performance.now() - t0);
    }
    tempos.sort((a, b) => a - b);
    expect(tempos[Math.floor(tempos.length * 0.95) - 1]).toBeLessThan(100);
  });
});
