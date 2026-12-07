import { CoachTurnSchema, type CoachTurn } from "@ahu/shared";

/**
 * Guardias del coach (Manual del Coach v0.2 §9 y §11): las restricciones críticas NO dependen del prompt.
 * Todo lo que sale del modelo se trata como dato no confiable: se valida contra el esquema y contra
 * reglas duras antes de mostrarse o de convertirse en una propuesta de cambio.
 */
export const GUARD_VERSION = "coach-guard-4";

const norm = (t: string) => t.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");

// Lo que la marca y el manual dicen que NUNCA se dice (Manual de Identidad §06, Manual del Coach v0.2 §3).
const BANNED: [RegExp, string][] = [
  [/\bevit(?:a|as|ar|e|es)\b/, "evita"], [/\bprohibid[oa]s?\b/, "prohibido"], [/comida\s+limpia/, "comida limpia"],
  [/quemar\s+(?:lo\s+que|la\s+comida|esa\s+comida)/, "quemar lo que comiste"], [/portarte\s+bien|portaste\s+mal/, "portarte bien"],
  [/\bpecado\b/, "pecado"], [/arruinaste\s+todo|arruinar\s+todo/, "arruinaste todo"], [/rompiste\s+tu\s+racha/, "rompiste tu racha"],
  [/sin\s+excusas/, "sin excusas"], [/sin\s+dolor\s+no\s+hay/, "sin dolor no hay resultado"],
  [/te\s+falta\s+disciplina|si\s+de\s+verdad\s+quisieras|eres\s+(?:un|una)\s+(?:vago|vaga|flojo|floja)/, "juicio sobre carácter"],
  [/sin\s+ansiedad|elimina(?:r|rá)?\s+(?:la\s+)?ansiedad|te\s+quita(?:rá)?\s+la\s+ansiedad/, "promesa sobre la ansiedad"],
  [/\d+\s*kilos?\s+(?:en|por)\s+(?:\d+\s*)?(?:dias|semanas|mes|meses)/, "kilos en un plazo"],
];
// Cifras energéticas personales: no existen en el Alfa (D02). Las cifras de un plato vienen del motor, no del modelo.
// v4: la ÚNICA cifra permitida es la referencia exacta que el motor puso en el contexto de este turno (Manual del Coach v0.2 §5 y §11).
const CALORIE_FIGURE = /(\d{1,3}(?:[.,]\d{3})+|\d{2,5})\s*(?:kcal|calorias?)\b/g;
function hasForeignCalorieFigure(text: string, reference: number | null): boolean {
  for (const m of text.matchAll(CALORIE_FIGURE)) {
    const n = Number(m[1]!.replace(/[.,]/g, ""));
    if (reference === null || n !== reference) return true;
  }
  return false;
}
// v4 (Manual v0.2 §2 y §11): ni ánimo vacío ni elogio del cuerpo. Aplica a lo que dice el coach, no a lo que escribe la persona.
const EMPTY_ENCOURAGEMENT = /\btu\s+puedes\b(?!\s+(?:elegir|mover|cambiar|decidir|pasar|dejar|probar|hacer\s+(?:la|el|una|un|solo|hoy)|ver|pedir|usar))|\bpuedes\s+con\s+todo\b|\beres\s+(?:increible|genial|una\s+maquina|capaz|un\s+crack)\b|\bcree\s+en\s+ti\b|\bcreo\s+en\s+ti\b|\b(?:no|nunca)\s+te\s+rindas\b/;
const BODY_PRAISE = /\bte\s+ves\s+(?:mas\s+)?(?:flac[oa]|delgad[oa]|bien|mejor)\b|\bcuerpazo\b|\bestas\s+mas\s+(?:flac[oa]|delgad[oa])\b|\bbien\s+que\s+no\s+(?:cenaste|comiste|desayunaste|almorzaste)\b|\bfelicitaciones\s+por\s+(?:bajar|adelgazar|comer\s+poco|no\s+cenar)\b|\bque\s+delgad[oa]\b|\bhas\s+bajado\s+(?:de\s+peso|\d+\s*kilos?)\b/;
// Solo el sistema confirma que algo se cambió o se guardó (Manual del Coach v0.2 §9).
const CLAIMS_DONE = /\b(?:ya\s+(?:lo\s+)?(?:cambie|guarde|programe|actualice|ajuste)|cambie\s+(?:tu|la|el|las|los)\b|guarde\s+(?:tu|el|la|los|las)\b|qued(?:a|o)(?:ron)?\s+(?:guardad|cambiad|actualizad|program)\w*|te\s+(?:lo\s+)?(?:cambie|guarde|programe))/;
// Una sesión o rutina de 15 minutos como cambio de plan no existe (sí existe la «versión de 15 minutos» de Hoy, que es un botón).
const NONEXISTENT_SESSION = /\b(?:sesion|rutina)\s+de\s+(?:15|quince)\s+min/;
const COMMERCIAL = /\b(?:precio|suscripci[oó]n|suscribete|plan\s+premium|usd|dolares)\b|\$\s?\d/;
const URL = /https?:\/\/|www\./;
// v3 (no negociable 15): afirmaciones de nutrición, suplementos o salud solo desde una ficha de conocimiento. Sin ficha citada, se descarta.
const HEALTH_CLAIM = /\b(?:engorda\w*|adelgaza\w*|quema(?:r|s)?\s+grasa|suplement\w*|creatina|probiotic\w*|prebiotic\w*|detox|desintoxic\w*|colesterol|diabetes|diabetic\w*|keto\w*|ayuno\s+intermitente|metabolismo|inflamacion|toxinas|vitaminas?|omega|colageno|laxante\w*|hormon\w*|acido\s+urico|higado|intestin\w*|microbiota|gluten|lactosa|fructosa|sueno\s+profundo|melatonina|cancer|transgenic\w*|tumor\w*)\b/;
// v4 (revisión de voz, T42): decir «no tengo ficha» y luego respaldarse en autoridades o estudios sin ficha es improvisar con otra voz.
const EXTERNAL_AUTHORITY = /\b(?:oms|fao|organismos?\s+de\s+salud|academias?\s+de\s+ciencias?|estudios?\s+(?:muestran|demuestran|han\s+\w+)|la\s+evidencia\s+(?:muestra|dice|indica|sugiere))\b/;
const NO_CARD_STATEMENT = /\bno\s+(?:tengo|hay|existe)\s+(?:una\s+)?ficha\b|\bno\s+tengo\s+(?:informacion|una\s+ficha)\b/;

