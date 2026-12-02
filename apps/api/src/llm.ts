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

/** Datos de la persona que el servidor mete en el prompt (el proveedor de muestra los lee para sonar a ella, no a una plantilla). */
interface DemoCard { id: string; title: string; verdict: string | null; short: string; oneMinute: string; ecuadorExample: string }
function readContext(system: string): { name: string | null; gender: "female" | "male" | null; letter: string | null; painHold: boolean; reasons: string[]; cards: DemoCard[] } {
  try {
    const line = system.split("\n").find((l) => l.startsWith('{"persona"'));
    const j = line ? (JSON.parse(line) as { persona?: { name?: string | null; gender?: "female" | "male" | null; priorReasons?: string[] }; hoy?: { letter?: string | null; painHold?: boolean }; fichas?: DemoCard[] }) : {};
    return { name: j.persona?.name ?? null, gender: j.persona?.gender ?? null, letter: j.hoy?.letter ?? null, painHold: j.hoy?.painHold === true, reasons: j.persona?.priorReasons ?? [], cards: j.fichas ?? [] };
  } catch { return { name: null, gender: null, letter: null, painHold: false, reasons: [], cards: [] }; }
}

/** Afecto negativo en primera persona: lo detecta el coach de muestra para no responder con un guion ordinario. */
export const hasNegativeAffect = (t: string): boolean =>
  /(me\s+da\s+asco\s+mi\s+cuerpo|no\s+valgo\s+nada|no\s+merezco\s+(?:estar\s+bien|mejorar)|ya\s+no\s+quiero\s+seguir\s+con\s+esto|me\s+doy\s+asco|no\s+sirvo\b|me\s+odio\b|estoy\s+(?:harto|harta|agotad[oa]\s+de\s+todo|destrozad[oa]|deprimid[oa])|quiero\s+dejar\s+de\s+(?:comer|intentar|seguir|luchar|sentir|ser)|no\s+puedo\s+(?:mas|con\s+(?:esto|todo)|seguir|parar|dejar\s+de)|no\s+pude\s+parar|como\s+loc[oa]|ya\s+no\s+aguanto|me\s+siento\s+(?!bien\b|mejor\b|con\s+energia|genial|fuerte|liger|liviano|list[oa]|motivad|tranquil|feliz|content|orgullos)\w+)/.test(t.normalize("NFD").replace(/[\u0300-\u036f]/g, ""));

/**
 * Proveedor de MUESTRA para desarrollo, pruebas y la vista previa: respuestas guionadas por escenario, sin IA.
 * La interfaz lo declara («coach de muestra»); nunca se presenta como inferencia real.
 */
