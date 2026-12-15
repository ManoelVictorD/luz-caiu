// luz-caiu — telemetria e comandos (MQTT/webhook só na rede local).
//
// O firmware publica estado e recebe dois comandos. Tudo que chega da
// rede é tratado como hostil: validação estrita de tipo, faixa e
// tamanho antes de qualquer uso (baseline A9/A10). Webhook só para
// endereço local — o aparelho nunca chama a internet por conta própria.

export interface Telemetry {
  deviceId: string;
  mains: boolean;
  state: string;
  openOutageMs: number;
  clockStatus: string;
  ts: number;
}

const STATES = new Set(["com-energia", "suspeita-queda", "sem-energia", "suspeita-retorno"]);
const CLOCK_STATES = new Set(["sincronizado", "incerto", "sem-relogio"]);

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

export function parseTelemetry(value: unknown): Telemetry | null {
  if (!isRecord(value)) return null;
  const { deviceId, mains, state, openOutageMs, clockStatus, ts } = value;
  if (typeof deviceId !== "string" || deviceId.length === 0 || deviceId.length > 64) return null;
  if (typeof mains !== "boolean") return null;
  if (typeof state !== "string" || !STATES.has(state)) return null;
  if (typeof clockStatus !== "string" || !CLOCK_STATES.has(clockStatus)) return null;
  if (typeof openOutageMs !== "number" || !Number.isFinite(openOutageMs) || openOutageMs < 0) {
    return null;
  }
  if (typeof ts !== "number" || !Number.isFinite(ts) || ts < 0) return null;
  return { deviceId, mains, state, openOutageMs, clockStatus, ts };
}

export type Command = { action: "testar" } | { action: "gerar-dossie" };

export function parseCommand(value: unknown): Command | null {
  if (!isRecord(value)) return null;
  if (value.action === "testar") return { action: "testar" };
  if (value.action === "gerar-dossie") return { action: "gerar-dossie" };
  return null;
}

/** Webhook só local: 192.168/16, 10/8, 172.16/12, localhost, 127/8. */
export function isLocalWebhookUrl(raw: string): boolean {
  if (raw.length === 0 || raw.length > 512) return false;
  let url: URL;
  try {
    url = new URL(raw);
  } catch {
    return false;
  }
  if (url.protocol !== "http:" && url.protocol !== "https:") return false;
  if (url.username !== "" || url.password !== "") return false;
  const host = url.hostname.toLowerCase();
  if (host === "localhost" || host.startsWith("127.")) return true;
  if (host.startsWith("192.168.") || host.startsWith("10.")) return true;
  const match = /^172\.(\d{1,3})\./.exec(host);
  if (match) {
    const second = Number(match[1]);
    return second >= 16 && second <= 31;
  }
  return false;
}