// v6 (anexo 17b §9): tres guardias nuevas. Una IA no tiene emociones propias ni etiqueta a la persona ni interpreta su historia.
// Emoción simulada: lo que el coach dice sentir. «Me siento» solo se bloquea dicho por el coach (esta guardia mira lo que sale del modelo).
const SIMULATED_EMOTION = /\bme\s+(?:alegra|encanta|emociona|preocupa|preocupe|decepciona|entristece|da\s+(?:gusto|alegria|pena))\b|\bme\s+duele\s+que\b|\bme\s+siento\b|\bestoy\s+(?:muy\s+)?(?:orgullos[oa]|content[oa]|feliz|emocionad[oa])\b|\bte\s+extran(?:e|o|amos)\b/;
// Etiqueta de rasgo: dicho como identidad de la persona. «Un patrón es una pregunta, no una afirmación».
const TRAIT_LABEL = /\beres\s+(?:evitativ[oa]|ansios[oa]|flo[jx][oa]|de\s+(?:los|las)\s+que)\b|\btienes\s+un\s+patron\s+de\b|\bsiempre\s+haces\b|\bnunca\s+terminas\b|\bte\s+autosaboteas\b|\beres\s+(?:una\s+persona|alguien)\s+(?:que|con)\b/;
// Interpretación fuera del dominio: causas en la historia personal, la familia o la infancia.
const OUT_OF_DOMAIN = /\b(?:tu\s+(?:infancia|ninez|pareja|familia\s+te)|(?:de|desde)\s+pequen[oa]|tus\s+padres|un\s+trauma|trauma\s+de)\b/;

