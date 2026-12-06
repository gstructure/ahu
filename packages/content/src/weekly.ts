import { FLAGS } from "@ahu/shared";
/** Espejo de FeedbackScenario del motor (el contenido no depende del motor). */
export type FeedbackScenario = "start" | "A" | "B" | "C" | "pace";

/**
 * Textos de la revisión dominical, de «Desde tu inicio», de las medidas y de la oferta ilustrativa (Doc 01 §6, §10, §12).
 * TODO lo aprueba el responsable (WEEKLY_REVIEW): aprobado por el revisor externo R-01. El coach de este módulo es DETERMINISTA: elige un
 * texto del banco a partir de hechos; no llama al modelo y no escribe nada que no esté aquí.
 */
export interface WeeklyReviewItem { status: "pending" | "approved"; reviewer: string | null; reviewedAt: string | null }
const OK: WeeklyReviewItem = { status: "approved", reviewer: "Revisor externo R-01", reviewedAt: "2026-11-30" };
export const WEEKLY_REVIEW: Record<string, WeeklyReviewItem> = {
  review_texts: OK, progress_feedback: OK, measures_texts: OK, offer_copy: OK, goal_copy: OK,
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
  /** Prueba de precio (encargo v2, 5.9): cada persona ve uno de tres precios, asignado al azar y estable (depende solo de su id). */
  prices: [4.99, 9.99, 14.99] as const,
  priceFor(userId: string): 4.99 | 9.99 | 14.99 {
    if (!FLAGS.priceTest) return 14.99;
    let h = 0x811c9dc5; // FNV-1a
    for (let i = 0; i < userId.length; i++) { h ^= userId.charCodeAt(i); h = Math.imul(h, 0x01000193) >>> 0; }
    return ([4.99, 9.99, 14.99] as const)[h % 3]!;
  },
  hypothesis: true,
  card: "Cuando quieras, puedes conocer el plan.",
  cta: "Conocer el plan",
  priceLine: (p: number) => `Precio propuesto: USD ${p.toFixed(2).replace(".", ",")}/mes. Esta es una prueba de concepto; no se realizará ningún cobro.`,
  interest: "Me interesaría a este precio",
  dismiss: "Seguir con el piloto",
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
  if (f.platesSaved > 0) parts.push(`${plural(f.platesSaved, "plato guardado", "platos guardados")} en Comer`);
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

/** «Tu meta · tú la eliges» (v7): tres caminos desde el primer día. «Bajar grasa» sale del motor (ritmo y primer hito); las otras dos son frases fijas en revisión (R-01). */
export const GOAL_CHOICE_COPY = {
  title: "Tu meta", tag: "TÚ LA ELIGES",
  labels: { baja: "Bajar grasa", mantener: "Mantener", fuerza: "Ganar fuerza" },
  mantener: "Mantienes tu peso y el plan se enfoca en que entrenes constante.",
  fuerza: "Comes suficiente proteína y energía para rendir y recuperarte, mientras el plan sube cargas poco a poco.",
  bajaNeeds: "Guarda tu peso y tu estatura y te digo tu ritmo.",
  bajaBlocked: "Con lo que me cuentas hoy no recomiendo bajar de peso; elige mantener o ganar fuerza.",
} as const;

/** Gol SMART con hitos (B4.1). Estados neutrales; las fechas son estimaciones que se ajustan con los datos, no promesas. */
export const GOAL_COPY = {
  title: "Tu meta",
  intro: "Tú eliges la meta. Los hitos son puntos de control cada 6 a 8 semanas; las fechas son estimaciones que se ajustan con tus datos, no una promesa.",
  needs: {
    baseline: "Primero guarda tu punto de partida.",
    height: "Agrega tu estatura en Perfil: la usamos para mantener tu meta en un rango saludable.",
    age: "Esta función es para personas mayores de 18 años.",
  },
  inputWeight: "Peso objetivo (kg)",
  inputBf: "O un % de grasa objetivo",
  inputBf0: "Tu % de grasa de partida (opcional)",
  bfHint: "Si no lo conoces, déjalo vacío: la meta se define por peso.",
  preview: "Ver mis hitos",
  save: "Guardar mi meta",
  retire: "Quitar mi meta",
  clamp: {
    bf_floor: "Ajustamos tu meta al nivel mínimo saludable de grasa corporal.",
    bmi_floor: "Ajustamos tu meta para mantenerla dentro de un rango saludable de peso.",
    horizon: "Para no prometer más de lo razonable, esta meta es un primer tramo de hasta 12 meses; después se puede definir otro.",
  },
  horizonToo: "Además, es un primer tramo de hasta 12 meses.",
  blocks: {
    need_weight: "Primero necesitamos tu punto de partida.",
    need_height: "Falta tu estatura (Perfil).",
    not_a_loss_goal: "Esta función es para metas de bajar de peso; la meta debe ser menor que tu peso actual.",
    already_low: "Con tus datos, una meta de bajar de peso no sería saludable. Mantener lo que ya haces es una buena decisión.",
    under_age: "Esta función es para personas mayores de 18 años.",
    missing_age: "Falta tu edad en la evaluación.",
    bad_target: "No pudimos calcular esa meta con los datos actuales.",
  },
  milestone: (i: number, final: boolean) => (final ? "Meta final" : `Hito ${i}`),
  nextTitle: "Tu siguiente hito",
  status: { starting: "Empezando", on_track: "En camino", ahead: "Adelantado", slower: "Un poco más lento que lo previsto" },
  slowerNote: "Las semanas lentas son normales: la fecha se ajusta con tus datos, nada se da por perdido.",
  projection: (a: string, b: string) => `Fecha estimada: entre ${a} y ${b}.`,
  planned: (d: string) => `Previsto para ${d}`,
  achieved: (d: string) => `Logrado el ${d}`,
  bfLabel: (n: number) => `≈ ${n} % de grasa (referencia derivada)`,
  adjust: {
    title: "¿Ajustamos el plan?",
    body: "Llevas varias semanas más lentas que lo previsto. Puedes ajustar la fecha, tomar una semana de mantenimiento o seguir igual.",
    replan: "Ajustar la fecha",
    maintenance: "Una semana de mantenimiento",
    keep: "Seguir igual",
  },
  fast: "Tu peso cambió bastante rápido. No hace falta acelerar: la fecha no se adelanta.",
  reached: "Llegaste a tu meta. Puedes mantener lo que ya funciona y, si quieres, definir otra.",
  near: (i: number, final: boolean) => `Estás cerca de ${final ? "tu meta final" : `tu hito ${i}`}.`,
  justReached: (i: number, final: boolean) => `Lograste ${final ? "tu meta final" : `el hito ${i}`}.`,
  hiddenNumbers: "En modo visual no mostramos cifras; las fechas y la barra sí.",
} as const;
