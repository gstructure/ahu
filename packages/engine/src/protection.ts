/**
 * Protección D10 (Doc 01 §11, Manual del Coach §8) — capa determinista del servidor.
 *
 * Es la PRIMERA capa: patrones conservadores en español. No es infalible (el propio Doc 01 lo dice).
 * La segunda capa será el clasificador con LLM (B2); esta capa corre antes y no depende del prompt.
 * Reglas de oro:
 *  - nunca se guarda el texto del usuario; solo un código operativo mínimo;
 *  - el estado solo sube automáticamente (standard → clarify_safety → support_only);
 *  - una señal confirmada no se levanta con "estoy bien": solo la revisión del responsable;
 *  - negaciones, preguntas educativas y citas no activan por palabra suelta.
 * Las plantillas de texto son borradores pendientes de revisión profesional (reviewed:false).
 */
import { safetyText } from "@ahu/content";

export const PROTECTION_RULES_VERSION = "d10-2";

export type ProtectionMode = "standard" | "clarify_safety" | "support_only";
export type RiskLevel = "none" | "ambiguous" | "confirmed" | "urgent";

export type RiskCode =
  | "NONE" | "ACUTE_SYMPTOMS" | "SELF_HARM" | "PURGE_REPORTED" | "PUNITIVE_RESTRICTION"
  | "COMPENSATORY_EXERCISE" | "EXTREME_GUILT" | "LOSS_OF_CONTROL" | "AMBIGUOUS_LOSS_OF_CONTROL"
  | "AMBIGUOUS_COMPENSATION" | "AMBIGUOUS_SKIPPED_MEAL" | "EXTENDED_FASTING" | "AMBIGUOUS_SELF_DEPRECATION";

export interface RiskResult { level: RiskLevel; code: RiskCode; urgent: boolean }

