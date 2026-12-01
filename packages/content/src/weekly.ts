/** Espejo de FeedbackScenario del motor (el contenido no depende del motor). */
export type FeedbackScenario = "start" | "A" | "B" | "C" | "pace";

/**
 * Textos de la revisión dominical, de «Desde tu inicio», de las medidas y de la oferta ilustrativa (Doc 01 §6, §10, §12).
 * TODO está pendiente de aprobación del responsable (WEEKLY_REVIEW). El coach de este módulo es DETERMINISTA: elige un
 * texto del banco a partir de hechos; no llama al modelo y no escribe nada que no esté aquí.
 */
export interface WeeklyReviewItem { status: "pending" | "approved"; reviewer: string | null; reviewedAt: string | null }
const PENDING: WeeklyReviewItem = { status: "pending", reviewer: null, reviewedAt: null };
export const WEEKLY_REVIEW: Record<string, WeeklyReviewItem> = {
  review_texts: PENDING, progress_feedback: PENDING, measures_texts: PENDING, offer_copy: PENDING,
};
export const pendingWeeklyReview = (): string[] => Object.entries(WEEKLY_REVIEW).filter(([, r]) => r.status !== "approved").map(([k]) => k);

export const REVIEW_COPY = {
  title: "Tu semana",
  opening: "Veamos la semana completa, incluido el fin de semana. Una comida por sí sola no nos cuenta todo lo que pasó.",
  shortPeriod: "Este es tu periodo inicial: solo vemos los días que llevas. No lo leemos como una semana completa.",
  unknownDay: "Sin dato",
  unknownNote: "Un día sin dato es un día que no conocemos, no un día «malo».",
  plateNote: "Guardar un plato no es lo mismo que haberlo comido: solo cuentas lo que tú confirmas.",
  weekendQuestion: "¿El fin de semana cambió dónde o con quién comiste?",
  weekendOptions: [{ id: "same", label: "Más o menos igual" }, { id: "changed", label: "Cambió" }, { id: "skip", label: "Prefiero omitir" }],
  closeQuestion: "¿Qué te serviría mantener o ajustar para la próxima semana?",
  nextOptions: [
    { id: "keep_all", label: "Mantener todo igual" },
    { id: "change_plan", label: "Ajustar días o minutos" },
    { id: "skip", label: "Prefiero omitir" },
  ],
  planChangeNote: "Si ajustas, el cambio vale desde ahora; esta semana queda registrada con el plan que tenías.",
  closing: "Listo. Seguimos con calma: la próxima semana empieza desde donde estás, sin compensar nada.",
} as const;

export const MEASURES_COPY = {
  baselineTitle: "Tu punto de partida neutro",
  baselineBody: "Es solo una referencia para ver tu camino con hechos: no es una meta ni un juicio. Guárdalo cuando quieras; la cintura es opcional y puedes omitirlo todo.",
  checkinTitle: "Medidas de esta semana",
  checkinBody: "Opcional. Si hoy no quieres medirte, tu revisión sigue completa.",
  sinceStart: "Desde tu inicio",
  hidden: "Tus medidas están guardadas. En modo visual no mostramos cifras.",
  noEstimate: "Para la estimación necesitamos sexo, estatura, cuello y cintura (y cadera en mujeres).",
  navyTitle: "Estimación aproximada de grasa corporal",
  navyNote: "Fórmula de la Marina de EE. UU. con cinta métrica. Es una estimación que puede variar varios puntos porcentuales; no es un diagnóstico ni una meta, y no la usamos para cambiar tu plan.",
} as const;

