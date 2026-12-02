import type { LlmProvider, LlmRequest, LlmResult } from "../../../api/src/llm.ts";

/** Proveedor del coach de la vista previa cuando hay relevo: manda la llamada al modelo a la función de AWS (sin claves en el navegador). */
export function createRemoteProvider(url: string, fetchFn: typeof fetch = fetch): LlmProvider {
  return {
    kind: "bedrock",
    modelId: "relevo",
    async complete(req: LlmRequest, signal?: AbortSignal): Promise<LlmResult> {
      const res = await fetchFn(url, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ system: req.system, messages: req.messages, maxTokens: req.maxTokens }), ...(signal ? { signal } : {}) });
      if (!res.ok) throw new Error(`relevo ${res.status}`);
      return (await res.json()) as LlmResult;
    },
  };
}
