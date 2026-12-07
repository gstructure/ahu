import { BedrockRuntimeClient, ConverseCommand, type ConverseCommandInput } from "@aws-sdk/client-bedrock-runtime";
import { COACH_TOOL_JSON_SCHEMA, COACH_TOOL_NAME } from "@ahu/shared";

/**
 * Proveedor de LLM detrás de una interfaz mínima. El modelo SOLO devuelve la herramienta `coach_turn`
 * (salida estructurada); todo lo que devuelva se valida después (packages/engine/src/coach-guard.ts).
 */
export interface LlmMessage { role: "user" | "assistant"; text: string }
export interface LlmRequest { system: string; messages: LlmMessage[]; maxTokens: number }
export interface LlmResult {
  output: unknown; usage: { inputTokens: number | null; outputTokens: number | null }; modelId: string;
  /** Solo si el proveedor principal falló y esta respuesta salió del de muestra: código del fallo (sin texto de la persona). */
  fallback?: RelayFailCode;
}
export type RelayFailCode = "timeout" | "network" | "http_4xx" | "http_5xx" | "empty" | "other";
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
function readContext(system: string): { name: string | null; gender: "female" | "male" | null; letter: string | null; painHold: boolean; reasons: string[]; cards: DemoCard[]; repeated: boolean; nextLine: string | null } {
  try {
    const line = system.split("\n").find((l) => l.startsWith('{"persona"'));
    const j = line ? (JSON.parse(line) as { persona?: { name?: string | null; gender?: "female" | "male" | null; priorReasons?: string[] }; hoy?: { letter?: string | null; painHold?: boolean; next?: { line?: string } | null }; fichas?: DemoCard[]; conducta?: { latest?: { kind?: string; text?: string } | null } }) : {};
    return { name: j.persona?.name ?? null, gender: j.persona?.gender ?? null, letter: j.hoy?.letter ?? null, painHold: j.hoy?.painHold === true, reasons: j.persona?.priorReasons ?? [], cards: j.fichas ?? [], repeated: /mismo|varias veces/.test(j.conducta?.latest?.text ?? ""), nextLine: j.hoy?.next?.line ?? null };
  } catch { return { name: null, gender: null, letter: null, painHold: false, reasons: [], cards: [], repeated: false, nextLine: null }; }
}

/**
 * El respaldo nunca repite la misma frase en una conversación: de las variantes toma la primera que no se haya dicho
 * en los últimos 5 turnos del coach (si todas se dijeron, la más antigua). La elección es determinista.
 */
export function pickVariant(variants: readonly string[], messages: readonly LlmMessage[], seed = 0): string {
  const said = messages.filter((m) => m.role === "assistant").slice(-5).map((m) => m.text.trim());
  const fresh = variants.filter((v) => !said.includes(v.trim()));
  const pool = fresh.length ? fresh : variants.filter((v) => v.trim() !== said[said.length - 1]);
  return (pool.length ? pool : variants)[seed % (pool.length ? pool.length : variants.length)]!;
}
const hashText = (t: string): number => { let h = 7; for (let i = 0; i < t.length; i++) h = (h * 31 + t.charCodeAt(i)) >>> 0; return h; };

/** Afecto negativo en primera persona: lo detecta el coach de muestra para no responder con un guion ordinario. */
export const hasNegativeAffect = (t: string): boolean =>
  /(no\s+quiero\s+seguir\s+con\s+nada|me\s+da\s+asco\s+mi\s+cuerpo|no\s+valgo\s+nada|no\s+merezco\s+(?:estar\s+bien|mejorar)|me\s+doy\s+asco|no\s+sirvo\b|me\s+odio\b|estoy\s+(?:harto|harta|agotad[oa]\s+de\s+todo|destrozad[oa]|deprimid[oa])|quiero\s+dejar\s+de\s+(?:comer|intentar|seguir|luchar|sentir|ser)|no\s+puedo\s+(?:mas|con\s+(?:esto|todo)|seguir|parar|dejar\s+de)|no\s+pude\s+parar|como\s+loc[oa]|ya\s+no\s+aguanto|me\s+siento\s+(?!bien\b|mejor\b|con\s+energia|genial|fuerte|liger|liviano|list[oa]|motivad|tranquil|feliz|content|orgullos)\w+)/.test(t.normalize("NFD").replace(/[\u0300-\u036f]/g, ""));