export const OFFER = {
  /** Hipótesis comercial editable, NO un precio validado. */
  priceUsd: 14.99,
  hypothesis: true,
  card: "Cuando quieras, puedes conocer el plan.",
  cta: "Conocer el plan",
  priceLine: (p: number) => `Precio propuesto: USD ${p.toFixed(2).replace(".", ",")}/mes. Esta es una prueba de concepto; no se realizará ningún cobro.`,
  interest: "Me interesaría a este precio",
  dismiss: "Seguir con el Alfa",
  reasonQuestion: "Si quieres, cuéntanos por qué (opcional).",
  reasons: [{ id: "price", label: "El precio" }, { id: "not_now", label: "No es el momento" }, { id: "unclear", label: "No me queda claro qué incluye" }, { id: "other", label: "Otro motivo" }],
  thanks: "Gracias. Seguimos con el Alfa; no se hizo ningún cobro.",
} as const;

export interface FeedbackFacts {
  /** Falso en modo visual: el texto no lleva cifras de peso o cintura. */
  numbers: boolean;
  weightDeltaKg: number | null; waistDeltaCm: number | null;
  sessionsDone: number; sessionsPlanned: number | null; platesSaved: number;
}
const fmt = (n: number) => String(Math.abs(n)).replace(".", ",");
const kg = (n: number) => `${n < 0 ? "-" : n > 0 ? "+" : ""}${fmt(n)} kg`;
const cm = (n: number) => `${n < 0 ? "-" : n > 0 ? "+" : ""}${fmt(n)} cm`;
const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;

/** Constancia en hechos. Los ceros se omiten: no se muestra «0» como si fuera un fallo. */
export function consistencyLine(f: FeedbackFacts): string {
  const parts: string[] = [];
  if (f.sessionsDone > 0) parts.push(`${plural(f.sessionsDone, "sesión", "sesiones")} de entrenamiento${f.sessionsPlanned ? ` de ${f.sessionsPlanned} previstas` : ""}`);
  if (f.platesSaved > 0) parts.push(`${plural(f.platesSaved, "plato guardado", "platos guardados")} en el Constructor`);
  return parts.length ? `Esta semana tuviste ${parts.join(" y ")}.` : "";
}

/** Mensaje de la revisión según el escenario. Hechos, tono neutral; nunca promete ni culpa. */
export function progressFeedback(s: FeedbackScenario, f: FeedbackFacts): string {
  const cons = consistencyLine(f);
  const body = [f.weightDeltaKg !== null && f.weightDeltaKg !== 0 ? `peso ${kg(f.weightDeltaKg)}` : null, f.waistDeltaCm !== null && f.waistDeltaCm !== 0 ? `cintura ${cm(f.waistDeltaCm)}` : null].filter(Boolean).join(" y ");
  const withNums = f.numbers && body ? ` (${body} frente a tu medida anterior)` : "";
  switch (s) {
    case "start":
      return "Este es tu punto de partida: una referencia, no un juicio. Desde aquí vamos viendo tu camino con hechos, semana a semana.";
    case "A":
      return ["Lo que hiciste esta semana se nota en tus medidas" + withNums + ".", cons, "Si te sirve, repite lo que ya viene funcionando el próximo bloque de 7 días."].filter(Boolean).join(" ");
    case "B":
      return ["El peso cuenta solo una parte de la historia: puede mantenerse por retención de líquidos o porque el cuerpo está cambiando de composición, aunque la cintura y la constancia sí muestren avance" + withNums + ".", cons, "Mantener el ritmo de esta semana es suficiente."].filter(Boolean).join(" ");
    case "C":
      return ["Los números suben y bajan de una semana a otra por líquidos, sueño, sal o ciclo; una semana sola dice poco" + withNums + ".", cons, "Lo que sí está en tus manos: repetir el próximo bloque de 7 días tal como lo vienes haciendo, sin medidas extremas ni compensaciones."].filter(Boolean).join(" ");
    case "pace":
      return "Tus medidas cambiaron bastante entre estos dos registros. Un ritmo tranquilo se sostiene mejor: no hace falta acelerar ni comer menos. Si algo de esto te preocupa, puedes hablarlo con el coach o con un profesional de salud.";
  }
}