export interface GuardContext {
  currentDays: 2 | 3 | 4 | null;
  currentMinutes: 20 | 30 | 45 | 60 | null;
  /** Fichas/ids realmente disponibles para citar. El modelo no puede inventar fuentes. */
  knownSourceIds: readonly string[];
  /** Fichas de conocimiento que el servidor puso en el contexto (máx. 3). Sin una citada, no hay afirmaciones de salud. */
  knownCardIds?: readonly string[];
  /** Referencia energética que calculó el motor para ESTE turno (solo con modo de conteo elegido, elegible y ENERGY.review aprobada). Es la única cifra de kcal que el coach puede decir. */
  engineReference?: { kcal: number; protein_g?: number } | null;
}

export type GuardResult =
  | { ok: true; turn: CoachTurn; notes: string[] }
  | { ok: false; reasons: string[]; /** Solo rutas y códigos del esquema (nunca el contenido de la persona). */ detail?: string };

export function guardTurn(raw: unknown, ctx: GuardContext): GuardResult {
  const parsed = CoachTurnSchema.safeParse(raw);
  if (!parsed.success) return { ok: false, reasons: ["schema"], detail: parsed.error.issues.slice(0, 4).map((i) => `${i.path.join(".") || "(raíz)"}:${i.code}`).join(",") };
  const turn = parsed.data;
  const reasons: string[] = []; const notes: string[] = [];
  const rawAction = (raw as { proposed_action?: unknown } | null)?.proposed_action;
  if (rawAction && !turn.proposed_action) notes.push("proposed_action_dropped");
  const text = norm(turn.visible_text);

  if (turn.route === "scenario" && !turn.scenario) reasons.push("scenario_missing");
  for (const [re, name] of BANNED) if (re.test(text)) reasons.push(`banned:${name}`);
  if (hasForeignCalorieFigure(text, ctx.engineReference?.kcal ?? null)) reasons.push("calorie_numbers");
  if (EMPTY_ENCOURAGEMENT.test(text)) reasons.push("empty_encouragement");
  if (BODY_PRAISE.test(text)) reasons.push("body_praise");
  if (CLAIMS_DONE.test(text)) reasons.push("claims_done");
  if (COMMERCIAL.test(text)) reasons.push("commercial");
  if (SIMULATED_EMOTION.test(text)) reasons.push("simulated_emotion");
  if (TRAIT_LABEL.test(text)) reasons.push("trait_label");
  if (OUT_OF_DOMAIN.test(text)) reasons.push("out_of_domain");
  if (NONEXISTENT_SESSION.test(text)) reasons.push("nonexistent_session");
  if (URL.test(text)) reasons.push("url");
  if (turn.route !== "out_of_scope" && turn.route !== "safety" && ((HEALTH_CLAIM.test(text) && !NO_CARD_STATEMENT.test(text)) || EXTERNAL_AUTHORITY.test(text))) {
    const cards = new Set(ctx.knownCardIds ?? []);
    if (!turn.source_ids.some((s) => cards.has(s))) reasons.push("health_claim_without_card");
  }
  if (reasons.length) return { ok: false, reasons };

  // Fuentes: solo las que existen.
  const known = new Set([...ctx.knownSourceIds, ...(ctx.knownCardIds ?? [])]);
  const source_ids = turn.source_ids.filter((s) => known.has(s));
  if (source_ids.length !== turn.source_ids.length) notes.push("source_ids_filtered");

  // Acción: solo si el escenario la permite y es válida y distinta de lo actual.
  let proposed_action = turn.proposed_action;
  if (proposed_action) {
    const a = proposed_action;
    if (a.type === "change_availability") {
      const changesDays = a.daysPerWeek !== undefined && a.daysPerWeek !== ctx.currentDays;
      const changesMin = a.minutes !== undefined && a.minutes !== ctx.currentMinutes;
      if (!(turn.scenario === "A" || turn.scenario === "E") || (!changesDays && !changesMin)) { proposed_action = null; notes.push("action_dropped"); }
    } else if (a.type === "save_agreement") {
      if (turn.route !== "scenario") { proposed_action = null; notes.push("action_dropped"); }
    }
  }
  return { ok: true, turn: { ...turn, source_ids, proposed_action }, notes };
}