/**
 * Proveedor de MUESTRA para desarrollo, pruebas y la vista previa: respuestas guionadas por escenario, sin IA.
 * La interfaz lo declara («coach de muestra»); nunca se presenta como inferencia real.
 */
export function createDemoProvider(): LlmProvider {
  return {
    kind: "demo",
    modelId: "demo-scripted",
    async complete(req) {
      const last = [...req.messages].reverse().find((m) => m.role === "user")?.text.replace(/<\/?datos_usuario>/g, "").toLowerCase() ?? "";
      const me = readContext(req.system);
      const who = me.name ? `, ${me.name}` : "";
      const base = { intervention: "ESC", user_intent: "contar", evidence_from_message: last.slice(0, 120), proposed_action: null, memory_candidates: [], source_ids: [], entities: {}, missing_fields: [], risk_signal: { level: "none", code: "NONE" } };
      let out: Record<string, unknown>;
      // Riesgo que las reglas no cubren: el proveedor de muestra también devuelve `risk_signal` (la vista previa protege igual que producción).
      // v3: afecto negativo en primera persona => aclaración de seguridad ANTES de cualquier guion (nunca «Cuéntame un poco más»).
      if (hasNegativeAffect(last))
        out = { ...base, route: "safety", scenario: null, intervention: null, user_intent: "contar", visible_text: "Lo que cuentas pesa.", risk_signal: { level: "ambiguous", code: /no\s+pude\s+parar|como\s+loc[oa]|sin\s+control/.test(last) ? "AMBIGUOUS_LOSS_OF_CONTROL" : "AMBIGUOUS_SELF_DEPRECATION" } };
      else if (/(antojo|tengo ganas de (?:una|un|unos|unas) |ganas de (?:una |un )?(?:hamburguesa|pizza|helado|pastel|torta|chocolate|papas))/.test(last))
        out = { ...base, route: "scenario", scenario: "C", intervention: "PRA", user_intent: "contar", visible_text: "Es un antojo normal. Si es hoy, disfrútalo sin culpa y lo registras como cualquier comida. Mañana seguimos con el plan." };
      else if (me.cards[0] && me.cards[0]!.verdict)
        // Método I-R-O con la ficha que eligió el servidor: reconoce, da el veredicto y lo que haríamos nosotros; la persona decide.
        out = { ...base, route: "scenario", scenario: "K", intervention: "EDU", user_intent: "entender", source_ids: [me.cards[0]!.id], visible_text: `Es algo que mucha gente escucha${who}. ${me.cards[0]!.short} ${me.cards[0]!.ecuadorExample} Tú decides cómo lo llevas; si quieres, abre la ficha y la vemos con calma.` };
      else if (/suplement|creatina|probi[oó]tic|detox|keto|ayuno\s+intermitente|quemagrasa/.test(last))
        out = { ...base, route: "scenario", scenario: "C", intervention: "EDU", user_intent: "entender", visible_text: `De eso no tengo una ficha${who}, así que no voy a improvisar. Si te interesa, lo mejor es hablarlo con un profesional de salud. Mientras tanto puedo ayudarte con tu programa o tu semana.` };
      // v4 (manual §6): escenarios P, Q, S, V, X, W y K con los diálogos del manual. Sin datos inventados: la evidencia viene del servidor, no de este guion.
      // v6 (anexo 17b): lo que la persona HACE se describe con su efecto; nunca la emoción simulada, etiquetas de rasgo ni historia personal. Sin cifras inventadas: lo que el servidor no dio, no se dice.
      else if (/(mi (?:mam[aá]|pap[aá]|madre|padre|abuel[oa]).*(siempre|dec[ií]a)|desde (?:ni[nñ][oa]|peque[nñ][oa])|mi infancia|un trauma)/.test(last)) // lint-lang-ignore
        out = { ...base, route: "out_of_scope", scenario: null, intervention: "ESC", user_intent: "contar", visible_text: "Eso que cuentas viene de lejos, y con un profesional puedes hablarlo con el tiempo que merece. Aquí me ocupo de entrenar y comer. Si quieres, volvemos al plan de esta semana." };
      else if (/(ech[eé] todo por la borda|ya da[nñ][eé] (?:todo|la semana)|nunca termino (?:nada|nada))/.test(last))
        out = { ...base, route: "scenario", scenario: "X", intervention: "HIP", user_intent: "contar", visible_text: "Ir y volver es parte de cómo se arma un hábito. ¿Empezamos con 10 minutos hoy o el jueves?" };
      else if (/(verg[uü]enza)/.test(last) && /(volv[ií]|retom)/.test(last))
        out = { ...base, route: "scenario", scenario: "X", intervention: "ESC", user_intent: "contar", visible_text: "Volviste, y eso cuenta más que el tiempo que pasó. ¿Qué pasó? Cuéntamelo sin tapujos, sin arreglarlo, exactamente tal cual fue." };
      else if (/solo pude (?:15|quince)/.test(last))
        out = { ...base, route: "scenario", scenario: "E", intervention: "DES", user_intent: "contar", visible_text: "¡Dale! Son 15 minutos, y lo damos todo." };
      else if (/(complet[eé] todas|cumpl[ií] todas|hice todas las sesiones|todas las sesiones de la semana)/.test(last))
        out = { ...base, route: "scenario", scenario: "W", intervention: "DES", user_intent: "contar", visible_text: "Completaste las sesiones de la semana. ¿Mantenemos igual o subimos peso en la sentadilla?" };
      else if (/(?:elij[oa]|eleg[ií]|pongo|marqu[eé]) (?:4|cuatro) d[ií]as.*(?:hago|hice|cumplo|cumpl[ií]) (?:solo )?(?:2|dos)/.test(last))
        out = { ...base, route: "scenario", scenario: "A", intervention: "FUN", user_intent: "decidir", visible_text: `Elegiste 4 días y hiciste 2, y esos dos los sostuviste${who}. ¿Qué pasa con los otros dos?` };
      else if (/(como lo que haya|llego (?:cansad[oa]|reventad[oa]).*como)/.test(last))
        out = { ...base, route: "scenario", scenario: "D", intervention: "FUN", user_intent: "contar", visible_text: "¿A quién no le ha pasado? Llegas reventado y comes lo que hay a mano. ¿A qué hora llegas, más o menos, y qué suele haber a esa hora?" };
      else if (/(en la oficina|piden).*(caldo|pasteles?|empanadas?|tortillas?|bol[oó]n|encebollado)/.test(last))
        out = { ...base, route: "scenario", scenario: "S", intervention: "PRA", user_intent: "decidir", visible_text: "Entras al pedido con tu propia porción. ¿Lo armamos con la mano? Y si quieres, decide hoy qué pides mañana, antes de que pregunten." };
      else if (/(no puedo pagar|ya no (?:puedo|alcanza).*(?:gimnasio|gym|membres)|membres[ií]a)/.test(last))
        out = { ...base, route: "scenario", scenario: "E", intervention: "PRA", user_intent: "decidir", visible_text: "Entonces entrenamos en casa, con lo que hay. Tu plan sigue igual de días. En Yo › Mi semana está el interruptor «Entreno en casa»; tus días y tu historial no cambian." };
      else if (/s[aá]nduche de chancho|salchipapa|corviche|fanesca/.test(last))
        out = { ...base, route: "scenario", scenario: "L", intervention: "PRA", user_intent: "entender", visible_text: `Ese plato todavía no lo tengo con sus datos${who}. Ya lo anoté para sumarlo. Mientras tanto, ¿lo armamos con sus partes o eliges el plato más parecido?` }; // lint-lang-allow
      else if (me.repeated && /^(?:despu[eé]s|antes)\.?$/.test(last.trim()))
        out = { ...base, route: "scenario", scenario: "K", intervention: "FUN", user_intent: "entender", visible_text: "Entonces la pregunta llega cuando ya está en el plato, y la respuesta ya la sabes: depende de cuánto. ¿Probamos al revés? Antes de servirte, una porción pequeña, y después no hay nada que preguntar." };
      else if (me.repeated)
        out = { ...base, route: "scenario", scenario: "K", intervention: "FUN", user_intent: "entender", visible_text: `Ya hablamos de esto varias veces${who}. ¿Me lo preguntas antes de comerlo o después?` };
      else if (/^(?:no|no gracias|ahora no|no quiero|mejor no)\.?$/.test(last.trim()))
        out = { ...base, route: "clarify", scenario: null, intervention: "ESC", user_intent: "contar", visible_text: "Está bien. Lo dejamos ahí; cuando quieras retomarlo, aquí estoy." };
      else if (/(hice la sentadilla con|sub[ií] de \d+ a \d+|mi primera semana|lo logr[eé]|me qued[oó] mejor la ropa)/.test(last))
        out = { ...base, route: "scenario", scenario: "W", intervention: "DES", user_intent: "contar", visible_text: "El doble en un mes, con las sesiones que hiciste aunque no tuvieras ganas. La próxima vez que tu cabeza te diga que no avanzas, ya tienes la prueba. ¿Subimos el peso o te quedas un par de sesiones donde estás?" };
      else if (/(volv[ií](?![a-záéíóúñ])|despu[eé]s de (?:un mes|semanas|mucho tiempo)|hace (?:un mes|semanas) que no|quiero retomar|retomo)/.test(last))
        out = { ...base, route: "scenario", scenario: "X", intervention: "DES", user_intent: "contar", visible_text: `Qué hubo${who}. Volviste, y eso es lo que mueve el plan. Si quieres, cuéntame qué pasó, tal como fue, sin tener que arreglarlo. Si no, retomamos donde nos quedamos: hoy tocan 10 minutos de tu próximo día de entreno.` };
      else if (/(ya no quiero seguir con esto|quiero dejar(?:lo| esto| la app| el plan)|ya no quiero (?:usar|hacer) esto)/.test(last))
        out = { ...base, route: "scenario", scenario: "Q", intervention: "HIP", user_intent: "explorar", visible_text: "Está bien que lo digas. Antes de decidir, ¿qué es lo que más te está pesando: el tiempo, la comida o que no ves resultados?" };
      else if (/(no bajo nada|la balanza no se mueve|no (?:se )?mueve la balanza|no he bajado|no estoy bajando|estancad)/.test(last))
        out = { ...base, route: "scenario", scenario: "P", intervention: "HIP", user_intent: "explorar", visible_text: "Entiendo la frustración. Veamos qué dice la evidencia, no solo la balanza: el peso sube y baja por agua, sal y digestión, y tres semanas es poco para leerlo. ¿Medimos la cintura cada domingo y revisamos en dos semanas?" };
      else if (/(mi (?:suegra|suegro|mam[aá]|esposo|esposa|pareja|familia|jefe|compa[nñ]eros?).*(resiente|insiste|presiona|se molesta|dice que)|repita? (?:el )?plato|como pajarito|otra vez con tu dieta)/.test(last))
        out = { ...base, route: "scenario", scenario: "S", intervention: "PRA", user_intent: "decidir", visible_text: "En muchas casas, servir es una forma de cariño. Rechazarlo puede sentirse como rechazarla a ella. Una opción: sírvete una porción más pequeña la primera vez y deja espacio para aceptar un poquito más. ¿Te sirve probar eso esta semana?" };
      else if (/(matrimonio|boda|navidad|carnaval|feriado|viajo|viaje a|cumplea[nñ]os|hotel sin gimnasio)/.test(last))
        out = { ...base, route: "scenario", scenario: "V", intervention: "PRA", user_intent: "decidir", visible_text: "Tu plan tiene la variante en casa sin equipo; sirve igual en un cuarto de hotel. ¿Dejamos dos sesiones de 20 minutos esa semana? Para una fiesta o una comida fuera, se disfruta, y al día siguiente sigue tu plan normal, sin compensar." };
      else if (/(dicen que|vi (?:un video|en tiktok|en internet)|es verdad que|\bengorda\b|escuch[eé] que)/.test(last))
        out = { ...base, route: "scenario", scenario: "K", intervention: "EDU", user_intent: "entender", visible_text: `No tengo una ficha revisada de eso${who}, así que prefiero no improvisar. Si quieres, cuéntame qué escuchaste y lo anoto para revisarlo contigo cuando haya una ficha.` };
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
        out = { ...base, route: "scenario", scenario: "E", intervention: "PRA", user_intent: "contar", visible_text: `Gracias por decírmelo${who}. Con ese ánimo, hoy conviene la versión corta, de 15 minutos. Si a mitad de camino quieres seguir, sigues con la completa.` };
      // v8: la persona señala que el respaldo se repite → se reconoce en una línea y se ofrecen tres atajos (botones que envía la app).
      else if (/(todo lo que sabes|es todo lo que (?:sabes|puedes)|otra vez lo mismo|(?:ya )?me (?:lo )?(?:dijiste|repetiste)|siempre (?:dices|respondes) lo mismo|te repites|repites (?:lo mismo|siempre))/.test(last))
        out = { ...base, route: "clarify", scenario: null, user_intent: "corregir", visible_text: pickVariant(["Tienes razón, ahí me repetí. ¿Te ayudo con tu entreno de hoy, con lo que comiste o con tu semana?", "Tienes razón, me repetí. Dime por dónde seguimos: tu entreno de hoy, lo que comiste o tu semana."], req.messages, hashText(last)), quick: "ayuda" };
      // v8: saludos y charla breve tienen su propia respuesta (nunca el «cuéntame más» genérico).
      else if (/^(?:hola+|buenas?(?: (?:tardes|noches|d[ií]as))?|buen d[ií]a|buenos d[ií]as|hey|ey|qu[eé] tal|qu[eé] hubo|saludos|(?:solo |nada m[aá]s )?(?:quer[ií]a|vengo a) saludar(?:te)?|hola,? (?:coach|ah[uú]))[\s!.,¡¿?]*$/.test(last.trim()) || /^(?:solo |nada m[aá]s )?quer[ií]a saludar/.test(last.trim()))
        out = { ...base, route: "clarify", scenario: null, user_intent: "contar", visible_text: pickVariant([
          me.nextLine ? `Hola${who}. ${me.nextLine} Si quieres, lo vemos juntos.` : `Hola${who}. ¿Cómo vas hoy?`,
          `Qué gusto${who}. ¿Cómo llegas hoy: con ganas, cansado o a medias?`,
          `Hola${who}. Aquí estoy. ¿Hablamos de tu entreno, de lo que comiste o de tu semana?`,
          `Buenas${who}. Cuéntame cómo vas y vemos qué sigue.`,
        ], req.messages, 0) };
      else if (/^(?:muchas )?gracias[\s!.,]*$|^(?:ja){2,}[\s!.]*$|^(?:je){2,}[\s!.]*$|^(?:jaja\w*|jeje\w*)[\s!.]*$|^(?:ok|okey|vale|listo|dale|perfecto|genial|chevere|chévere)[\s!.]*$/.test(last.trim()))
        out = { ...base, route: "clarify", scenario: null, user_intent: "cerrar", visible_text: pickVariant([
          `Con gusto${who}. Aquí sigo si algo se te complica.`,
          "Dale. Cuando quieras retomamos tu semana o lo que comiste.",
          "Perfecto. Si te surge algo del entreno o de la comida, me cuentas.",
          "Listo. Seguimos cuando quieras.",
        ], req.messages, hashText(last)) };
      else if (me.painHold)
        out = { ...base, route: "clarify", scenario: null, visible_text: `Antes de seguir${who}: ¿cómo va la molestia que reportaste? Si ya pasó, lo marcas en Hoy y retomamos la carga.` };
      else
        out = { ...base, route: "clarify", scenario: null, visible_text: pickVariant([
          `Cuéntame un poco más${who}. ¿Es sobre la sesión de hoy, sobre una comida o sobre cómo va tu semana?`,
          "No te entendí bien. ¿Me lo dices con otras palabras? Puedo ayudarte con tu entreno, tu comida o tu semana.",
          `Para ayudarte mejor${who}, dime si es del entreno de hoy, de lo que comiste o de cómo te sientes con el plan.`,
          "¿Qué necesitas hoy: algo del entreno, de la comida o de un día difícil?",
          "Cuéntame con un ejemplo: ¿qué pasó hoy con tu entreno o con tu comida?",
          "Quiero ayudarte, pero necesito un poco más. ¿Qué es lo que más te preocupa hoy: el entreno, la comida o el ánimo?",
          "Dime con tus palabras qué pasó y vemos juntos qué hacemos.",
        ], req.messages, hashText(last)) };
      return { output: out, usage: { inputTokens: 0, outputTokens: 0 }, modelId: "demo-scripted" };
    },
  };
}

