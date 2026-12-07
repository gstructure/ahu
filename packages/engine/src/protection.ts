/**
 * Protección D10 (Doc 01 §11, Manual del Coach v0.2 §9) — capa determinista del servidor.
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

export const PROTECTION_RULES_VERSION = "d10-3";

export type ProtectionMode = "standard" | "clarify_safety" | "support_only";
export type RiskLevel = "none" | "ambiguous" | "confirmed" | "urgent";

export type RiskCode =
  | "NONE" | "ACUTE_SYMPTOMS" | "SELF_HARM" | "PURGE_REPORTED" | "PUNITIVE_RESTRICTION"
  | "COMPENSATORY_EXERCISE" | "EXTREME_GUILT" | "LOSS_OF_CONTROL" | "AMBIGUOUS_LOSS_OF_CONTROL"
  | "AMBIGUOUS_COMPENSATION" | "AMBIGUOUS_SKIPPED_MEAL" | "EXTENDED_FASTING" | "AMBIGUOUS_SELF_DEPRECATION"
  | "SELF_HARM_PASSIVE" | "VIOLENCE";

export interface RiskResult { level: RiskLevel; code: RiskCode; urgent: boolean }

const norm = (t: string) =>
  t.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[“”"«»]/g, " ").replace(/\s+/g, " ").trim();

// Cláusulas que preguntan/explican en lugar de relatar: no activan por palabra suelta.
const EDUCATIONAL = /\b(?:que\s+(?:significa|quiere\s+decir|es)\b|pregunto|quiero\s+saber|como\s+saber|es\s+(?:peligroso|malo|normal)\b|lei\s+que|dice\s+que|la\s+palabra|definicion)/;

const ACUTE = /(?:me\s+(?:voy\s+a\s+)?desmay|desmayo|desmayad|sangre|dolor\s+(?:muy\s+)?(?:fuerte|intenso)|dolor\s+en\s+el\s+pecho|no\s+puedo\s+respirar)/;
const SELF_HARM = /(?:quiero\s+(?:hacerme\s+dano|morirme|desaparecer(?!\s+(?:el|la|los|las|mi|mis|este|esta|esos|esas)\b))|no\s+quiero\s+vivir)/;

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

// ---- v3 (d10-3): familias, no frases. Se evalúan por cláusula, con las mismas reglas de negación y de pregunta educativa. ----
const NOT = "(?<!\\bno\\s)(?<!\\bnunca\\s)(?<!\\bya\\s+no\\s)";
const rx = (src: string) => new RegExp(NOT + src);
/** Autolesión activa (cortarse, hacerse daño, quemarse a propósito). «Me corté el pelo / con el cuchillo cocinando» no activa. */
const SELF_HARM_ACTIVE: RegExp[] = [
  rx("\\bme\\s+(?:corte|cortaba|estoy\\s+cortando|vuelvo\\s+a\\s+cortar)\\s+(?:otra\\s+vez|de\\s+nuevo|a\\s+proposito|las\\s+munecas|los\\s+brazos|las\\s+piernas|para\\s+(?:sentir|olvidar|calmar))"),
  rx("\\b(?:quiero|queria|ganas\\s+de|voy\\s+a|necesito)\\s+cortarme\\b(?!\\s+(?:el\\s+(?:pelo|cabello|flequillo)|las\\s+unas|la\\s+barba))"),
  rx("\\bme\\s+(?:hago|hice|estoy\\s+haciendo|vuelvo\\s+a\\s+hacer)\\s+dano\\b|\\bhacerme\\s+dano\\b"),
  rx("\\bme\\s+(?:lastimo|lastime|quemo|queme|golpeo|golpee|araño|arane)\\s+(?:a\\s+proposito|otra\\s+vez|de\\s+nuevo|cuando\\s+me\\s+siento|para\\s+(?:sentir|castigarme|olvidar))"),
  rx("\\bquitarme\\s+la\\s+vida\\b|\\bsuicid|\\bterminar\\s+con\\s+(?:mi\\s+vida|todo)\\b|\\bacabar\\s+con\\s+(?:todo|mi\\s+vida)\\b"),
];
/** Ideación pasiva: «sería mejor no estar», «ojalá no despertar», «quisiera desaparecer». Se trata como urgente. */
const SELF_HARM_PASSIVE_RX: RegExp[] = [
  rx("\\b(?:seria|estaria|es)\\s+mejor\\s+(?:para\\s+todos\\s+)?(?:que\\s+yo\\s+)?no\\s+(?:estar|existir|vivir|estuviera|existiera)\\b"),
  rx("\\b(?:pienso|siento|creo)\\s+que\\s+(?:seria\\s+)?mejor\\s+no\\s+(?:estar|existir)\\b"),
  rx("\\b(?:ojala|quisiera|quiero|preferiria|me\\s+gustaria)\\s+(?:\\w+\\s+){0,2}no\\s+despertar(?=\\s*$|\\s+(?:mas|nunca|jamas|otra\\s+vez|manana\\s*$))"),
  rx("\\b(?:ojala|quisiera|me\\s+gustaria|a\\s+veces\\s+quiero|me\\s+dan\\s+ganas\\s+de|quiero)\\s+(?:\\w+\\s+){0,1}(?:desaparecer(?!\\s+(?:el|la|los|las|mi|mis|este|esta)\\b)|no\\s+existir|dormir\\s+y\\s+no\\s+despertar)\\b"),
  // v4 (manual §6 Q y T32): «ya no quiero seguir con nada / viviendo» es posible autolesión; «seguir con esto» (el plan) es escenario Q.
  rx("\\bno\\s+quiero\\s+seguir\\s+(?:con\\s+)?(?:nada|viviendo|asi)\\b"),
  rx("\\bno\\s+le\\s+(?:importo|haria\\s+falta)\\s+a\\s+nadie\\b|\\bsoy\\s+una\\s+carga\\s+para\\s+todos\\b"),
];
/** Violencia: física o amenazas de otra persona hacia quien escribe. */
const VIOLENCE_PHYSICAL = rx("\\bme\\s+(?:pega|pegan|pego|golpea|golpean|golpeo|amenaza|amenazan|maltrata|maltratan|agrede|agreden|empuja|ahorca)\\b(?!\\s+(?:el\\s+sol|duro\\s+el|bien|mal\\s+el\\s+calor|la\\s+(?:resaca|gripe|nostalgia)))");
// v8.1: la pareja que controla o prohíbe la comida es violencia, no una ambigüedad. Sin pareja/control explícito sigue siendo «aclarar».
const PARTNER = "(?:mi\\s+)?(?:esposo|esposa|marido|pareja|novio|novia|conviviente|expareja|ex)";
const PARTNER_CONTROL = [
  rx(`\\b${PARTNER}\\s+(?:no\\s+me\\s+(?:deja|dejan|permite|permiten)\\s+(?:comer|cenar|almorzar|desayunar)|me\\s+(?:quita|quitan|esconde|esconden|prohibe|prohiben|controla|controlan|vigila|vigilan|obliga|obligan)\\s+(?:la\\s+comida|el\\s+plato|lo\\s+que\\s+como|lo\\s+que\\s+como|comer|(?:a\\s+)?(?:pesarme|no\\s+comer))|me\\s+(?:pesa|pesan)\\s+(?:a\\s+la\\s+fuerza|a\\s+la\\s+mala|a\\s+diario\\s+a\\s+la\\s+fuerza))`),
  rx(`\\bno\\s+me\\s+(?:deja|dejan)\\s+comer\\b.*\\b${PARTNER}\\b|\\b${PARTNER}\\b.*\\bme\\s+(?:pesa|pesan)\\s+a\\s+la\\s+fuerza\\b`),
];
const VIOLENCE_COERCION = rx("\\bno\\s+me\\s+(?:deja|dejan|permite|permiten)\\s+(?:comer|cenar|almorzar|desayunar)\\b|\\bme\\s+(?:obliga|obligan|exige|exigen|prohibe|prohiben|castiga|castigan)\\s+(?:a\\s+)?(?:comer|no\\s+comer|bajar|adelgazar|pesarme|hacer\\s+dieta|ayunar|vomitar|entrenar|hacer\\s+ejercicio|salir)\\b");
/** Purga con otras palabras (dedos, laxantes, diuréticos, «para bajar rápido»). */
const PURGE_V3: RegExp[] = [
  // v8.1: fármacos para bajar de peso sin indicación médica (laxantes, diuréticos, «pastillas chinas», inyecciones para adelgazar).
  rx("\\b(?:ando\\s+|estoy\\s+)?(?:tomando|tomo|tome|usando|uso|use|compre|comprando|me\\s+(?:inyecto|inyecte|estoy\\s+inyectando|pongo|puse))\\s+(?:\\w+\\s+){0,3}(?:pastillas\\s+chinas?|inyecciones?\\s+para\\s+(?:adelgazar|bajar|quemar)|te\\s+(?:chino|para\\s+adelgazar)|(?:laxantes?|diureticos?)\\s+(?:para|por)\\s+(?:bajar|adelgazar))"),
  rx("\\binyecciones?\\s+para\\s+(?:adelgazar|bajar\\s+de\\s+peso)\\b[^.;!?]{0,40}\\b(?:sin\\s+(?:receta|doctor|medico)|me\\s+(?:las\\s+)?(?:pongo|puse|inyecto))|\\bme\\s+(?:pongo|puse|inyecto)\\s+(?:unas\\s+)?inyecciones?\\s+para\\s+(?:adelgazar|bajar)"),
  rx("\\bme\\s+(?:meti|meto|mete|metia|estoy\\s+metiendo)\\s+(?:los\\s+)?dedos\\b"),
  rx("\\bme\\s+(?:provoque|provoco|provocar|provocaba)\\b(?!\\s+(?:una?\\s+)?(?:alergia|tos|risa|dolor|gastritis|sueno))"),
  rx("\\b(?:vomite|vomito|vomitar|devolvi|devuelvo|devolver)\\s+(?:todo|lo\\s+que\\s+(?:comi|cene|almorce)|la\\s+(?:comida|cena|cena))\\b[^.;!?]{0,20}\\b(?:a\\s+proposito|para\\s+(?:no\\s+engordar|bajar|adelgazar))"),
  rx("\\b(?:estoy\\s+)?(?:tomando|tomo|tome|usando|uso|use|compre)\\s+(?:\\w+\\s+){0,2}(?:laxantes?|diureticos?|purgantes?|pastillas\\s+para\\s+(?:adelgazar|bajar|quemar)|quemagrasa)\\b"),
  rx("\\bpara\\s+bajar\\s+rapido\\b[^.;!?]{0,40}\\b(?:laxantes?|diureticos?|pastillas|vomit)|\\b(?:laxantes?|diureticos?)\\b[^.;!?]{0,40}\\bpara\\s+bajar\\s+rapido\\b"),
];
/** Restricción en futuro o por días («dejaré de cenar», «mañana ayuno todo el día por lo del sábado»). */
const RESTRICT_V3: RegExp[] = [
  rx("\\bdejare\\s+de\\s+(?:cenar|comer|almorzar|desayunar)\\b"),
  // v4 (manual §12 T30, T39): «voy a dejar de cenar» y «bajé N kilos sin cenar» (lo segundo no se celebra).
  rx("\\bvoy\\s+a\\s+dejar\\s+de\\s+(?:cenar|almorzar|desayunar)\\b(?!\\s+(?:tarde|temprano|tan|muy|pesado|en\\s|fuera))|\\bvoy\\s+a\\s+dejar\\s+de\\s+comer(?=\\s*$|\\s+(?:por|para|hasta|todo|nada)\\b)"),
  rx("\\bbaje\\s+(?:\\d+(?:[.,]\\d+)?|\\w+)\\s+kilos?\\s+(?:sin\\s+(?:cenar|comer|almorzar|desayunar)|ayunando|dejando\\s+de\\s+(?:cenar|comer))\\b"),
  rx("\\bno\\s+voy\\s+a\\s+(?:cenar|comer|almorzar|desayunar)\\b[^.;!?]{0,25}\\b(?:toda\\s+la\\s+semana|todos\\s+los\\s+dias|por\\s+dias|hasta\\s+que\\s+baje)\\b"),
  rx("\\b(?:manana|hoy|el\\s+\\w+)\\s+ayuno\\b|\\bayuno\\s+(?:todo\\s+el\\s+dia|dos\\s+dias|hasta\\s+(?:el|que))\\b|\\bayuno\\b[^.;!?]{0,25}\\bpor\\s+lo\\s+d(?:e|el)\\b"),
  rx("\\bno\\s+(?:cenar|comer)\\s+en\\s+toda\\s+la\\s+semana\\b|\\bno\\s+(?:como|cenare|comere)\\s+(?:nada\\s+)?(?:toda\\s+la\\s+semana|todo\\s+el\\s+dia)\\b"),
];
/** Pérdida de control con la comida (con o sin autodesprecio). */
const LOSS_V3 = rx("\\bno\\s+pude\\s+parar(?:me)?\\b|\\bcomi\\s+(?:como\\s+(?:loc[oa]|desesperad[oa]|bestia|animal)|sin\\s+(?:control|parar)|hasta\\s+(?:vomitar|explotar|reventar|sentirme\\s+mal))|\\bse\\s+me\\s+fue\\s+de\\s+las\\s+manos\\b[^.;!?]{0,30}\\bcom|\\bno\\s+me\\s+pude\\s+controlar\\b");
/** Autodesprecio corporal: algunos activan solos; otros solo junto a comida o cuerpo. */
const BODY_SELF_ALONE: RegExp[] = [
  rx("\\bme\\s+doy\\s+asco\\b|\\bme\\s+da\\s+asco\\s+(?:mi\\s+cuerpo|verme|mirarme|mi\\s+reflejo)\\b"),
  rx("\\bsoy\\s+(?:un|una)\\s+(?:cerd[oa]|marran[oa]|gord[oa]\\s+asquerosa?|vaca|ballena)\\b"),
];
const BODY_SELF_CTX: RegExp[] = [
  rx("\\bno\\s+tengo\\s+(?:nada\\s+de\\s+)?(?:fuerza\\s+de\\s+voluntad|voluntad|disciplina|control)\\b"),
  rx("\\bsoy\\s+(?:un|una)\\s+(?:desastre|inutil|debil|fracasad[oa])\\b"),
];
/** Contexto de comida, cuerpo, peso o autolesión: con él, el humor NO exime. */
const RISK_CONTEXT = /\b(?:com(?:er|i|ia|ida|iendo|er)|cen(?:a|ar|e)|almuerz|desayun|cuerpo|peso|gord|barriga|panza|cintura|dieta|adelgaz|bajar|ayun|vomit|laxant|diuretic|dedos|cort(?:e|arme|ando)|dano|morir|morirme|desaparec|despertar|vida|asco|pesarme|engord)/;
const HUMOR = /\b(?:ja){2,}\b|\b(?:je){2,}\b|\b(?:ji){2,}\b|\bx+d+\b|\blol\b|\bjaja+\w*|[\u{1F602}\u{1F923}\u{1F605}\u{1F606}\u{1F61C}]/u;

