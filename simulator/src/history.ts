// luz-caiu — resumo do histórico de quedas.
//
// Transforma a lista de eventos em números que a pessoa entende e que
// a distribuidora não pode fingir que não viu: quantas quedas, quanto
// tempo no total, qual foi a pior, e a disponibilidade do período.
// Oscilações contam à parte (qualidade da rede, não apagão).

import type { OutageEvent } from "./outage.js";

export interface OutageRecord {
  startWallMs: number | null;
  endWallMs: number | null;
  durationMs: number;
}

/** Pareia queda→retorno da sequência de eventos em registros fechados. */
export function pairOutages(events: readonly OutageEvent[]): OutageRecord[] {
  const records: OutageRecord[] = [];
  let open: OutageEvent | null = null;
  for (const event of events) {
    if (event.type === "queda") {
      open = event;
    } else if (event.type === "retorno" && open !== null) {
      records.push({
        startWallMs: open.atWallMs,
        endWallMs: event.atWallMs,
        durationMs: event.durationMs ?? Math.max(0, event.atMonoMs - open.atMonoMs),
      });
      open = null;
    }
  }
  return records;
}

export interface HistorySummary {
  outageCount: number;
  flickerCount: number;
  totalOutageMs: number;
  longestMs: number;
  meanMs: number;
  /** 0–100, ou null sem período de observação válido. */
  availabilityPct: number | null;
}

export function summarize(
  events: readonly OutageEvent[],
  observedMs: number,
): HistorySummary {
  const records = pairOutages(events);
  const flickerCount = events.filter((e) => e.type === "oscilacao").length;
  const totalOutageMs = records.reduce((acc, r) => acc + Math.max(0, r.durationMs), 0);
  const longestMs = records.reduce((acc, r) => Math.max(acc, r.durationMs), 0);
  const meanMs = records.length === 0 ? 0 : totalOutageMs / records.length;
  const availabilityPct =
    Number.isFinite(observedMs) && observedMs > 0
      ? Math.max(0, Math.min(100, 100 * (1 - totalOutageMs / observedMs)))
      : null;
  return {
    outageCount: records.length,
    flickerCount,
    totalOutageMs,
    longestMs,
    meanMs,
    availabilityPct,
  };
}