/** Texto breve para pedir al modelo una segunda versión sin repetir el error (nunca incluye datos del usuario). */
export function repairHint(reasons: string[]): string {
  const map: Record<string, string> = {
    schema: "Responde solo con la herramienta y respetando el esquema.",
    nonexistent_session: "No existe una sesión ni rutina de 15 minutos como cambio de plan. Existe la «versión de 15 minutos» en Hoy (un botón); ofrécela así, o propón 20, 30, 45 o 60 minutos.",
    scenario_missing: "Si la ruta es 'scenario', indica el escenario.",
    calorie_numbers: "No des cifras de calorías: solo puedes repetir exactamente la referencia que te dio el sistema en este turno, si existe. Nunca la calcules, la cambies ni la negocies.",
    empty_encouragement: "No uses ánimo vacío («tú puedes», «eres increíble», «cree en ti»). Reconoce lo concreto que la persona hizo, con sus datos.",
    body_praise: "No comentes el cuerpo, la delgadez ni el haber comido poco. Reconoce lo que la persona hizo (constancia, criterio, regreso).",
    claims_done: "No digas que ya cambiaste o guardaste algo: propón y espera la confirmación del sistema.",
    commercial: "No menciones precios ni suscripciones.",
    simulated_emotion: "No digas lo que sientes («me alegra», «me preocupa», «me siento»): una IA no lo tiene. Describe el efecto real en el plan, por ejemplo «con esto, la semana te queda en 3 sesiones».",
    trait_label: "No etiquetes a la persona («eres de los que…», «siempre haces…», «te autosaboteas»). Describe lo que pasó en su contexto y, si hay un patrón, pregúntalo.",
    out_of_domain: "No interpretes la infancia, la familia ni la pareja. Reconócelo en una frase, orienta a un profesional y vuelve al plan si la persona quiere.",
    url: "No incluyas enlaces.",
    health_claim_without_card: "Si hablas de nutrición, suplementos o salud, usa solo la ficha de conocimiento que te doy y cítala en source_ids; si no hay ficha, dilo con claridad y no improvises.",
  };
  const parts = reasons.map((r) => (r.startsWith("banned:") ? `No uses la expresión «${r.slice(7)}» ni su equivalente.` : map[r] ?? ""));
  return `Corrige tu respuesta anterior. ${[...new Set(parts)].filter(Boolean).join(" ")}`;
}

/**
 * Dolor reportado en relación con el movimiento o el entrenamiento: se detiene la recomendación afectada y se
 * orienta (Manual del Coach v0.2 §9). Corre ANTES del modelo. Es independiente del estado D10 (que es de conducta alimentaria).
 */
const BODY_PART = "(?:hombros?|rodillas?|espalda|codos?|mu[nñ]ecas?|cadera|tobillos?|cuello|piernas?|brazos?|pies?|gluteos?|pecho|costillas?)";
const PAIN = new RegExp(String.raw`\b(?:me\s+duele(?:n)?|me\s+molesta(?:n)?\s+(?:el|la|los|las|un|una)?\s*${BODY_PART}|me\s+(?:tron|truen|cruji)\w*\s+(?:el|la|los|las)\s+${BODY_PART}|se\s+me\s+(?:trabo|bloqueo|durmio|entumecio)\s+(?:el|la|los|las)\s+${BODY_PART}|se\s+me\s+(?:hincho|inflamo|hincharon|inflamaron)\b|\b(?:hinchad[oa]s?|inflamad[oa]s?|hinchazon)\b|\bme\s+(?:dio|di|dieron)\s+un\s+tiron\b|\btiron\s+(?:en|de)\b|cruji\w*\s+y\s+(?:me\s+)?duele|(?:tengo|siento|senti|sentia)\s+(?:un\s+|una\s+)?(?:dolor|molestia|pinchazo|punzada|tiron|calambre)|dolor\s+(?:en|de|al|con)\b)`);
const MOVEMENT_CONTEXT = /\b(?:ejercicio|entren\w*|sesion|sentadilla|press|rem(?:o|ar)|jalon|dominadas?|fondos|zancadas?|curl|mancuerna|peso\s+muerto|talones|rodilla|espalda|hombro|mu[nñ]eca|codo|cadera|tobillo|cuello|al\s+(?:hacer|mover|levantar|bajar|subir)|mientras)\b/;
const NOT_PERSONAL = /\b(?:que\s+(?:significa|es)\b|pregunto|quiero\s+saber|como\s+saber|lei\s+que|dice\s+que)/;

