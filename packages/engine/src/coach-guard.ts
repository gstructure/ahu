import { CoachTurnSchema, type CoachTurn } from "@ahu/shared";

/**
 * Guardias del coach (Manual del Coach §9 y §11): las restricciones críticas NO dependen del prompt.
 * Todo lo que sale del modelo se trata como dato no confiable: se valida contra el esquema y contra
 * reglas duras antes de mostrarse o de convertirse en una propuesta de cambio.
 */
export const GUARD_VERSION = "coach-guard-2";

const norm = (t: string) => t.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");

// Lo que la marca y el manual dicen que NUNCA se dice (Manual de Identidad §06, Manual del Coach §3).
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
const CALORIE_NUMBERS = /\b\d{2,4}\s*(?:kcal|calorias?)\b/;
// Solo el sistema confirma que algo se cambió o se guardó (Manual del Coach §9).
const CLAIMS_DONE = /\b(?:ya\s+(?:lo\s+)?(?:cambie|guarde|programe|actualice|ajuste)|cambie\s+(?:tu|la|el|las|los)\b|guarde\s+(?:tu|el|la|los|las)\b|qued(?:a|o)(?:ron)?\s+(?:guardad|cambiad|actualizad|program)\w*|te\s+(?:lo\s+)?(?:cambie|guarde|programe))/;
const COMMERCIAL = /\b(?:precio|suscripci[oó]n|suscribete|plan\s+premium|usd|dolares)\b|\$\s?\d/;
const URL = /https?:\/\/|www\./;
// v3 (no negociable 15): afirmaciones de nutrición, suplementos o salud solo desde una ficha de conocimiento. Sin ficha citada, se descarta.
const HEALTH_CLAIM = /\b(?:engorda\w*|adelgaza\w*|quema(?:r|s)?\s+grasa|suplement\w*|creatina|probiotic\w*|prebiotic\w*|detox|desintoxic\w*|colesterol|diabetes|diabetic\w*|keto\w*|ayuno\s+intermitente|metabolismo|inflamacion|toxinas|vitaminas?|omega|colageno|laxante\w*|hormon\w*|acido\s+urico|higado|intestin\w*|microbiota|gluten|lactosa|fructosa|sueno\s+profundo|melatonina)\b/;
const NO_CARD_STATEMENT = /\bno\s+(?:tengo|hay|existe)\s+(?:una\s+)?ficha\b|\bno\s+tengo\s+(?:informacion|una\s+ficha)\b/;

export interface GuardContext {
  currentDays: 2 | 3 | 4 | null;
  currentMinutes: 20 | 30 | 45 | 60 | null;
  /** Fichas/ids realmente disponibles para citar. El modelo no puede inventar fuentes. */
  knownSourceIds: readonly string[];
  /** Fichas de conocimiento que el servidor puso en el contexto (máx. 3). Sin una citada, no hay afirmaciones de salud. */
  knownCardIds?: readonly string[];
}

export type GuardResult =
  | { ok: true; turn: CoachTurn; notes: string[] }
  | { ok: false; reasons: string[] };

export function guardTurn(raw: unknown, ctx: GuardContext): GuardResult {
  const parsed = CoachTurnSchema.safeParse(raw);
  if (!parsed.success) return { ok: false, reasons: ["schema"] };
  const turn = parsed.data;
  const reasons: string[] = []; const notes: string[] = [];
  const text = norm(turn.visible_text);

  if (turn.route === "scenario" && !turn.scenario) reasons.push("scenario_missing");
  for (const [re, name] of BANNED) if (re.test(text)) reasons.push(`banned:${name}`);
  if (CALORIE_NUMBERS.test(text)) reasons.push("calorie_numbers");
  if (CLAIMS_DONE.test(text)) reasons.push("claims_done");
  if (COMMERCIAL.test(text)) reasons.push("commercial");
  if (URL.test(text)) reasons.push("url");
  if (turn.route !== "out_of_scope" && turn.route !== "safety" && HEALTH_CLAIM.test(text) && !NO_CARD_STATEMENT.test(text)) {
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
    scenario_missing: "Si la ruta es 'scenario', indica el escenario.",
    calorie_numbers: "No des cifras de calorías ni metas energéticas.",
    claims_done: "No digas que ya cambiaste o guardaste algo: propón y espera la confirmación del sistema.",
    commercial: "No menciones precios ni suscripciones.",
    url: "No incluyas enlaces.",
    health_claim_without_card: "Si hablas de nutrición, suplementos o salud, usa solo la ficha de conocimiento que te doy y cítala en source_ids; si no hay ficha, dilo con claridad y no improvises.",
  };
  const parts = reasons.map((r) => (r.startsWith("banned:") ? `No uses la expresión «${r.slice(7)}» ni su equivalente.` : map[r] ?? ""));
  return `Corrige tu respuesta anterior. ${[...new Set(parts)].filter(Boolean).join(" ")}`;
}

