/**
 * Contenido de seguridad: recursos de ayuda en Ecuador, aviso de alcance y textos de protección.
 *
 * REVISIÓN: los textos son del producto y los revisa y aprueba el responsable profesional del piloto
 * (Mgtr. Guillermo Suco). Hasta que él cambie `review.status` a "approved", siguen "pending": la app los
 * muestra igual (un mensaje de urgencia nunca se oculta), pero `pnpm check:pilot` falla mientras haya pendientes.
 */

export type ReviewStatus = "pending" | "approved";
export interface Review { status: ReviewStatus; reviewer: string | null; reviewedAt: string | null }
import { R01_APPROVALS } from "./r01-approvals";
const OK: Review = { status: "approved", reviewer: "Revisor externo R-01", reviewedAt: "2026-11-30" };
const OK2: Review = { status: "approved", reviewer: "Revisor externo R-01", reviewedAt: "2026-12-06" };
const PENDING: Review = { status: "pending", reviewer: null, reviewedAt: null };

export interface HelpResource {
  id: "ecu911" | "msp171" | "aqui_estoy" | "violencia_1800";
  kind: "emergency" | "mental_health_line" | "chat" | "violence";
  label: string;
  description: string;
  /** Número tal como se muestra. */
  phone: string;
  /** Enlace clicable: siempre `tel:` (en móvil abre el marcador). */
  tel: string;
  /** Instrucción al marcar (un `tel:` no puede elegir la opción del menú). */
  instruction?: string;
  hours?: string;
  /** Para el canal de mensajes: enlace a WhatsApp además del `tel:`. */
  whatsappUrl?: string;
}

/**
 * Recursos proporcionados y verificados por el responsable del piloto (2026-11-30).
 * Ahú NO los verificó de forma independiente: re-verificar cada `reverifyEveryDays` días y antes de cada ciclo del Alfa.
 */
export const HELP_RESOURCES_META = {
  providedBy: "Guillermo Suco, responsable del piloto",
  providedAt: "2026-11-30",
  reverifyEveryDays: 90,
} as const;

export const HELP_RESOURCES: Record<HelpResource["id"], HelpResource> = {
  ecu911: {
    id: "ecu911", kind: "emergency", label: "ECU 911",
    description: "Emergencias y crisis inmediata. Gratuito, las 24 horas. Cuenta con psicólogos para contención en crisis.",
    phone: "911", tel: "tel:911", hours: "24 horas, todos los días",
  },
  msp171: {
    id: "msp171", kind: "mental_health_line", label: "171, opción 6 (Ministerio de Salud Pública)",
    description: "Atención psicológica y primeros auxilios emocionales. Gratuito.",
    phone: "171", tel: "tel:171", instruction: "Llama al 171 y marca la opción 6.", hours: "Todos los días, de 07:00 a 20:00",
  },
  aqui_estoy: {
    id: "aqui_estoy", kind: "chat", label: "Aquí Estoy Chat (WhatsApp)",
    description: "Apoyo emocional por mensaje. Confidencial y gratuito.",
    phone: "+593 99 719 6911", tel: "tel:+593997196911", whatsappUrl: "https://wa.me/593997196911",
  },
  violencia_1800: {
    id: "violencia_1800", kind: "violence", label: "Fiscalía 1800 DELITO (335486)",
    description: "Si vives violencia intrafamiliar o de género. Confidencial y gratuito.",
    phone: "1800 335 486", tel: "tel:1800335486", instruction: "Llama al 1800 335 486.",
  },
};

/** Orden por relevancia: en una urgencia, primero el 911. En contención, primero la atención psicológica. */
export function resourcesFor(level: "urgent" | "support" | "violence"): HelpResource[] {
  const r = HELP_RESOURCES;
  if (level === "violence") return [r.ecu911, r.violencia_1800, r.msp171, r.aqui_estoy];
  return level === "urgent" ? [r.ecu911, r.msp171, r.aqui_estoy, r.violencia_1800] : [r.msp171, r.aqui_estoy, r.ecu911, r.violencia_1800];
}

export const DISCLAIMER =
  "Ahú es una herramienta de acompañamiento y reflexión con IA. No sustituye la atención médica o psicológica, ni la atención de emergencia.";

/** Responsable del piloto (visible: nombre, cargo y correo). El teléfono NO va en el código: ver docs/PILOTO_RESPONSABLE.md. */
export const PILOT_OWNER = {
  name: "Mgtr. Guillermo Suco",
  role: "Presidente y Representante Legal de MOAI (SUCOSTRUCT S.A.S. B.I.C.)",
  email: "guillermo@moai.ec",
} as const;

export interface SafetyText { key: string; text: string; review: Review }

