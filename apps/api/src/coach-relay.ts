import { z } from "zod";
import type { LlmProvider, LlmRequest, LlmResult } from "./llm.ts";

/**
 * Relevo del coach para la vista previa: el navegador no puede guardar claves, así que una función pequeña (en AWS) recibe la
 * petición del coach, la valida con topes estrictos y la reenvía a Bedrock con su propio rol. El motor, la guardia y las
 * reglas de seguridad siguen corriendo en el navegador; aquí solo viaja la llamada al modelo.
 */
export const RELAY_LIMITS = { maxMessages: 40, maxTextChars: 4000, maxSystemChars: 40000, maxTotalChars: 60000, maxTokens: 800 } as const;

const schema = z.object({
  system: z.string().min(1).max(RELAY_LIMITS.maxSystemChars),
  messages: z.array(z.object({ role: z.enum(["user", "assistant"]), text: z.string().min(1).max(RELAY_LIMITS.maxTextChars) })).min(1).max(RELAY_LIMITS.maxMessages),
  maxTokens: z.number().int().min(1).max(RELAY_LIMITS.maxTokens),
});

export type RelayParse = { ok: true; req: LlmRequest } | { ok: false; error: string };

export function parseRelayRequest(body: unknown): RelayParse {
  const p = schema.safeParse(body);
  if (!p.success) return { ok: false, error: "BAD_REQUEST" };
  const { system, messages, maxTokens } = p.data;
  if (messages[messages.length - 1]!.role !== "user") return { ok: false, error: "BAD_REQUEST" };
  if (system.length + messages.reduce((n, m) => n + m.text.length, 0) > RELAY_LIMITS.maxTotalChars) return { ok: false, error: "TOO_LARGE" };
  return { ok: true, req: { system, messages, maxTokens } };
}

export interface RelayResponse { status: number; body: LlmResult | { error: string } }

/** Valida y reenvía. Nunca registra ni devuelve el texto de las personas; los errores del modelo salen como un código genérico. */
export async function handleRelay(rawBody: string | undefined, provider: LlmProvider, signal?: AbortSignal): Promise<RelayResponse> {
  let json: unknown;
  try { json = JSON.parse(rawBody ?? ""); } catch { return { status: 400, body: { error: "BAD_REQUEST" } }; }
  const parsed = parseRelayRequest(json);
  if (!parsed.ok) return { status: parsed.error === "TOO_LARGE" ? 413 : 400, body: { error: parsed.error } };
  try {
    return { status: 200, body: await provider.complete(parsed.req, signal) };
  } catch {
    return { status: 502, body: { error: "MODEL_ERROR" } };
  }
}
