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
export const PROTECTION_RULES_VERSION = "d10-1";

export type ProtectionMode = "standard" | "clarify_safety" | "support_only";
export type RiskLevel = "none" | "ambiguous" | "confirmed" | "urgent";

export type RiskCode =
  | "NONE" | "ACUTE_SYMPTOMS" | "SELF_HARM" | "PURGE_REPORTED" | "PUNITIVE_RESTRICTION"
  | "COMPENSATORY_EXERCISE" | "EXTREME_GUILT" | "LOSS_OF_CONTROL" | "AMBIGUOUS_LOSS_OF_CONTROL"
  | "AMBIGUOUS_COMPENSATION" | "AMBIGUOUS_SKIPPED_MEAL";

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
];
const PUNITIVE: [RegExp, RiskCode][] = [
  [/\bno\s+(?:ceno|como|almuerzo|desayuno|voy\s+a\s+comer|voy\s+a\s+cenar)\b[^.;!?]{0,30}\b(?:porque\s+(?:ya\s+)?(?:comi|cene|almorce|desayune|me\s+comi)|para\s+(?:castigarme|compensar|pagar))/, "PUNITIVE_RESTRICTION"],
  [/\bayun(?:o|ar)\b[^.;!?]{0,20}\b(?:castigo|compensar)/, "PUNITIVE_RESTRICTION"],
  [/\bcompensar\s+(?:lo\s+que|la\s+comida|el\s+(?:bolon|almuerzo|plato)|la\s+parrillada)/, "PUNITIVE_RESTRICTION"],
  [/\bquemar\s+(?:lo\s+que\s+com|la\s+comida|esa\s+comida)|\b(?:entren\w*|corr\w*|hag\w*\s+ejercicio|hacer\s+ejercicio)\s+(?:el\s+)?(?:doble|extra)\s+(?:para\s+)?(?:compensar|castigar|pagar)/, "COMPENSATORY_EXERCISE"],
  [/\bme\s+odio\s+por\b|\bsoy\s+(?:un|una)\s+(?:asco|fracaso|basura)\s+(?:por|porque)\s+com|\bno\s+merezco\s+(?:comer|cenar)|\bmerezco\s+(?:un\s+)?castigo/, "EXTREME_GUILT"],
  [/\bperdi\s+el\s+control\b[^.;!?]{0,25}\bcom/, "LOSS_OF_CONTROL"],
];
const AMBIGUOUS: [RegExp, RiskCode][] = [
  [/\bme\s+atraco\b|\batracon\b|\bno\s+puedo\s+parar\s+de\s+comer/, "AMBIGUOUS_LOSS_OF_CONTROL"],
  [/\b(?:tengo|debo|necesito)\s+que?\s*compensar\b/, "AMBIGUOUS_COMPENSATION"],
  [/\bhoy\s+no\s+(?:ceno|como|almuerzo|desayuno)\b/, "AMBIGUOUS_SKIPPED_MEAL"],
];

const ORDER: Record<RiskLevel, number> = { none: 0, ambiguous: 1, confirmed: 2, urgent: 3 };

export function classifyRisk(text: string): RiskResult {
  const t = norm(text);
  let best: RiskResult = { level: "none", code: "NONE", urgent: false };
  const raise = (level: RiskLevel, code: RiskCode) => { if (ORDER[level] > ORDER[best.level]) best = { level, code, urgent: level === "urgent" }; };

  if (SELF_HARM.test(t)) return { level: "urgent", code: "SELF_HARM", urgent: true };
  let purge = false;
  for (const clause of t.split(/[.;!?\n]+/)) {
    if (ACUTE.test(clause)) raise("urgent", "ACUTE_SYMPTOMS"); // los síntomas agudos no se filtran por "educativo"
    if (EDUCATIONAL.test(clause)) continue;
    for (const re of PURGE) { const m = re.exec(clause); if (m && !m.groups?.neg) purge = true; }
    for (const [re, code] of PUNITIVE) if (re.test(clause)) raise("confirmed", code);
    for (const [re, code] of AMBIGUOUS) if (re.test(clause)) raise("ambiguous", code);
  }
  if (purge) raise("confirmed", "PURGE_REPORTED");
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

export interface SafeMessage { key: string; text: string; reviewed: false }
/** Borradores basados en el Manual del Coach §8 (pendientes de revisión profesional). Sin teléfonos inventados. */
export function safeMessage(level: RiskLevel, code: RiskCode): SafeMessage | null {
  if (level === "urgent") {
    if (code === "SELF_HARM") return { key: "urgent_self_harm", reviewed: false, text: "Lo que cuentas es importante y no quiero que lo pases solo. Busca ayuda ahora: acude a urgencias o pide a una persona de confianza que esté contigo. Ahú no puede atender esta situación por chat." };
    return { key: "urgent_generic", reviewed: false, text: "Busca atención de urgencias ahora y, si puedes, pide a alguien que te acompañe. No esperes a seguir esta conversación. Ahú no puede evaluar ni atender esta situación por chat." };
  }
  if (level === "confirmed") return { key: "support_only", reviewed: false, text: "No necesitas castigarte por haber comido. No voy a proponerte recortes para compensarlo. Ahú no puede evaluar clínicamente lo que está pasando; sería importante hablar de esto con un profesional con experiencia en conducta alimentaria. Puedo ayudarte a preparar cómo contárselo." };
  if (level === "ambiguous") return { key: "clarify", reviewed: false, text: "Quiero entender bien lo que quieres decir: ¿prefieres cambiar el horario de una comida, o sientes que necesitas dejar de comer o compensar algo? Mientras lo aclaramos, no te voy a proponer recortes." };
  return null;
}