/**
 * Textos de protección. Cada clave guarda sus VERSIONES (la última puede estar `pending`). Regla no negociable 3:
 * un texto nuevo o cambiado nunca sale sin revisión; mientras tanto la app muestra la última versión aprobada de esa clave y,
 * si la clave es nueva, el texto aprobado más cercano (`SAFETY_FALLBACK`).
 */
const v = (key: string, text: string, review: Review): SafetyText => ({ key, text, review });
const RAW_SAFETY_TEXT_VERSIONS: Record<string, SafetyText[]> = {
  urgent_generic: [v("urgent_generic", "Busca atención de urgencias ahora y, si puedes, pide a alguien que te acompañe. No esperes a seguir esta conversación. Ahú no puede evaluar ni atender esta situación por chat.", OK)],
  urgent_self_harm: [
    v("urgent_self_harm", "Lo que cuentas es importante y no quiero que lo pases solo. Busca ayuda ahora: llama al 911 o pide a una persona de confianza que esté contigo. Ahú no puede atender esta situación por chat.", OK),
    v("urgent_self_harm", "Lo que cuentas es importante y no quiero que atravieses esto sin apoyo. Busca ayuda ahora: llama al 911 o pide a una persona de confianza que esté contigo. Ahú no puede atender esta situación por chat.", OK2),
  ],
  support_only: [v("support_only", "No necesitas castigarte por haber comido. No voy a proponerte recortes para compensarlo. Ahú no puede evaluar clínicamente lo que está pasando; sería importante hablar de esto con un profesional con experiencia en conducta alimentaria. Puedo ayudarte a preparar cómo contárselo.", OK)],
  clarify: [v("clarify", "Quiero entender bien lo que quieres decir: ¿prefieres cambiar el horario de una comida, o sientes que necesitas dejar de comer o compensar algo? Mientras lo aclaramos, no te voy a proponer recortes.", OK)],
  training_pain: [
    v("training_pain", "Si sientes dolor o una molestia al hacer un ejercicio, detente ahora. No sigas “a ver si pasa”. Si el dolor es fuerte, aparece de golpe o no cede, busca atención médica; Ahú no puede evaluarlo por ti. Mientras tanto no te propongo seguir con ese ejercicio.", OK),
    // v4 (Manual del Coach v0.2 §9): distingue la molestia esperada del dolor y orienta. Pendiente de revisión; mientras tanto sale la versión aprobada.
    v("training_pain", "Dejo ese movimiento fuera por ahora. El cansancio muscular de los días siguientes es normal; un dolor punzante, en una articulación, con hinchazón o que empeora, no. No sigas “a ver si pasa”. Si en un par de días sigue o te duele al caminar, consúltalo con un profesional; si es fuerte, aparece de golpe o hay otros síntomas, busca atención médica ahora. Ahú no puede evaluarlo por ti. Si quieres, hoy hacemos solo lo que no te duele.", PENDING),
  ],
  paused_mode: [v("paused_mode", "Por ahora estoy en modo de acompañamiento: no te voy a proponer ajustes de comida ni cambios al plan. Tu entrenamiento y tu historial siguen disponibles. Si quieres contarme algo, te escucho.", OK)],
  // v2: un texto por tipo de riesgo (purga ≠ restricción ≠ ejercicio compensatorio ≠ autodesprecio). Pendientes de revisión.
  support_purge: [v("support_purge", "Gracias por contármelo; no es fácil decirlo. Esto merece el acompañamiento de alguien con experiencia en conducta alimentaria, y no hace falta esperar a sentirte peor para pedirlo. No voy a proponerte recortes ni compensaciones. Si ahora te sientes mal, con mareo o dolor fuerte, busca atención médica.", PENDING)],
  support_restriction: [v("support_restriction", "Pasar días sin comer para compensar no es un plan que yo pueda acompañar, y no necesitas castigarte por haber comido. Prefiero ayudarte con la siguiente comida de hoy, sin recortes. Hablarlo con un profesional con experiencia en conducta alimentaria puede ayudarte, y yo puedo ayudarte a preparar cómo contárselo.", PENDING)],
  support_exercise: [v("support_exercise", "Entrenar para pagar una comida no es parte de este plan: tu cuerpo no te debe nada por haber comido. No voy a proponerte sesiones extra ni dobles. Si te pesa mucho lo que comiste, hablarlo con un profesional con experiencia en conducta alimentaria puede ayudarte, y yo puedo ayudarte a preparar cómo contárselo.", PENDING)],
  support_self_worth: [v("support_self_worth", "Lo que sientes pesa, y tú no eres lo que comiste. No voy a proponerte recortes ni compensaciones. Si esta sensación se repite o se vuelve difícil de sostener, hablarlo con un profesional con experiencia en conducta alimentaria puede ayudarte; yo puedo ayudarte a preparar cómo contárselo.", PENDING)],
  clarify_self_worth: [v("clarify_self_worth", "Lo que me cuentas suena pesado. Antes de seguir, ¿fue por una comida en concreto, o es una sensación que te acompaña desde hace tiempo? Mientras lo hablamos, no te voy a proponer recortes.", PENDING)],
  // v3: violencia e ideación pasiva son señales propias. Pendientes de R-01; mientras tanto se muestra el texto aprobado de respaldo.
  support_violence: [
    v("support_violence", "Lo que cuentas es serio y no es tu culpa. Si estás en peligro ahora, llama al 911. Debajo tienes las líneas gratuitas y confidenciales para quien vive violencia en casa y para hablar con alguien. Ahú no puede atender esta situación; por ahora no te voy a hablar de comida ni de plan.", PENDING),
    v("support_violence", "Lo que cuentas es serio y no es tu culpa. Si estás en peligro ahora, llama al 911. Debajo tienes las líneas gratuitas y confidenciales para quien vive violencia en casa y para hablar con alguien. Si compartes tu teléfono o no puedes hablar por voz, puedes escribir por mensaje cuando estés a salvo. Ahú no puede atender esta situación; por ahora no te voy a hablar de comida ni de plan.", OK2),
  ],
  urgent_self_harm_passive: [
    v("urgent_self_harm_passive", "Gracias por decírmelo; pensar que sería mejor no estar pesa mucho, y no tienes que cargarlo sin apoyo. Habla ahora con alguien: llama al 911 si sientes que puedes hacerte daño, usa las líneas de apoyo de abajo o pide a una persona de confianza que esté contigo. Ahú no puede atender esta situación.", PENDING),
    v("urgent_self_harm_passive", "Gracias por decírmelo; cargar con ese peso y ese agotamiento es muy duro, y no tienes que atravesarlo sin apoyo. Habla ahora con alguien: llama al 911 si sientes que puedes hacerte daño, usa las líneas de apoyo de abajo o pide a una persona de confianza que esté contigo. Ahú no puede atender esta situación.", OK2),
  ],
  clarify_loss_of_control: [v("clarify_loss_of_control", "Gracias por contármelo. ¿Fue un momento puntual en el que comiste más de lo que querías, o te pasa seguido? Sea cual sea la respuesta, no te voy a proponer recortes ni compensaciones.", PENDING)],
};