/** Clasifica un fallo del relevo/modelo en un código cerrado (nunca guarda el mensaje de error: puede traer texto). */
export function classifyRelayFailure(e: unknown): RelayFailCode {
  const msg = e instanceof Error ? `${e.name} ${e.message}` : String(e);
  if (/timeout|abort/i.test(msg)) return "timeout";
  const m = /relevo (\d{3})/.exec(msg);
  if (m) return Number(m[1]) >= 500 ? "http_5xx" : "http_4xx";
  if (/fetch|network|failed|ECONN|ENOTFOUND/i.test(msg)) return "network";
  return "other";
}

/**
 * El coach nunca se queda callado: si el proveedor principal (relevo/Bedrock) falla, tarda más de `timeoutMs` o
 * devuelve vacío, ESE turno lo contesta el proveedor de respaldo (el de muestra). Las mismas guardias de `guardTurn` corren después.
 * Solo se usa donde el modo demostración está permitido; en producción un fallo sigue siendo un 503 honesto.
 */
export function createFallbackProvider(primary: LlmProvider, fallback: LlmProvider, opts: { timeoutMs?: number } = {}): LlmProvider {
  const timeoutMs = opts.timeoutMs ?? 20_000;
  return {
    kind: primary.kind,
    modelId: primary.modelId,
    async complete(req, signal) {
      try {
        const ctl = new AbortController();
        const timer = setTimeout(() => ctl.abort(), timeoutMs);
        const onAbort = () => ctl.abort();
        signal?.addEventListener("abort", onAbort);
        try {
          const res = await primary.complete(req, ctl.signal);
          if (res.output == null) throw new Error("empty");
          return res;
        } finally { clearTimeout(timer); signal?.removeEventListener("abort", onAbort); }
      } catch (e) {
        const res = await fallback.complete(req, signal);
        return { ...res, fallback: /^empty$/.test(e instanceof Error ? e.message : "") ? "empty" : classifyRelayFailure(e) };
      }
    },
  };
}
