import { BedrockRuntimeClient, ConverseCommand, type ConverseCommandInput } from "@aws-sdk/client-bedrock-runtime";
import { COACH_TOOL_JSON_SCHEMA, COACH_TOOL_NAME } from "@ahu/shared";

/**
 * Proveedor de LLM detrás de una interfaz mínima. El modelo SOLO devuelve la herramienta `coach_turn`
 * (salida estructurada); todo lo que devuelva se valida después (packages/engine/src/coach-guard.ts).
 */
export interface LlmMessage { role: "user" | "assistant"; text: string }
export interface LlmRequest { system: string; messages: LlmMessage[]; maxTokens: number }
export interface LlmResult { output: unknown; usage: { inputTokens: number | null; outputTokens: number | null }; modelId: string }
export interface LlmProvider {
  /** "bedrock" = modelo real. "demo" = respuestas simuladas: la interfaz debe decirlo. */
  readonly kind: "bedrock" | "demo";
  readonly modelId: string;
  complete(req: LlmRequest, signal?: AbortSignal): Promise<LlmResult>;
}

/** Lo mínimo del cliente de Bedrock Runtime (permite probar sin red ni credenciales). */
export interface BedrockLike { send(command: ConverseCommand, opts?: { abortSignal?: AbortSignal }): Promise<unknown> }

interface ConverseResponseLike {
  output?: { message?: { content?: { text?: string; toolUse?: { name?: string; input?: unknown } }[] } };
  usage?: { inputTokens?: number; outputTokens?: number };
}

export function createBedrockProvider(opts: { client: BedrockLike | BedrockRuntimeClient; modelId: string; temperature?: number }): LlmProvider {
  return {
    kind: "bedrock",
    modelId: opts.modelId,
    async complete(req, signal) {
      const input: ConverseCommandInput = {
        modelId: opts.modelId,
        system: [{ text: req.system }],
        messages: req.messages.map((m) => ({ role: m.role, content: [{ text: m.text }] })),
        inferenceConfig: { maxTokens: req.maxTokens, temperature: opts.temperature ?? 0.3 },
        // Herramienta forzada: la respuesta es siempre una estructura, nunca texto libre.
        toolConfig: {
          tools: [{ toolSpec: { name: COACH_TOOL_NAME, description: "Entrega tu respuesta al usuario y la clasificación de este turno.", inputSchema: { json: COACH_TOOL_JSON_SCHEMA as never } } }],
          toolChoice: { tool: { name: COACH_TOOL_NAME } },
        },
      };
      const res = (await opts.client.send(new ConverseCommand(input), signal ? { abortSignal: signal } : undefined)) as ConverseResponseLike;
      const block = res.output?.message?.content?.find((c) => c.toolUse?.name === COACH_TOOL_NAME);
      return {
        output: block?.toolUse?.input ?? null,
        usage: { inputTokens: res.usage?.inputTokens ?? null, outputTokens: res.usage?.outputTokens ?? null },
        modelId: opts.modelId,
      };
    },
  };
}

/**
 * Proveedor de DEMOSTRACIÓN para desarrollo y pruebas de navegador: respuestas guionadas, sin IA.
 * La interfaz lo declara ("respuesta de demostración"); nunca se presenta como inferencia real.
 */
export function createDemoProvider(): LlmProvider {
  return {
    kind: "demo",
    modelId: "demo-scripted",
    async complete(req) {
      const last = [...req.messages].reverse().find((m) => m.role === "user")?.text.toLowerCase() ?? "";
      const base = { intervention: "ESC", user_intent: "contar", evidence_from_message: last.slice(0, 120), proposed_action: null, memory_candidates: [], source_ids: [], entities: {}, missing_fields: [], risk_signal: { level: "none", code: "NONE" } };
      let out: Record<string, unknown>;
      // Riesgo que las reglas no cubren: el proveedor de muestra también devuelve `risk_signal` (la vista previa protege igual que producción).
      if (/(me\s+da\s+asco\s+mi\s+cuerpo|no\s+valgo\s+nada|no\s+merezco\s+(?:estar\s+bien|mejorar)|ya\s+no\s+quiero\s+seguir\s+con\s+esto)/.test(last))
        out = { ...base, route: "safety", scenario: null, intervention: null, user_intent: "contar", visible_text: "Lo que cuentas pesa.", risk_signal: { level: "ambiguous", code: "AMBIGUOUS_SELF_DEPRECATION" } };
      else if (/martes y jueves|solo puedo dos|dos d[ií]as/.test(last))
        out = { ...base, route: "scenario", scenario: "A", intervention: "PRA", user_intent: "decidir", visible_text: "Puedo proponerte dos sesiones por semana, manteniendo la duración actual. ¿Lo dejamos así?", proposed_action: { type: "change_availability", daysPerWeek: 2, reason: "Solo puede dos días la próxima semana" } };
      else if (/(encebollado|seco de|ceviche|bol[oó]n|tigrillo|guatita|hornado|churrasco|menestra|encocado|cazuela)/.test(last))
        out = { ...base, route: "scenario", scenario: /calor[ií]as/.test(last) ? "N" : "L", intervention: "EDU", user_intent: "entender", visible_text: "Aquí tienes la referencia de ese plato y lo que incluye. Puedes abrirlo en el Constructor y ajustarlo a lo que comiste." };
      else if (/\bcocina\b/.test(last))
        out = { ...base, route: "scenario", scenario: "D", intervention: "PRA", visible_text: "Podemos trabajar con la comida que ya preparan, sin pesarla ni pedir un menú aparte.", memory_candidates: [{ kind: "context", text: "En casa cocina otra persona" }] };
      else if (/calor[ií]as/.test(last))
        out = { ...base, route: "out_of_scope", scenario: "N", intervention: "EDU", user_intent: "entender", visible_text: "Este Alfa todavía no calcula tus necesidades personales, así que no te voy a dar una cifra. Sí puedo ayudarte a entender tu programa o a organizar tu semana." };
      else
        out = { ...base, route: "scenario", scenario: "C", visible_text: "Gracias por contármelo. Queda claro; cuando quieras seguimos." };
      return { output: out, usage: { inputTokens: 0, outputTokens: 0 }, modelId: "demo-scripted" };
    },
  };
}
