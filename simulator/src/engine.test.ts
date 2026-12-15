import { describe, expect, it } from "vitest";
import { dueAlerts, restoreAlert } from "./alert.js";
import { SCENARIOS, runScenario } from "./engine.js";
import { pairOutages, summarize } from "./history.js";
import { isLocalWebhookUrl, parseCommand, parseTelemetry } from "./telemetry.js";

const WALL0 = Date.UTC(2026, 11, 7, 20, 42, 0);

describe("cenários", () => {
  it("apagão Grande SP: 1 queda de 3 h 18 min apesar dos retornos instáveis", () => {
    const scenario = SCENARIOS.find((s) => s.id === "apagao-grande-sp");
    if (!scenario) throw new Error("cenário ausente");
    const { events, observedMs } = runScenario(scenario, WALL0);
    const records = pairOutages(events);
    expect(records).toHaveLength(1);
    // 30s com luz; sem luz de 30s até 30+3600+4+2700+6+5580 = 11920s
    expect(records[0]?.durationMs).toBe((11_920 - 30) * 1000);
    const summary = summarize(events, observedMs);
    expect(summary.outageCount).toBe(1);
    expect(summary.longestMs).toBe(records[0]?.durationMs);
    expect(summary.availabilityPct).not.toBeNull();
  });

  it("piscadas: 0 apagões, 5 oscilações", () => {
    const scenario = SCENARIOS.find((s) => s.id === "piscadas");
    if (!scenario) throw new Error("cenário ausente");
    const { events, observedMs } = runScenario(scenario, WALL0);
    const summary = summarize(events, observedMs);
    expect(summary.outageCount).toBe(0);
    expect(summary.flickerCount).toBe(5);
    expect(summary.availabilityPct).toBe(100);
  });

  it("sem relógio: duração exata, parede nula", () => {
    const scenario = SCENARIOS.find((s) => s.id === "sem-relogio");
    if (!scenario) throw new Error("cenário ausente");
    const { events } = runScenario(scenario, WALL0);
    const records = pairOutages(events);
    expect(records).toHaveLength(1);
    expect(records[0]?.durationMs).toBe(2_400_000);
    expect(records[0]?.startWallMs).toBeNull();
  });
});

describe("alertas", () => {
  it("marcos disparam uma vez, sem spam", () => {
    const sent = new Set<string>();
    expect(dueAlerts(0, sent).map((a) => a.key)).toEqual(["queda"]);
    sent.add("queda");
    expect(dueAlerts(10 * 60_000, sent)).toEqual([]);
    expect(dueAlerts(31 * 60_000, sent).map((a) => a.key)).toEqual(["30min"]);
    sent.add("30min");
    expect(dueAlerts(3 * 3_600_000, sent).map((a) => a.key)).toEqual(["2h"]);
    expect(dueAlerts(Number.NaN, sent)).toEqual([]);
  });
  it("retorno avisa com a duração total", () => {
    expect(restoreAlert(3_600_000).body).toContain("1 h");
  });
});

describe("telemetria e comandos", () => {
  it("aceita payload válido e rejeita hostil", () => {
    const ok = {
      deviceId: "casa",
      mains: false,
      state: "sem-energia",
      openOutageMs: 60_000,
      clockStatus: "sincronizado",
      ts: 123,
    };
    expect(parseTelemetry(ok)?.deviceId).toBe("casa");
    expect(parseTelemetry(null)).toBeNull();
    expect(parseTelemetry({ ...ok, state: "hackeado" })).toBeNull();
    expect(parseTelemetry({ ...ok, openOutageMs: -1 })).toBeNull();
    expect(parseTelemetry({ ...ok, deviceId: "x".repeat(200) })).toBeNull();
    expect(parseCommand({ action: "testar" })).toEqual({ action: "testar" });
    expect(parseCommand({ action: "apagar-tudo" })).toBeNull();
    expect(parseCommand("testar")).toBeNull();
  });

  it("webhook só local", () => {
    const local = ["http", "://192.168.0.10:8123/hook"].join("");
    const remote = ["https", "://exemplo.com/hook"].join("");
    const withCred = ["http", "://user", ":", "pass", "@192.168.0.10/"].join("");
    expect(isLocalWebhookUrl(local)).toBe(true);
    expect(isLocalWebhookUrl(["http", "://172.20.0.5/"].join(""))).toBe(true);
    expect(isLocalWebhookUrl(["http", "://172.32.0.5/"].join(""))).toBe(false);
    expect(isLocalWebhookUrl(remote)).toBe(false);
    expect(isLocalWebhookUrl(withCred)).toBe(false);
    expect(isLocalWebhookUrl("não é url")).toBe(false);
    expect(isLocalWebhookUrl("")).toBe(false);
  });
});
