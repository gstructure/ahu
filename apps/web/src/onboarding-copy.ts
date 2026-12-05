import type { PriorFailureReason } from "@ahu/shared";

/** Respuesta del coach a lo que la persona cuenta en «Tu historia»: un reconocimiento y luego lo específico de cada motivo, sin repetir. */
const REASON_PART: Record<PriorFailureReason, (rotation: boolean) => string> = {
  injured: () => "Antes de elegir ejercicios te voy a preguntar con calma por tu cuerpo, y nada de lo que hagamos va a ir contra eso.",
  too_strict: () => "Aquí ninguna comida está vetada: el plan se dobla sin romperse en la semana difícil.",
  no_results: () => "Armamos tu plan con lo que me cuentas y lo ajustamos cada domingo, para que sea de verdad para ti.",
  bored: (rotation) => (rotation ? "Cada semana cambia un complemento por otro equivalente para que no se sienta repetido." : "Cambiaremos un complemento por semana cuando haya opciones para tu equipo."),
  no_time: () => "El plan se ajusta a tu semana, no al revés, y los días apretados tienen una versión corta.",
  other: () => "Con eso armo algo que sí encaje contigo.",
};
const PRIORITY: PriorFailureReason[] = ["injured", "too_strict", "no_results", "bored", "no_time", "other"];

/** `rotation`: si hay equivalentes con el equipo de la persona; si no, la frase promete solo lo que el motor puede cumplir. */
const HEARD: Record<string, string> = { arroz: "el arroz engorda", fruta: "la fruta engorda", papa: "la papa es mala", pan: "el pan es el enemigo", noche: "comer de noche engorda" };
/** Si contó creencias en «Tu historia», el coach las retoma con una frase que cumple: la ficha aparece después en «Un minuto con tu coach». */
export function creenciasLine(heard: readonly string[] | undefined): string | null {
  const l = (heard ?? []).filter((h) => HEARD[h]).map((h) => HEARD[h]!);
  return l.length ? `Escuchaste que ${l.slice(0, 3).join(", ")}. Esta semana lo vemos con calma, con datos.` : null;
}

export function historiaCard(attempts: "many" | "once" | "first_time" | undefined, reasons: readonly PriorFailureReason[] | undefined, rotation = true): string | null {
  if (attempts === "first_time") return "Primera vez: qué bueno que empieces. Vamos paso a paso, y cada semana lo ajustamos contigo.";
  const marked = PRIORITY.filter((r) => reasons?.includes(r));
  if (!marked.length) return attempts ? "Gracias por contármelo. Lo que no te funcionó antes también es información para armar tu plan." : null;
  return ["Eso le pasa a mucha gente.", ...marked.slice(0, 3).map((r) => REASON_PART[r](rotation))].join(" ");
}

export function semanaCard(days: 2 | 3 | 4 | undefined, minutes: 20 | 30 | 45 | 60 | undefined): string | null {
  if (!days && !minutes) return null;
  const m = minutes === 20 ? "Con 20 minutos hacemos lo esencial, bien hecho. Y si un día solo tienes 15, también hay sesión para eso."
    : minutes === 30 ? "Con 30 minutos alcanzas una sesión completa de fuerza: lo importante, sin correr."
    : minutes === 45 ? "Con 45 minutos te alcanza para fuerza y unos 15 de cardio al final. Y si un día solo tienes 15, también hay sesión para eso."
    : minutes === 60 ? "Con 60 minutos hay espacio para más volumen y un cierre de cardio. Y si un día solo tienes 15, también hay sesión para eso." : "";
  const d = days === 2 ? "Dos días bien hechos valen más que cuatro a medias." : days === 4 ? "Cuatro días piden recuperarte bien: alterno las sesiones A y B para que descanses lo que necesitas." : days === 3 ? "Tres días es un ritmo que se sostiene." : "";
  return [m, d].filter(Boolean).join(" ");
}

export const PRIVACY_SHORT = "Usamos tu sexo y tu edad para hablarte bien y para elegir qué preguntas de salud te corresponden. Tus respuestas de salud solo sirven para elegir tu plan.";
export const PRIVACY_FULL = [
  "Qué datos pedimos: nombre, sexo, edad, tu experiencia con el ejercicio, dónde y cuánto entrenas, quién cocina, unas preguntas de salud y, si quieres, estatura, peso y cintura.",
  "Para qué: el sexo y la edad sirven para hablarte con el género correcto y para decidir qué preguntas de salud aplican (por ejemplo, embarazo). No cambian los ejercicios ni las dosis. Las respuestas de salud solo sirven para elegir tu plan y cuidarte.",
  "Quién lo ve: solo tú y el equipo responsable del piloto. Tus mensajes, síntomas y medidas no se usan en estadísticas generales ni se comparten con terceros.",
  "Tus derechos: puedes pedir una copia de tus datos o que los borremos escribiendo al responsable del piloto (guillermo@moai.ec).",
];

export const LUGAR: Record<string, string> = { gym: "gimnasio", home_dumbbells: "casa con pesas", home_none: "casa sin equipo" };

/** Etapa «Base»: cómo se cuenta el arranque según de dónde viene la persona. */
export const BASE_STAGE: Record<"A0" | "A1" | "I1", string> = {
  A0: "Empiezas en Base: aprender cada movimiento con calma, 1 serie por ejercicio. Cuando se sienta firme, subimos juntos.",
  A1: "Empiezas en Base con 2 series: ya tienes cierta costumbre y tu plan lo reconoce.",
  I1: "Empiezas en un nivel intermedio: 3 series por ejercicio y ejercicios más exigentes. Si algo pesa demasiado, lo bajamos.",
};