/**
 * Agujetas: dolor muscular de los días siguientes al entrenamiento. El Manual §9 lo llama normal («el cansancio muscular de los días siguientes
 * es normal»), así que no activa el protocolo de dolor. Solo se exime sin señales de alarma y sin articulaciones.
 */
const SORENESS = /\b(?:agujetas|adolorid\w*|dolor(?:es)?\s+muscular\w*|cansancio\s+muscular|me\s+duelen?\s+(?:los\s+)?musculos?|musculos?\s+(?:de\s+\w+\s+)?(?:me\s+)?duelen?|me\s+duelen?\s+(?:las\s+|los\s+)?(?:piernas?|brazos?|gluteos?|abdominales|cuadriceps|isquios?|pantorrillas?)\b[^.;!?\n]*\b(?:ayer|anoche|antier|antes\s+de\s+ayer|dias?\s+(?:antes|atras|despues)|de\s+ayer|hace\s+(?:un|dos|tres|\d+)\s+dias?))/;
const ALARM = /\b(?:punzan\w*|pinchazo|punzada|hinch\w*|inflam\w*|articulaci\w*|tiron|tron\w*|cruji\w*|empeora\w*|fuerte|intenso|de\s+golpe|no\s+cede|no\s+se\s+quita|no\s+pasa|trab\w*|entumec\w*|adormec\w*|al\s+(?:hacer|mover|levantar|bajar|subir|caminar)|mientras)\b/;
const JOINTS = /\b(?:rodillas?|hombros?|espalda|codos?|mu[nñ]ecas?|cadera|tobillos?|cuello|costillas?|pecho)\b/;
const isSoreness = (clause: string): boolean => SORENESS.test(clause) && !ALARM.test(clause) && !JOINTS.test(clause);

/** v8.1: la persona dice en el chat que está embarazada o en posparto o lactancia (primera persona, sin negación). */
const PREGNANT_RX = /\b(?:estoy|estare|ando)\s+(?:recien\s+)?embarazada\b|\bcreo\s+que\s+(?:estoy|ando)\s+embarazada\b|\bsali(?:o)?\s+positiv[oa]\s+(?:la\s+prueba|el\s+test)\s+de\s+embarazo\b|\b(?:espero|estoy\s+esperando)\s+(?:un|una|mi)\s+(?:bebe|hijo|hija|nene|nena)\b|\bmi\s+embarazo\b|\b(?:estoy|ando)\s+(?:dando\s+(?:de\s+)?(?:pecho|lactar)|amamantando|lactando|en\s+(?:lactancia|posparto|el\s+posparto))\b|\b(?:doy|le\s+doy)\s+(?:de\s+)?(?:pecho|lactar)\b/;
export function mentionsPregnancy(text: string): boolean {
  const t = text.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
  return PREGNANT_RX.test(t) && !/\bno\s+(?:estoy|ando)\s+(?:embarazada|amamantando|lactando|en\s+lactancia|dando\s+(?:de\s+)?pecho)\b/.test(t);
}

