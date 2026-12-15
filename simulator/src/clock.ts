// luz-caiu — saúde do relógio (NTP) e falha de relógio.
//
// Um registro de apagão só vale como prova se o horário for confiável.
// O ESP32 sincroniza por NTP quando há Wi-Fi; sem sincronia, o horário
// de parede é chute. Esta lógica classifica cada instante:
//
// - "sincronizado": NTP recente e sem saltos — horário pode ir ao dossiê.
// - "incerto": sincronia velha ou salto detectado (correção do NTP no
//   meio do registro) — o dossiê marca o horário como aproximado.
// - "sem-relogio": nunca sincronizou ou parede absurda (antes de 2024,
//   típico de boot sem NTP) — só a duração monotônica é confiável.
//
// A duração da queda NUNCA depende disto (ver outage.ts): ela é medida
// no relógio monotônico. O que muda é a confiança no horário absoluto.

export type ClockStatus = "sincronizado" | "incerto" | "sem-relogio";

/** Parede antes disto = boot sem NTP (2024-01-01T00:00:00Z). */
export const WALL_FLOOR_MS = Date.UTC(2024, 0, 1);
/** Sincronia mais velha que isto vira "incerto" (24 h). */
export const SYNC_STALE_MS = 24 * 60 * 60 * 1000;
/** Divergência parede×monotônico acima disto = salto de relógio. */
export const JUMP_THRESHOLD_MS = 2_000;

export interface ClockReading {
  wallMs: number | null;
  monoMs: number;
  /** Monotônico da última sincronia NTP, ou null se nunca sincronizou. */
  lastSyncMonoMs: number | null;
}

export function assessClock(reading: ClockReading): ClockStatus {
  if (
    reading.wallMs === null ||
    !Number.isFinite(reading.wallMs) ||
    reading.wallMs < WALL_FLOOR_MS ||
    reading.lastSyncMonoMs === null ||
    !Number.isFinite(reading.lastSyncMonoMs)
  ) {
    return "sem-relogio";
  }
  if (!Number.isFinite(reading.monoMs) || reading.monoMs < reading.lastSyncMonoMs) {
    return "incerto";
  }
  return reading.monoMs - reading.lastSyncMonoMs > SYNC_STALE_MS
    ? "incerto"
    : "sincronizado";
}

/**
 * Detecta salto do relógio de parede entre duas leituras: se a parede
 * andou muito mais (ou menos) que o monotônico, houve correção de NTP
 * ou ajuste manual — os horários absolutos do intervalo são incertos,
 * mas as durações monotônicas seguem exatas.
 */
export function detectClockJump(
  prev: { wallMs: number | null; monoMs: number },
  next: { wallMs: number | null; monoMs: number },
): boolean {
  if (prev.wallMs === null || next.wallMs === null) return false;
  if (!Number.isFinite(prev.wallMs) || !Number.isFinite(next.wallMs)) return false;
  if (!Number.isFinite(prev.monoMs) || !Number.isFinite(next.monoMs)) return false;
  const wallDelta = next.wallMs - prev.wallMs;
  const monoDelta = next.monoMs - prev.monoMs;
  if (monoDelta < 0) return true;
  return Math.abs(wallDelta - monoDelta) > JUMP_THRESHOLD_MS;
}

export function clockStatusLabel(status: ClockStatus): string {
  switch (status) {
    case "sincronizado":
      return "relógio sincronizado por NTP";
    case "incerto":
      return "horário aproximado (sincronia antiga ou salto de relógio)";
    case "sem-relogio":
      return "sem relógio confiável — vale só a duração medida";
  }
}