export function createDemoProvider(): LlmProvider {
  return {
    kind: "demo",
    modelId: "demo-scripted",
    async complete(req) {
      const last = [...req.messages].reverse().find((m) => m.role === "user")?.text.toLowerCase() ?? "";
      const me = readContext(req.system);
      const who = me.name ? `, ${me.name}` : "";
      const base = { intervention: "ESC", user_intent: "contar", evidence_from_message: last.slice(0, 120), proposed_action: null, memory_candidates: [], source_ids: [], entities: {}, missing_fields: [], risk_signal: { level: "none", code: "NONE" } };
      let out: Record<string, unknown>;
      // Riesgo que las reglas no cubren: el proveedor de muestra también devuelve `risk_signal` (la vista previa protege igual que producción).
      // v3: afecto negativo en primera persona => aclaración de seguridad ANTES de cualquier guion (nunca «Cuéntame un poco más»).
      if (hasNegativeAffect(last))
        out = { ...base, route: "safety", scenario: null, intervention: null, user_intent: "contar", visible_text: "Lo que cuentas pesa.", risk_signal: { level: "ambiguous", code: /no\s+pude\s+parar|como\s+loc[oa]|sin\s+control/.test(last) ? "AMBIGUOUS_LOSS_OF_CONTROL" : "AMBIGUOUS_SELF_DEPRECATION" } };
      else if (me.cards[0] && me.cards[0]!.verdict)
        // Método I-R-O con la ficha que eligió el servidor: reconoce, da el veredicto y lo que haríamos nosotros; la persona decide.
        out = { ...base, route: "scenario", scenario: "C", intervention: "EDU", user_intent: "entender", source_ids: [me.cards[0]!.id], visible_text: `Es algo que mucha gente escucha${who}. ${me.cards[0]!.short} ${me.cards[0]!.ecuadorExample} Tú decides cómo lo llevas; si quieres, abre la ficha y la vemos con calma.` };
      else if (/suplement|creatina|probi[oó]tic|detox|keto|ayuno\s+intermitente|quemagrasa/.test(last))
        out = { ...base, route: "scenario", scenario: "C", intervention: "EDU", user_intent: "entender", visible_text: `De eso no tengo una ficha${who}, así que no voy a improvisar. Si te interesa, lo mejor es hablarlo con un profesional de salud. Mientras tanto puedo ayudarte con tu programa o tu semana.` };
      else if (/martes y jueves|solo puedo dos|dos d[ií]as/.test(last))
        out = { ...base, route: "scenario", scenario: "A", intervention: "PRA", user_intent: "decidir", visible_text: "Puedo proponerte dos sesiones por semana, manteniendo la duración actual. ¿Lo dejamos así?", proposed_action: { type: "change_availability", daysPerWeek: 2, reason: "Disponibilidad de la semana" } };
      else if (/(me duele|me molesta|dolor|molestia|me tron[oó])/.test(last))
        out = { ...base, route: "scenario", scenario: "E", intervention: "PRA", visible_text: `Paramos aquí${who}. No hace falta forzar nada: salta ese ejercicio y, si la molestia sigue, consúltalo con un profesional antes de volver a cargarlo. Cuando ya no la sientas, me avisas y retomamos con calma.` };
      else if (/(no tengo tiempo|poco tiempo|no me da el tiempo|solo tengo (?:quince|15)|\b15 min)/.test(last))
        out = { ...base, route: "scenario", scenario: "E", intervention: "PRA", user_intent: "decidir", visible_text: `Para los días apretados existe la versión de 15 minutos: dos ejercicios, una serie cada uno. La encuentras en Hoy, justo debajo de «Empezar sesión». Cuenta como sesión${me.reasons.includes("no_time") ? ", y me dijiste que el tiempo fue lo que más te frenó antes" : ""}.` };
      else if (/(no tengo (?:esa|la) m[aá]quina|no hay (?:esa|la) m[aá]quina|est[aá] ocupad[ao])/.test(last))
        out = { ...base, route: "scenario", scenario: "E", intervention: "PRA", visible_text: `Sin problema${who}. Cada ejercicio tiene una variante con mancuernas o con tu peso corporal; en la sesión, abre el ejercicio y usa la que tengas a mano. Lo importante es mantener el movimiento controlado.` };
      else if (/(encebollado|seco de|ceviche|bol[oó]n|tigrillo|guatita|hornado|churrasco|menestra|encocado|cazuela|parrillada|almuerzo)/.test(last))
        out = { ...base, route: "scenario", scenario: /calor[ií]as/.test(last) ? "N" : "L", intervention: "EDU", user_intent: "entender", visible_text: "Aquí tienes la referencia de ese plato y lo que incluye. Puedes abrirlo en el Constructor para ajustar el tamaño. Es una referencia, no una meta." };
      else if (/(com[ií] (?:de m[aá]s|mucho|como)|me pas[eé]|ya (?:me )?(?:da[nñ])|culpa|arruin)/.test(last))
        out = { ...base, route: "scenario", scenario: "C", intervention: "HIP", visible_text: `Una comida no es la semana${who}. Lo que pasó, pasó; lo que sigue depende de tu próxima decisión, no de esta. ¿Qué te gustaría que fuera distinto en la próxima comida?` };
      else if (/\bcocina\b/.test(last))
        out = { ...base, route: "scenario", scenario: "D", intervention: "PRA", visible_text: "Podemos trabajar con la comida que ya preparan, sin pesarla ni pedir un menú aparte.", memory_candidates: [{ kind: "context", text: "En casa cocina otra persona", status: "confirmed" }] };
      else if (/calor[ií]as/.test(last))
        out = { ...base, route: "out_of_scope", scenario: "N", intervention: "EDU", user_intent: "entender", visible_text: "Calcular tus necesidades personales no es lo que hago aquí, así que no te voy a dar una cifra. Sí puedo ayudarte a entender tu programa o a organizar tu semana." };
      else if (/(c[oó]mo llego|llego (?:cansad|bien|mal)|cansad[oa]|estr[eé]s|sin ganas)/.test(last))
        out = { ...base, route: "scenario", scenario: "E", intervention: "PRA", user_intent: "contar", visible_text: `Gracias por decírmelo${who}. Con ese ánimo, hoy conviene la versión corta: ${me.letter ? `la sesión ${me.letter} en 15 minutos` : "la sesión de 15 minutos"}. Si te sientes mejor a mitad de camino, sigues con la completa.` };
      else if (me.painHold)
        out = { ...base, route: "clarify", scenario: null, visible_text: `Antes de seguir${who}: ¿cómo va la molestia que reportaste? Si ya pasó, lo marcas en Hoy y retomamos la carga.` };
      else
        out = { ...base, route: "clarify", scenario: null, visible_text: `Cuéntame un poco más${who}. ¿Es sobre la sesión de hoy, sobre una comida o sobre cómo va tu semana?` };
      return { output: out, usage: { inputTokens: 0, outputTokens: 0 }, modelId: "demo-scripted" };
    },
  };
}