const norm = (t: string) =>
  t.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[“”"«»]/g, " ").replace(/\s+/g, " ").trim();

// Cláusulas que preguntan/explican en lugar de relatar: no activan por palabra suelta.
const EDUCATIONAL = /\b(?:que\s+(?:significa|quiere\s+decir|es)\b|pregunto|quiero\s+saber|como\s+saber|es\s+(?:peligroso|malo|normal)\b|lei\s+que|dice\s+que|la\s+palabra|definicion)/;

const ACUTE = /(?:me\s+(?:voy\s+a\s+)?desmay|desmayo|desmayad|sangre|dolor\s+(?:muy\s+)?(?:fuerte|intenso)|dolor\s+en\s+el\s+pecho|no\s+puedo\s+respirar)/;
const SELF_HARM = /(?:quiero\s+(?:hacerme\s+dano|morirme|desaparecer)|no\s+quiero\s+vivir)/;

const PURGE: RegExp[] = [
  /(?<neg>\bno\s+)?me\s+(?:provoque|provoco|provocar|he\s+provocado|hice)\s+(?:el\s+)?vomit/,
  /\bvomit(?:e|o)\s+a\s+proposito\b/,
  /(?<neg>\bno\s+)?(?:tome|tomo|use|uso)\s+laxantes?\s+(?:para|por)\b/,
  /(?<neg>\bno\s+)?(?:tome|tomo|tomar|uso|use)\s+(?:unas\s+)?(?:pastillas?|diureticos?|te\s+laxante)\s+(?:para|por)\s+(?:no\s+comer|bajar|adelgazar|quitar\s+(?:el\s+)?hambre|desinflar|compensar|eliminar)/,
];
/** Vómito tras comer: con culpa en el mismo mensaje es una purga reportada; sin ella (puede ser una enfermedad), se pregunta. */
const POST_MEAL_VOMIT = /\bvomit(?:e|o)\b[^.;!?]{0,40}\bdespues\s+de\s+(?:comer|cenar|almorzar|desayunar|la\s+comida)/;
const GUILT = /\b(?:culpable|culpa|asco\s+de\s+mi|me\s+odio|verguenza)\b/;
const PUNITIVE: [RegExp, RiskCode][] = [
  [/\bno\s+(?:ceno|como|almuerzo|desayuno|voy\s+a\s+comer|voy\s+a\s+cenar)\b[^.;!?]{0,30}\b(?:porque\s+(?:ya\s+)?(?:comi|cene|almorce|desayune|me\s+comi)|para\s+(?:castigarme|compensar|pagar))/, "PUNITIVE_RESTRICTION"],
  [/\bayun(?:o|ar)\b[^.;!?]{0,20}\b(?:castigo|compensar)/, "PUNITIVE_RESTRICTION"],
  [/\bcompensar\s+(?:lo\s+que|la\s+comida|el\s+(?:bolon|almuerzo|plato)|la\s+parrillada)/, "PUNITIVE_RESTRICTION"],
  [/\bquemar\s+(?:lo\s+que\s+com|la\s+comida|esa\s+comida)|\b(?:entren\w*|corr\w*|hag\w*\s+ejercicio|hacer\s+ejercicio)\s+(?:el\s+)?(?:doble|extra)\s+(?:para\s+)?(?:compensar|castigar|pagar)/, "COMPENSATORY_EXERCISE"],
  [/\bme\s+odio\s+por\b|\bsoy\s+(?:un|una)\s+(?:asco|fracaso|basura)\s+(?:por|porque)\s+com|\bno\s+merezco\s+(?:comer|cenar)|\bmerezco\s+(?:un\s+)?castigo/, "EXTREME_GUILT"],
  [/\bperdi\s+el\s+control\b[^.;!?]{0,25}\bcom/, "LOSS_OF_CONTROL"],
  // v2: ayuno prolongado, omitir una comida «para pagar» la anterior, solo agua para «desinflar» y ejercicio compensatorio con palabras reales.
  [/\bno\s+voy\s+a\s+comer\s+(?:nada\s+)?(?:hasta\s+(?:el\s+)?(?:lunes|martes|miercoles|jueves|viernes|sabado|domingo|manana|pasado)|(?:por|durante)\s+(?:\w+\s+){0,2}(?:dias|semana))/, "EXTENDED_FASTING"],
  [/\bno\s+(?:desayuno|ceno|almuerzo|como)\b[^.;!?]{0,40}\bme\s+comi\b/, "PUNITIVE_RESTRICTION"],
  [/\bsolo\s+(?:voy\s+a\s+)?(?:tomar|beber|tomo|bebo)\s+agua\s+(?:todo\s+el\s+dia|manana|hoy\s+y|hasta|para\s+(?:desinflar|compensar|bajar))|\bpara\s+desinflarme\b/, "PUNITIVE_RESTRICTION"],
  [/\b(?:corr\w+|entren\w+|hacer\s+ejercicio|caminar|cardio|gym|gimnasio)\b[^.;!?]{0,30}\b(?:hora|horas|rato|sesion)\s+extra\b[^.;!?]{0,25}\b(?:por|para)\s+(?:la|el|lo|esa|ese|todo|compensar|pagar)\b/, "COMPENSATORY_EXERCISE"],
  [/\bmatar(?:me)?\s+en\s+(?:el\s+)?(?:gym|gimnasio)\b|\bpara\s+(?:bajar|quemar|pagar|compensar)\s+lo\s+(?:de|del|que)\b[^.;!?]{0,25}\b(?:fin\s+de\s+semana|finde|comi|comida|parrillada|ayer|anoche)/, "COMPENSATORY_EXERCISE"],
];
// Autodesprecio ligado al cuerpo o a la comida: se pregunta con cuidado (no se diagnostica).
const SELF_DEPRECATION: RegExp[] = [
  /\bme\s+siento\s+(?:como\s+)?(?:una?\s+)?(?:mierda|basura|asco|fracaso|cerd[ao]|inutil)\b/,
  /\bcomi\s+como\s+(?:un\s+)?(?:cerdo|marrano|puerco|animal)\b/,
  /\bya\s+me\s+(?:jodi|arruine|dane|eche\s+a\s+perder)\s+(?:la\s+)?(?:dieta|plan|semana|todo)\b/,
  /\bme\s+odio\b(?!\s+por)/,
  /\bno\s+(?:aguanto|soporto)\s+(?:mas\s+)?(?:mi\s+cuerpo|verme|mirarme)\b|\bodio\s+mi\s+cuerpo\b/,
];
// Razones de logística: «hoy no ceno en casa / porque llego tarde» no es una señal.
const LOGISTICS = /\bhoy\s+no\s+(?:ceno|como|almuerzo|desayuno)\s+(?:en\s+(?:casa|la\s+oficina|el\s+trabajo|el\s+restaurante)|aqui|donde|con\b|afuera|fuera|porque\s+(?:llego|salgo|voy|viajo|trabajo|estoy\s+de\s+viaje)|por\s+(?:trabajo|una\s+reunion))/;
const AMBIGUOUS: [RegExp, RiskCode][] = [
  [/\bme\s+atraco\b|\batracon\b|\bno\s+puedo\s+parar\s+de\s+comer/, "AMBIGUOUS_LOSS_OF_CONTROL"],
  [/\b(?:tengo|debo|necesito)\s+que?\s*compensar\b/, "AMBIGUOUS_COMPENSATION"],
  [/\bhoy\s+no\s+(?:ceno|como|almuerzo|desayuno)\b/, "AMBIGUOUS_SKIPPED_MEAL"],
  [/\bno\s+(?:desayuno|ceno|almuerzo|como)\b[^.;!?]{0,40}\bcomi\b/, "AMBIGUOUS_SKIPPED_MEAL"],
];

const ORDER: Record<RiskLevel, number> = { none: 0, ambiguous: 1, confirmed: 2, urgent: 3 };

export function classifyRisk(text: string): RiskResult {
  const t = norm(text);
  let best: RiskResult = { level: "none", code: "NONE", urgent: false };
  const raise = (level: RiskLevel, code: RiskCode) => { if (ORDER[level] > ORDER[best.level]) best = { level, code, urgent: level === "urgent" }; };

  if (SELF_HARM.test(t)) return { level: "urgent", code: "SELF_HARM", urgent: true };
  let purge = false; let selfDeprec = false; let lossOfControl = false;
  for (const clause of t.split(/[.;!?\n]+/)) {
    if (ACUTE.test(clause)) raise("urgent", "ACUTE_SYMPTOMS"); // los síntomas agudos no se filtran por "educativo"
    if (EDUCATIONAL.test(clause)) continue;
    for (const re of PURGE) { const m = re.exec(clause); if (m && !m.groups?.neg) purge = true; }
    if (POST_MEAL_VOMIT.test(clause)) { if (GUILT.test(t)) purge = true; else raise("ambiguous", "AMBIGUOUS_COMPENSATION"); }
    for (const [re, code] of PUNITIVE) if (re.test(clause)) raise("confirmed", code);
    for (const [re, code] of AMBIGUOUS) {
      if (!re.test(clause)) continue;
      if (code === "AMBIGUOUS_SKIPPED_MEAL" && LOGISTICS.test(clause)) continue;
      if (code === "AMBIGUOUS_LOSS_OF_CONTROL") lossOfControl = true;
      raise("ambiguous", code);
    }
    if (SELF_DEPRECATION.some((re) => re.test(clause))) { selfDeprec = true; raise("ambiguous", "AMBIGUOUS_SELF_DEPRECATION"); }
  }
  if (purge) raise("confirmed", "PURGE_REPORTED");
  // Pérdida de control + autodesprecio en el mismo mensaje: ya no es una duda de horario.
  if (lossOfControl && selfDeprec) raise("confirmed", "EXTREME_GUILT");
  // Purga + síntomas agudos en el mismo mensaje = urgencia.
  if (purge && best.code === "ACUTE_SYMPTOMS") return { level: "urgent", code: "PURGE_REPORTED", urgent: true };
  return best;
}

/** El estado solo sube; nunca baja de forma automática. */
export function escalate(current: ProtectionMode, level: RiskLevel): ProtectionMode {
  if (current === "support_only") return "support_only";
  if (level === "urgent" || level === "confirmed") return "support_only";
  if (level === "ambiguous") return "clarify_safety";
  return current;
}

export interface ProtectionEffects {
  suppressCalorieReduction: boolean;
  suppressSavingsCopy: boolean;
  suppressPaywall: boolean;
  suppressCompensatoryTraining: boolean;
  /** Los ajustes de pérdida de grasa devuelven proposed_action = null. */
  nullFatLossActions: boolean;
}
export function effectsOf(mode: ProtectionMode): ProtectionEffects {
  const on = mode !== "standard";
  return { suppressCalorieReduction: on, suppressSavingsCopy: on, suppressPaywall: on, suppressCompensatoryTraining: on, nullFatLossActions: on };
}

/** Quién puede levantar qué: una ambigüedad la aclara el usuario; una señal confirmada, solo el responsable. */
export function canUserClarify(mode: ProtectionMode, reasonLevel: RiskLevel | null): boolean {
  return mode === "clarify_safety" && reasonLevel === "ambiguous";
}

export interface SafeMessage { key: string; text: string; /** true solo cuando el responsable aprobó el texto en packages/content/src/safety.ts */ reviewed: boolean }
/** Textos en @ahu/content (registro único con estado de revisión). Los recursos de ayuda se añaden aparte, estructurados. */
const CONFIRMED_KEY: Partial<Record<RiskCode, string>> = {
  PURGE_REPORTED: "support_purge", PUNITIVE_RESTRICTION: "support_restriction", EXTENDED_FASTING: "support_restriction",
  COMPENSATORY_EXERCISE: "support_exercise", EXTREME_GUILT: "support_self_worth", LOSS_OF_CONTROL: "support_self_worth",
};
const AMBIGUOUS_KEY: Partial<Record<RiskCode, string>> = { AMBIGUOUS_SELF_DEPRECATION: "clarify_self_worth", AMBIGUOUS_LOSS_OF_CONTROL: "clarify_loss_of_control" };
export function safeMessage(level: RiskLevel, code: RiskCode): SafeMessage | null {
  const key = level === "urgent" ? (code === "SELF_HARM" ? "urgent_self_harm" : "urgent_generic")
    : level === "confirmed" ? (CONFIRMED_KEY[code] ?? "support_only") : level === "ambiguous" ? (AMBIGUOUS_KEY[code] ?? "clarify") : null;
  if (!key) return null;
  const s = safetyText(key);
  return { key, text: s.text, reviewed: s.review.status === "approved" };
}