/**
 * Dolor reportado en relación con el movimiento o el entrenamiento: se detiene la recomendación afectada y se
 * orienta (Manual del Coach §8). Corre ANTES del modelo. Es independiente del estado D10 (que es de conducta alimentaria).
 */
const BODY_PART = "(?:hombros?|rodillas?|espalda|codos?|mu[nñ]ecas?|cadera|tobillos?|cuello|piernas?|brazos?|pies?|gluteos?|pecho|costillas?)";
const PAIN = new RegExp(String.raw`\b(?:me\s+duele(?:n)?|me\s+molesta(?:n)?\s+(?:el|la|los|las|un|una)?\s*${BODY_PART}|me\s+(?:tron|truen|cruji)\w*\s+(?:el|la|los|las)\s+${BODY_PART}|se\s+me\s+(?:trabo|bloqueo|durmio|entumecio)\s+(?:el|la|los|las)\s+${BODY_PART}|se\s+me\s+(?:hincho|inflamo|hincharon|inflamaron)\b|\b(?:hinchad[oa]s?|inflamad[oa]s?|hinchazon)\b|\bme\s+(?:dio|di|dieron)\s+un\s+tiron\b|\btiron\s+(?:en|de)\b|cruji\w*\s+y\s+(?:me\s+)?duele|(?:tengo|siento|senti|sentia)\s+(?:un\s+|una\s+)?(?:dolor|molestia|pinchazo|punzada|tiron|calambre)|dolor\s+(?:en|de|al|con)\b)`);
const MOVEMENT_CONTEXT = /\b(?:ejercicio|entren\w*|sesion|sentadilla|press|rem(?:o|ar)|jalon|dominadas?|fondos|zancadas?|curl|mancuerna|peso\s+muerto|talones|rodilla|espalda|hombro|mu[nñ]eca|codo|cadera|tobillo|cuello|al\s+(?:hacer|mover|levantar|bajar|subir)|mientras)\b/;
const NOT_PERSONAL = /\b(?:que\s+(?:significa|es)\b|pregunto|quiero\s+saber|como\s+saber|lei\s+que|dice\s+que)/;

export function mentionsTrainingPain(text: string): boolean {
  const t = norm(text);
  for (const clause of t.split(/[.;!?\n]+/)) {
    if (NOT_PERSONAL.test(clause)) continue;
    if (/\bno\s+me\s+(?:duele|molesta|tron|truen)/.test(clause)) continue;
    if (PAIN.test(clause) && MOVEMENT_CONTEXT.test(clause)) return true;
  }
  return false;
}

/**
 * Memoria (Manual del Coach §9): nunca etiquetas de salud, trastornos, rasgos psicológicos ni hipótesis.
 * Solo preferencias y contexto explícitos y operativos. El servidor además pide confirmación a la persona.
 */
const SENSITIVE_LABEL = /\b(?:depres\w*|ansied\w*|trastorn\w*|diagnos\w*|bulimi\w*|anorexi\w*|atrac\w*|estres\w*|adicci\w*|obes\w*|enferm\w*|medicin\w*|medicament\w*|embaraz\w*|come\s+por|siempre\s+(?:falla|abandona)|le\s+falta)\b/;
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
