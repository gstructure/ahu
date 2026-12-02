import type { PriorFailureReason } from "@ahu/shared";

/** Respuesta del coach a lo que la persona cuenta en «Tu historia». Prioridad: lo que más cambia lo que vamos a hacer. */
const REASON_LINE: Record<PriorFailureReason, string> = {
  injured: "Gracias por decírmelo. Antes de elegir ejercicios te voy a preguntar con calma por tu cuerpo, y nada de lo que hagamos va a ir contra eso.",
  too_strict: "Un plan tan estricto se rompe en la primera semana difícil. Aquí ninguna comida está vetada: hay un plan que se dobla sin romperse.",
  no_results: "Muchas veces el resultado no llega porque el plan no era para esa persona. Aquí lo armamos con lo que me cuentas y lo ajustamos cada domingo.",
  bored: "Si siempre es lo mismo, cualquiera se aburre. Tu plan cambia un accesorio cada semana para que no se sienta repetido.",
  no_time: "Eso le pasa a mucha gente, y no es falta de voluntad. Aquí el plan se ajusta a tu semana, no al revés.",
  other: "Gracias por contármelo. Con eso armo algo que sí encaje contigo.",
};
const PRIORITY: PriorFailureReason[] = ["injured", "too_strict", "no_results", "bored", "no_time", "other"];

export function historiaCard(attempts: "many" | "once" | "first_time" | undefined, reasons: readonly PriorFailureReason[] | undefined): string | null {
  if (attempts === "first_time") return "Primera vez: qué bueno que empieces. Vamos paso a paso, y cada semana lo ajustamos contigo.";
  const marked = PRIORITY.filter((r) => reasons?.includes(r));
  if (!marked.length) return attempts ? "Gracias por contármelo. Lo que no te funcionó antes también es información para armar tu plan." : null;
  return marked.slice(0, 2).map((r) => REASON_LINE[r]).join(" ");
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
  "Qué datos pedimos: nombre, sexo, edad, tu experiencia con el ejercicio, dónde y cuánto entrenas, quién cocina, cuatro preguntas de salud y, si quieres, peso y cintura.",
  "Para qué: el sexo y la edad sirven para hablarte con el género correcto y para decidir qué preguntas de salud aplican (por ejemplo, embarazo). No cambian los ejercicios ni las dosis. Las respuestas de salud solo sirven para elegir tu plan y cuidarte.",
  "Quién lo ve: solo tú y el equipo responsable del Alfa. Tus mensajes, síntomas y medidas no se usan en estadísticas generales ni se comparten con terceros.",
  "Tus derechos: puedes pedir una copia de tus datos o que los borremos escribiendo al responsable del piloto (guillermo@moai.ec).",
];

export const LUGAR: Record<string, string> = { gym: "gimnasio", home_dumbbells: "casa con pesas", home_none: "casa sin equipo" };

/** Etapa «Base»: cómo se cuenta el arranque según de dónde viene la persona. */
export const BASE_STAGE: Record<"A0" | "A1" | "I1", string> = {
  A0: "Empiezas en Base: aprender cada movimiento con calma, 1 serie por ejercicio. Cuando se sienta firme, subimos juntos.",
  A1: "Empiezas en Base con 2 series: ya tienes cierta costumbre y tu plan lo reconoce.",
  I1: "Empiezas en un nivel intermedio: 3 series por ejercicio y ejercicios más exigentes. Si algo pesa demasiado, lo bajamos.",
};
