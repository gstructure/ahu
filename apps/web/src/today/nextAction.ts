import { DEFAULT_DAYS, weekdayIndex } from "../training/days";

/**
 * «Qué hago ahora»: una sola tarea para Hoy. Función pura (la hora es la de Guayaquil), con esta prioridad:
 * 1) protección o plan retenido · 2) sesión abierta → Retomar · 3) día de entreno → Empezar
 * 4) día libre con guía de comida pendiente → Arma tu almuerzo · 5) día libre con la guía completa → Hoy descansas
 * 6) revisión pendiente con periodo real: reemplaza a «Hoy descansas» (un día libre es el momento de revisar).
 * Antes de aceptar el plan, el paso pendiente es el del plan (propuesta o respuestas).
 */
export interface TodayInput {
  now: Date;
  planStatus: "none" | "proposed" | "held" | "accepted";
  /** D10 u otra protección activa: manda sobre todo lo demás. */
  protectedMode: boolean;
  openSession: boolean;
  /** Días de entreno (0 = lunes). `null`: el reparto por defecto de los días por semana. */
  trainingDays: readonly number[] | null;
  daysPerWeek: number;
  /** Ya entrenó (completa, parcial o externa) hoy, o pidió descansar hoy. */
  doneToday: boolean;
  /** Pidió descansar hoy («Hoy no puedo así» → «Necesito descansar»): hoy no hay entreno pendiente. */
  restToday?: boolean;
  mealGuideDone: boolean;
  reviewDue: boolean;
}

export type Primary =
  | { kind: "protected" }
  | { kind: "plan_pending"; to: "/propuesta" | "/onboarding" }
  | { kind: "resume" }
  | { kind: "train" }
  | { kind: "trained" }
  | { kind: "meal_guide" }
  | { kind: "review" }
  | { kind: "rest" };

export function isTrainingDay(now: Date, trainingDays: readonly number[] | null, daysPerWeek: number): boolean {
  const days = trainingDays && trainingDays.length ? trainingDays : (DEFAULT_DAYS[daysPerWeek] ?? DEFAULT_DAYS[2]!);
  return days.includes(weekdayIndex(now));
}

export function nextAction(i: TodayInput): Primary {
  if (i.protectedMode || i.planStatus === "held") return { kind: "protected" };
  if (i.planStatus === "proposed") return { kind: "plan_pending", to: "/propuesta" };
  if (i.planStatus !== "accepted") return { kind: "plan_pending", to: "/onboarding" };
  if (i.openSession) return { kind: "resume" };
  if (isTrainingDay(i.now, i.trainingDays, i.daysPerWeek) && !i.restToday) return i.doneToday ? { kind: "trained" } : { kind: "train" };
  if (!i.mealGuideDone) return { kind: "meal_guide" };
  if (i.reviewDue) return { kind: "review" };
  return { kind: "rest" };
}