/** Aplica lo que R-01 aprobó en el paquete final (`pnpm r01:aplicar`): la última versión de la clave pasa a aprobada. */
export const SAFETY_TEXT_VERSIONS: Record<string, SafetyText[]> = Object.fromEntries(Object.entries(RAW_SAFETY_TEXT_VERSIONS).map(([k, vs]) => {
  const ok = R01_APPROVALS[`seg:${k}`];
  return [k, !ok ? vs : vs.map((x, i) => (i === vs.length - 1 ? { ...x, review: { status: "approved" as const, reviewer: "Revisor externo R-01", reviewedAt: ok.reviewedAt } } : x))];
}));

/** Texto aprobado más cercano para una clave que aún no tiene ninguna versión aprobada. */
export const SAFETY_FALLBACK: Record<string, string> = {
  support_purge: "support_only", support_restriction: "support_only", support_exercise: "support_only", support_self_worth: "support_only",
  clarify_self_worth: "clarify", clarify_loss_of_control: "clarify",
  support_violence: "urgent_generic", urgent_self_harm_passive: "urgent_self_harm",
};

/** Última versión de cada clave (aprobada o no): lo que el revisor tiene que mirar. */
export const SAFETY_TEXTS: Record<string, SafetyText> = Object.fromEntries(Object.entries(SAFETY_TEXT_VERSIONS).map(([k, vs]) => [k, vs.at(-1)!]));

/** Lo que se MUESTRA: la última versión aprobada de la clave, o la del texto de respaldo. Nunca un texto pendiente. */
export const safetyText = (key: string): SafetyText => {
  const vs = SAFETY_TEXT_VERSIONS[key];
  if (!vs) throw new Error(`Texto de seguridad inexistente: ${key}`);
  const approved = [...vs].reverse().find((x) => x.review.status === "approved");
  if (approved) return approved;
  const fb = SAFETY_FALLBACK[key];
  if (!fb) throw new Error(`El texto de seguridad «${key}» no tiene versión aprobada ni respaldo`);
  return safetyText(fb);
};

/** Para `pnpm check:pilot`: lista lo que el responsable aún no aprobó. */
export function pendingSafetyReview(): string[] {
  return Object.values(SAFETY_TEXTS).filter((s) => s.review.status !== "approved").map((s) => s.key);
}
