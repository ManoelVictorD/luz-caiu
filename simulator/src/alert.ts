// luz-caiu — plano de alertas (celular) sem spam.
//
// Quem está sem luz não precisa de 40 notificações: precisa saber que
// caiu, que já passou de meia hora, de duas horas, e que voltou. Cada
// marco dispara UMA vez por queda (dedupe por chave), e o retorno
// sempre avisa com a duração total — é a mensagem que a pessoa guarda
// para pedir compensação depois.

import { formatDuration } from "./outage.js";

export interface AlertMilestone {
  key: string;
  /** Dispara quando a queda aberta atinge este tempo (ms). */
  afterMs: number;
  title: string;
  body: (durationMs: number) => string;
}

export const MILESTONES: readonly AlertMilestone[] = [
  {
    key: "queda",
    afterMs: 0,
    title: "A luz caiu",
    body: () => "Queda de energia registrada em casa. O cronômetro do dossiê começou.",
  },
  {
    key: "30min",
    afterMs: 30 * 60 * 1000,
    title: "30 minutos sem luz",
    body: (d) =>
      `Já são ${formatDuration(d)} sem energia. Vale registrar a ocorrência na distribuidora e guardar o protocolo.`,
  },
  {
    key: "2h",
    afterMs: 2 * 60 * 60 * 1000,
    title: "2 horas sem luz",
    body: (d) =>
      `${formatDuration(d)} sem energia. Fotografe alimentos e aparelhos afetados — isso entra no pedido de ressarcimento.`,
  },
  {
    key: "6h",
    afterMs: 6 * 60 * 60 * 1000,
    title: "6 horas sem luz",
    body: (d) =>
      `${formatDuration(d)} sem energia. Com o dossiê do luz-caiu, acione a distribuidora, a ANEEL (167) e o Procon.`,
  },
];

export interface PlannedAlert {
  key: string;
  title: string;
  body: string;
}

/**
 * Marcos vencidos ainda não enviados para a queda aberta atual.
 * `alreadySent` é o conjunto de chaves já disparadas NESTA queda;
 * quem chama limpa o conjunto a cada nova queda.
 */
export function dueAlerts(openOutageMs: number, alreadySent: ReadonlySet<string>): PlannedAlert[] {
  if (!Number.isFinite(openOutageMs) || openOutageMs < 0) return [];
  return MILESTONES.filter((m) => openOutageMs >= m.afterMs && !alreadySent.has(m.key)).map(
    (m) => ({ key: m.key, title: m.title, body: m.body(openOutageMs) }),
  );
}

export function restoreAlert(durationMs: number): PlannedAlert {
  return {
    key: "retorno",
    title: "A luz voltou",
    body: `Energia restabelecida após ${formatDuration(durationMs)}. O dossiê com os horários já pode ser gerado.`,
  };
}
