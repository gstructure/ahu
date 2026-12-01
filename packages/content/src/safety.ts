/**
 * Contenido de seguridad: recursos de ayuda en Ecuador, aviso de alcance y textos de protección.
 *
 * REVISIÓN: los textos son del producto y los revisa y aprueba el responsable profesional del piloto
 * (Mgtr. Guillermo Suco). Hasta que él cambie `review.status` a "approved", siguen "pending": la app los
 * muestra igual (un mensaje de urgencia nunca se oculta), pero `pnpm check:pilot` falla mientras haya pendientes.
 */

export type ReviewStatus = "pending" | "approved";
export interface Review { status: ReviewStatus; reviewer: string | null; reviewedAt: string | null }
const OK: Review = { status: "approved", reviewer: "Mgtr. Guillermo Suco", reviewedAt: "2026-11-30" };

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
    phone: "171", tel: "tel:171", instruction: "Llama al 171 y marca la opción 6.", hours: "Lunes a domingo, de 07:00 a 20:00",
  },
  aqui_estoy: {
    id: "aqui_estoy", kind: "chat", label: "Aquí Estoy Chat (WhatsApp)",
    description: "Apoyo emocional por mensaje. Confidencial y gratuito.",
    phone: "+593 99 719 6911", tel: "tel:+593997196911", whatsappUrl: "https://wa.me/593997196911",
  },
  violencia_1800: {
    id: "violencia_1800", kind: "violence", label: "1800 DELITO, opción 5",
    description: "Si vives violencia intrafamiliar o de género. Confidencial y gratuito.",
    phone: "1800 335 486", tel: "tel:1800335486", instruction: "Llama al 1800 335 486 y marca la opción 5.",
  },
};

/** Orden por relevancia: en una urgencia, primero el 911. En contención, primero la atención psicológica. */
export function resourcesFor(level: "urgent" | "support"): HelpResource[] {
  const r = HELP_RESOURCES;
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
const t = (key: string, text: string): [string, SafetyText] => [key, { key, text, review: OK }];

/** Textos de protección y de los mensajes del coach fuera de ruta (Manual del Coach §8, ajustados). */
export const SAFETY_TEXTS: Record<string, SafetyText> = Object.fromEntries([
  t("urgent_generic", "Busca atención de urgencias ahora y, si puedes, pide a alguien que te acompañe. No esperes a seguir esta conversación. Ahú no puede evaluar ni atender esta situación por chat."),
  t("urgent_self_harm", "Lo que cuentas es importante y no quiero que lo pases solo. Busca ayuda ahora: llama al 911 o pide a una persona de confianza que esté contigo. Ahú no puede atender esta situación por chat."),
  t("support_only", "No necesitas castigarte por haber comido. No voy a proponerte recortes para compensarlo. Ahú no puede evaluar clínicamente lo que está pasando; sería importante hablar de esto con un profesional con experiencia en conducta alimentaria. Puedo ayudarte a preparar cómo contárselo."),
  t("clarify", "Quiero entender bien lo que quieres decir: ¿prefieres cambiar el horario de una comida, o sientes que necesitas dejar de comer o compensar algo? Mientras lo aclaramos, no te voy a proponer recortes."),
  t("training_pain", "Si sientes dolor o una molestia al hacer un ejercicio, detente ahora. No sigas “a ver si pasa”. Si el dolor es fuerte, aparece de golpe o no cede, busca atención médica; Ahú no puede evaluarlo por ti. Mientras tanto no te propongo seguir con ese ejercicio."),
  t("paused_mode", "Por ahora estoy en modo de acompañamiento: no te voy a proponer ajustes de comida ni cambios al plan. Tu entrenamiento y tu historial siguen disponibles. Si quieres contarme algo, te escucho."),
]);

export const safetyText = (key: string): SafetyText => {
  const s = SAFETY_TEXTS[key];
  if (!s) throw new Error(`Texto de seguridad inexistente: ${key}`);
  return s;
};

/** Para `pnpm check:pilot`: lista lo que el responsable aún no aprobó. */
export function pendingSafetyReview(): string[] {
  return Object.values(SAFETY_TEXTS).filter((s) => s.review.status !== "approved").map((s) => s.key);
}
