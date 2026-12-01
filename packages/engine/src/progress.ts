/**
 * «Desde tu inicio» (línea base + check-ins semanales). Puro y determinista.
 * Principios: evidencia tangible sin culpa; lo ausente es desconocido, nunca cero; los deltas no son metas ni se colorean;
 * una bajada muy rápida no se celebra; el escenario del coach sale de HECHOS, no de un modelo.
 */
export const PROGRESS_RULES_VERSION = "progress-1";
/** Variación semanal por debajo de estos umbrales se trata como «estable» (ruido de balanza y de cinta). */
export const WEIGHT_TOLERANCE_KG = 0.3;
export const WAIST_TOLERANCE_CM = 0.5;
/** Una bajada de peso mayor que esto entre dos check-ins no se refuerza como logro. */
export const FAST_DROP_KG = 1.5;

export interface Measure { takenOn: string; weightKg: number | null; waistCm: number | null }
export interface Delta { weightKg: number | null; waistCm: number | null }
export interface Consistency {
  /** completas + parciales + fuera de la app; las «no hechas» no cuentan como cumplidas pero tampoco como fallo. */
  sessionsDone: number;
  sessionsPlanned: number | null;
  platesSaved: number;
}
export type FeedbackScenario = "start" | "A" | "B" | "C" | "pace";

const r1 = (n: number) => Math.round(n * 10) / 10;
const diff = (a: number | null, b: number | null): number | null => (a === null || b === null ? null : r1(a - b));
export const deltaBetween = (to: Measure, from: Measure): Delta => ({ weightKg: diff(to.weightKg, from.weightKg), waistCm: diff(to.waistCm, from.waistCm) });

export interface ProgressInput { baseline: Measure | null; checkins: readonly Measure[]; consistency: Consistency }
export interface ProgressView {
  baseline: Measure | null;
  latest: Measure | null;
  previous: Measure | null;
  sinceStart: Delta | null;
  sinceLast: Delta | null;
  /** Semana contada desde la línea base (1 = la semana de la línea base). */
  weekNumber: number | null;
  scenario: FeedbackScenario | null;
}

/** Elige el escenario del mensaje a partir de la variación frente al check-in anterior y la constancia. */
export function chooseScenario(sinceLast: Delta | null, c: Consistency): FeedbackScenario {
  if (!sinceLast) return "start";
  const { weightKg: dW, waistCm: dC } = sinceLast;
  if (dW !== null && dW <= -FAST_DROP_KG) return "pace";
  const weightDown = dW !== null && dW <= -WEIGHT_TOLERANCE_KG;
  const weightUp = dW !== null && dW >= WEIGHT_TOLERANCE_KG;
  const waistDown = dC !== null && dC <= -WAIST_TOLERANCE_CM;
  const sessionsMet = c.sessionsDone > 0 && (c.sessionsPlanned === null || c.sessionsDone >= c.sessionsPlanned);
  if (weightDown || (waistDown && dW === null)) return "A";
  if ((!weightUp && (waistDown || sessionsMet)) || (weightUp && waistDown)) return "B";
  return "C";
}

export function progressView(i: ProgressInput): ProgressView {
  const all = [...i.checkins].sort((a, b) => a.takenOn.localeCompare(b.takenOn));
  const latest = all.at(-1) ?? null;
  const previous = all.length >= 2 ? all[all.length - 2]! : (all.length === 1 ? i.baseline : null);
  const sinceStart = latest && i.baseline ? deltaBetween(latest, i.baseline) : null;
  const sinceLast = latest && previous ? deltaBetween(latest, previous) : null;
  const weekNumber = latest && i.baseline ? Math.floor((Date.parse(`${latest.takenOn}T00:00:00Z`) - Date.parse(`${i.baseline.takenOn}T00:00:00Z`)) / (7 * 86_400_000)) + 1 : null;
  const scenario = latest ? chooseScenario(sinceLast, i.consistency) : null;
  return { baseline: i.baseline, latest, previous, sinceStart, sinceLast, weekNumber, scenario };
}
