import { describe, expect, it } from "vitest";
import { handleRelay, parseRelayRequest, RELAY_LIMITS } from "../src/coach-relay.ts";
import type { LlmProvider } from "../src/llm.ts";

const ok = { system: "s", messages: [{ role: "user", text: "hola" }], maxTokens: 700 };
const fake = (fn?: () => unknown): LlmProvider => ({ kind: "bedrock", modelId: "m", complete: async () => (fn ? (fn() as never) : { output: { x: 1 }, usage: { inputTokens: 1, outputTokens: 2 }, modelId: "m" }) });

describe("relevo del coach: validación", () => {
  it("acepta una petición normal", () => expect(parseRelayRequest(ok).ok).toBe(true));
  it("rechaza forma inválida, roles raros y última intervención del asistente", () => {
    for (const b of [null, {}, { ...ok, messages: [] }, { ...ok, messages: [{ role: "system", text: "x" }] }, { ...ok, messages: [{ role: "assistant", text: "x" }] }, { ...ok, system: "" }]) expect(parseRelayRequest(b).ok).toBe(false);
  });
  it("aplica los topes: tokens, mensajes, tamaño", () => {
    expect(parseRelayRequest({ ...ok, maxTokens: RELAY_LIMITS.maxTokens + 1 }).ok).toBe(false);
    expect(parseRelayRequest({ ...ok, messages: Array.from({ length: RELAY_LIMITS.maxMessages + 1 }, () => ({ role: "user", text: "a" })) }).ok).toBe(false);
    expect(parseRelayRequest({ ...ok, messages: [{ role: "user", text: "a".repeat(RELAY_LIMITS.maxTextChars + 1) }] }).ok).toBe(false);
    const big = Array.from({ length: 20 }, (_, i) => ({ role: i % 2 ? "assistant" : "user", text: "a".repeat(3000) })); big.push({ role: "user", text: "a" });
    const r = parseRelayRequest({ system: "s", messages: big, maxTokens: 700 }); expect(r.ok).toBe(false);
  });
});

describe("relevo del coach: reenvío", () => {
  it("200 con la respuesta del modelo", async () => { const r = await handleRelay(JSON.stringify(ok), fake()); expect(r.status).toBe(200); expect((r.body as { output: unknown }).output).toEqual({ x: 1 }); });
  it("400 con JSON roto y 413 si es muy grande", async () => {
    expect((await handleRelay("{no", fake())).status).toBe(400);
    expect((await handleRelay(undefined, fake())).status).toBe(400);
    const big = Array.from({ length: 20 }, (_, i) => ({ role: i % 2 ? "assistant" : "user", text: "a".repeat(3000) })); big.push({ role: "user", text: "a" });
    expect((await handleRelay(JSON.stringify({ system: "s", messages: big, maxTokens: 700 }), fake())).status).toBe(413);
  });
  it("502 genérico si el modelo falla, sin filtrar el mensaje de error", async () => {
    const r = await handleRelay(JSON.stringify(ok), fake(() => { throw new Error("secreto interno arn:aws:..."); }));
    expect(r.status).toBe(502); expect(JSON.stringify(r.body)).not.toContain("secreto");
  });
});