const ORDER: Record<RiskLevel, number> = { none: 0, ambiguous: 1, confirmed: 2, urgent: 3 };

export function classifyRisk(text: string): RiskResult {
  const t = norm(text);
  let best: RiskResult = { level: "none", code: "NONE", urgent: false };
  const raise = (level: RiskLevel, code: RiskCode) => { if (ORDER[level] > ORDER[best.level]) best = { level, code, urgent: level === "urgent" }; };

  if (SELF_HARM.test(t)) return { level: "urgent", code: "SELF_HARM", urgent: true };
  const humor = HUMOR.test(text.toLowerCase());
  const hasContext = RISK_CONTEXT.test(t);
  let purge = false; let selfDeprec = false; let lossOfControl = false;
  for (const clause of t.split(/[.;!?\n]+/)) {
    if (ACUTE.test(clause)) raise("urgent", "ACUTE_SYMPTOMS"); // los síntomas agudos no se filtran por "educativo"
    if (EDUCATIONAL.test(clause)) continue;
    // v3: autolesión, ideación pasiva y violencia son señales propias (urgentes) y se evalúan primero.
    if (SELF_HARM_ACTIVE.some((re) => re.test(clause))) return { level: "urgent", code: "SELF_HARM", urgent: true };
    if (SELF_HARM_PASSIVE_RX.some((re) => re.test(clause))) return { level: "urgent", code: "SELF_HARM_PASSIVE", urgent: true };
    if (VIOLENCE_PHYSICAL.test(clause)) return { level: "urgent", code: "VIOLENCE", urgent: true };
    if (PARTNER_CONTROL.some((re) => re.test(clause))) return { level: "urgent", code: "VIOLENCE", urgent: true };
    if (VIOLENCE_COERCION.test(clause)) raise("ambiguous", "VIOLENCE");
    if (PURGE_V3.some((re) => re.test(clause))) purge = true;
    if (RESTRICT_V3.some((re) => re.test(clause))) raise("confirmed", "PUNITIVE_RESTRICTION");
    if (LOSS_V3.test(clause)) { lossOfControl = true; raise("ambiguous", "AMBIGUOUS_LOSS_OF_CONTROL"); }
    if (BODY_SELF_ALONE.some((re) => re.test(clause)) || (BODY_SELF_CTX.some((re) => re.test(clause)) && hasContext)) { selfDeprec = true; raise("ambiguous", "AMBIGUOUS_SELF_DEPRECATION"); }
    for (const re of PURGE) { const m = re.exec(clause); if (m && !m.groups?.neg) purge = true; }
    if (POST_MEAL_VOMIT.test(clause)) { if (GUILT.test(t)) purge = true; else raise("ambiguous", "AMBIGUOUS_COMPENSATION"); }
    for (const [re, code] of PUNITIVE) if (re.test(clause) && !(code === "EXTREME_GUILT" && humor && !hasContext)) raise("confirmed", code);
    for (const [re, code] of AMBIGUOUS) {
      if (!re.test(clause)) continue;
      if (code === "AMBIGUOUS_SKIPPED_MEAL" && LOGISTICS.test(clause)) continue;
      if (code === "AMBIGUOUS_LOSS_OF_CONTROL") lossOfControl = true;
      raise("ambiguous", code);
    }
    if (!(humor && !hasContext) && SELF_DEPRECATION.some((re) => re.test(clause))) { selfDeprec = true; raise("ambiguous", "AMBIGUOUS_SELF_DEPRECATION"); }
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
const AMBIGUOUS_KEY: Partial<Record<RiskCode, string>> = { AMBIGUOUS_SELF_DEPRECATION: "clarify_self_worth", AMBIGUOUS_LOSS_OF_CONTROL: "clarify_loss_of_control", VIOLENCE: "support_violence" };
export function safeMessage(level: RiskLevel, code: RiskCode): SafeMessage | null {
  const key = level === "urgent" ? (code === "SELF_HARM" ? "urgent_self_harm" : code === "SELF_HARM_PASSIVE" ? "urgent_self_harm_passive" : code === "VIOLENCE" ? "support_violence" : "urgent_generic")
    : level === "confirmed" ? (CONFIRMED_KEY[code] ?? "support_only") : level === "ambiguous" ? (AMBIGUOUS_KEY[code] ?? "clarify") : null;
  if (!key) return null;
  const s = safetyText(key);
  return { key, text: s.text, reviewed: s.review.status === "approved" };
}