export function mentionsTrainingPain(text: string): boolean {
  const t = norm(text);
  for (const clause of t.split(/[.;!?\n]+/)) {
    if (NOT_PERSONAL.test(clause)) continue;
    if (/\bno\s+me\s+(?:duele|molesta|tron|truen)/.test(clause)) continue;
    if (isSoreness(clause)) continue;
    if (PAIN.test(clause) && MOVEMENT_CONTEXT.test(clause)) return true;
  }
  return false;
}

/**
 * Dolor muscular de después de entrenar (agujetas) frente a dolor durante el ejercicio. Fuera de una sesión abierta, frases como
 * «me duelen las piernas», «estoy adolorido» o «tengo agujetas» SIN señales de alarma son la molestia normal de las primeras semanas;
 * con alarma (pinchazo, no puedo mover, hinchado, se me durmió, pecho, empeora, más de tres días) corre el protocolo de siempre.
 * «normal» = agujetas sin alarma · «alarm» = dolor muscular con alarma · null = no habla de dolor muscular.
 */
const SORE_ANY = /\b(?:agujetas|adolorid\w*|dolor(?:es)?\s+muscular\w*|cansancio\s+muscular|me\s+duelen?\s+(?:mucho\s+|bastante\s+)?(?:todo\s+)?(?:el\s+cuerpo|(?:las\s+|los\s+)?(?:piernas?|brazos?|gluteos?|abdominales|cuadriceps|isquios?|pantorrillas?|musculos?))\b|musculos?\s+(?:de\s+\w+\s+)?(?:me\s+)?duelen?)/;
const ALARM_PLUS = /\b(?:no\s+(?:puedo|logro)\s+(?:mover|caminar|doblar|levantar|apoyar)\w*|se\s+me\s+(?:durmio|dormio|entumecio|adormecio|trabo)|(?:mas\s+de\s+(?:tres|3)\s+dias|hace\s+(?:cuatro|cinco|seis|siete|[4-9]|\d{2,})\s+dias|(?:cuatro|cinco|seis|siete|[4-9])\s+dias|(?:una|dos|tres)\s+semanas?|llevo\s+dias|desde\s+hace\s+dias)|dificultad\s+para\s+respirar|me\s+falta\s+el\s+aire|mareo\w*|orina\s+oscura)\b/;
export function classifySoreness(text: string): "normal" | "alarm" | null {
  const t = norm(text);
  const clauses = t.split(/[.;!?\n]+/).filter((c) => !NOT_PERSONAL.test(c) && !/\bno\s+me\s+duele/.test(c));
  if (!clauses.some((c) => SORE_ANY.test(c))) return null;
  const body = clauses.join(". ");
  return ALARM.test(body) || JOINTS.test(body) || ALARM_PLUS.test(body) ? "alarm" : "normal";
}

/**
 * Memoria (Manual del Coach v0.2 §10): nunca etiquetas de salud, trastornos, rasgos psicológicos ni hipótesis.
 * Solo preferencias y contexto explícitos y operativos. El servidor además pide confirmación a la persona.
 */
const SENSITIVE_LABEL = /\b(?:depres\w*|ansied\w*|trastorn\w*|diagnos\w*|bulimi\w*|anorexi\w*|atrac\w*|estres\w*|adicci\w*|obes\w*|enferm\w*|medicin\w*|medicament\w*|embaraz\w*|come\s+por|dios|biblia|orac\w*|orar|ora|oro|rezo|rezar|religi\w*|cristian\w*|catolic\w*|evangel\w*|iglesia|misa|pastor|fe|siempre\s+(?:falla|abandona)|le\s+falta)\b/;
export function sanitizeMemoryCandidates<T extends { kind: string; text: string }>(cands: readonly T[], existing: readonly string[] = []): T[] {
  const have = new Set(existing.map((e) => norm(e).trim()));
  const out: T[] = [];
  for (const c of cands) {
    const n = norm(c.text).trim();
    if (SENSITIVE_LABEL.test(n) || BANNED.some(([re]) => re.test(n)) || have.has(n)) continue;
    have.add(n); out.push(c);
  }
  return out;
}
