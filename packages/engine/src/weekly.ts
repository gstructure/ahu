/**
 * Revisión semanal (Doc 01 §6, §10, §12). Puro y determinista: sin reloj, sin E/S.
 * Reglas: zona America/Guayaquil (UTC−5 fijo); lo desconocido NO es cero; guardar un plato ≠ comerlo;
 * sin promedio de ingesta ni balance semanal; el historial conserva el plan que estuvo vigente.
 */
export const WEEKLY_RULES_VERSION = "weekly-1";
export const TZ = "America/Guayaquil";
const OFFSET_MS = -5 * 3600_000; // Ecuador continental no usa horario de verano

/** Día local AAAA-MM-DD de un instante. */
export const localDay = (d: Date): string => new Date(d.getTime() + OFFSET_MS).toISOString().slice(0, 10);
const toUtc = (day: string): number => Date.parse(`${day}T00:00:00Z`);
export const addDays = (day: string, n: number): string => new Date(toUtc(day) + n * 86_400_000).toISOString().slice(0, 10);
/** 0 = lunes … 6 = domingo. */
export const weekdayIndex = (day: string): number => (new Date(toUtc(day)).getUTCDay() + 6) % 7;
export const weekStartOf = (day: string): string => addDays(day, -weekdayIndex(day));
export const daysBetween = (a: string, b: string): number => Math.round((toUtc(b) - toUtc(a)) / 86_400_000);

export type ReviewState = "not_yet" | "open" | "pending_overdue" | "done";
export interface ReviewWindow {
  state: ReviewState;
  /** Lunes de la semana revisable (null si todavía no hay ninguna). */
  weekStart: string | null;
  periodStart: string | null;
  periodEnd: string | null;
  /** Periodo inicial corto: la persona llegó a mitad de semana; no se interpreta como semana completa. */
  short: boolean;
  observedDays: number;
}

/**
 * La revisión se habilita el domingo y permanece pendiente hasta cerrarse. La semana revisable es la más reciente
 * cuyo domingo ya llegó (hoy, si es domingo; si no, el domingo anterior) y en la que la persona ya existía.
 * `anyDay` (solo demostración) trata el día de hoy como domingo para poder recorrer el flujo.
 */
export function reviewWindow(p: { today: string; signupDay: string; completedWeekStarts: readonly string[]; anyDay?: boolean }): ReviewWindow {
  const none: ReviewWindow = { state: "not_yet", weekStart: null, periodStart: null, periodEnd: null, short: false, observedDays: 0 };
  const sunday = p.anyDay === true ? p.today : addDays(weekStartOf(p.today), 6) === p.today ? p.today : addDays(weekStartOf(p.today), -1);
  // La primera revisión es el domingo SIGUIENTE al alta (o el mismo día de alta si cae antes del domingo de esa semana): nunca se pide revisar una semana que no ocurrió.
  if (daysBetween(p.signupDay, sunday) <= 0 && !(p.anyDay === true)) return none;
  const ws = weekStartOf(sunday);
  const periodStart = p.signupDay > ws ? p.signupDay : ws;
  const base = { weekStart: ws, periodStart, periodEnd: sunday, short: periodStart > ws || sunday < addDays(ws, 6), observedDays: daysBetween(periodStart, sunday) + 1 };
  if (p.completedWeekStarts.includes(ws)) return { ...base, state: "done" };
  return { ...base, state: sunday === p.today ? "open" : "pending_overdue" };
}

export type SessionStatus = "completed" | "partial" | "not_done" | "external";
export interface PlanSegment { from: string; to: string | null; daysPerWeek: 2 | 3 | 4 | null; minutes: 20 | 30 | 45 | 60 | null }
export interface WeekInput {
  periodStart: string; periodEnd: string;
  plans: readonly PlanSegment[];
  sessions: readonly { day: string; status: SessionStatus }[];
  plates: readonly { day: string; eaten: boolean }[];
}
export interface DaySummary { day: string; weekday: number; sessions: number; platesSaved: number; plateRecorded: boolean }
export interface WeekSummary {
  rulesVersion: string;
  periodStart: string; periodEnd: string; observedDays: number; short: boolean;
  days: DaySummary[];
  plans: PlanSegment[];
  sessions: { planned: number | null; plannedNote: "full_week" | "short_period" | "plan_changed" | "no_plan"; completed: number; partial: number; notDone: number; external: number; unknown: number | null };
  plates: { saved: number; eaten: number; savedNotConfirmed: number; daysWithRecord: number; observedDays: number; partial: true };
  /** Regresos del periodo: sesiones tras un hueco de 3 días o más. */
  returns: number;
}

/**
 * Resumen de los días OBSERVADOS. Nunca completa días anteriores al alta con ceros ni calcula un promedio de ingesta.
 * Las sesiones previstas solo se cuentan si el plan fue el mismo todo el periodo y el periodo es una semana completa.
 */
export function summarizeWeek(i: WeekInput): WeekSummary {
  const observedDays = daysBetween(i.periodStart, i.periodEnd) + 1;
  const fullWeek = observedDays === 7 && weekdayIndex(i.periodStart) === 0;
  const inPeriod = (d: string) => d >= i.periodStart && d <= i.periodEnd;
  const days: DaySummary[] = Array.from({ length: observedDays }, (_, k) => {
    const day = addDays(i.periodStart, k);
    const platesSaved = i.plates.filter((p) => p.day === day).length;
    return { day, weekday: weekdayIndex(day), sessions: i.sessions.filter((s) => s.day === day).length, platesSaved, plateRecorded: platesSaved > 0 };
  });
  const plans = i.plans.filter((p) => p.from <= i.periodEnd && (p.to === null || p.to >= i.periodStart))
    .map((p) => ({ ...p, from: p.from < i.periodStart ? i.periodStart : p.from, to: p.to === null || p.to > i.periodEnd ? i.periodEnd : p.to }));
  const ss = i.sessions.filter((s) => inPeriod(s.day));
  const count = (st: SessionStatus) => ss.filter((s) => s.status === st).length;
  let planned: number | null = null; let plannedNote: WeekSummary["sessions"]["plannedNote"] = "no_plan";
  const distinct = new Set(plans.map((p) => `${p.daysPerWeek}|${p.minutes}`));
  if (plans.length === 0 || plans.every((p) => p.daysPerWeek === null)) plannedNote = "no_plan";
  else if (distinct.size > 1) plannedNote = "plan_changed";
  else if (!fullWeek) plannedNote = "short_period";
  else { planned = plans[0]!.daysPerWeek; plannedNote = "full_week"; }
  const recorded = ss.length;
  const pl = i.plates.filter((p) => inPeriod(p.day));
  const eaten = pl.filter((p) => p.eaten).length;
  return {
    rulesVersion: WEEKLY_RULES_VERSION, periodStart: i.periodStart, periodEnd: i.periodEnd, observedDays, short: !fullWeek, days, plans,
    sessions: { planned, plannedNote, completed: count("completed"), partial: count("partial"), notDone: count("not_done"), external: count("external"), unknown: planned === null ? null : Math.max(0, planned - recorded) },
    plates: { saved: pl.length, eaten, savedNotConfirmed: pl.length - eaten, daysWithRecord: days.filter((d) => d.plateRecorded).length, observedDays, partial: true },
    returns: countReturns(ss.filter((x) => x.status !== "not_done").map((x) => x.day)),
  };
}

/**
 * «Tus regresos»: sesiones que llegan después de un hueco de 3 días vacíos o más. El primer día no es un regreso.
 * No hay rachas en ninguna pantalla: medimos regresos, no días seguidos.
 */
export function countReturns(days: readonly string[], minEmptyDays = 3): number {
  const d = [...new Set(days)].sort(); let n = 0;
  for (let i = 1; i < d.length; i++) if (daysBetween(d[i - 1]!, d[i]!) - 1 >= minEmptyDays) n++;
  return n;
}
/**
 * ¿Hoy es un regreso? Tras 3 o más días sin sesión: el día en que hace una sesión, o el día en que abre la app aún sin sesión.
 * `n` es el número de ese regreso (el que se muestra). Sin rachas.
 */
export function returnToday(today: string, sessionDays: readonly string[], minEmptyDays = 3): { returned: boolean; n: number } {
  const d = [...new Set(sessionDays)].sort(); const had = d.includes(today);
  const last = d.filter((x) => x < today).at(-1);
  const gap = last ? daysBetween(last, today) - 1 >= minEmptyDays : false;
  const base = countReturns(d);
  return { returned: gap, n: gap && !had ? base + 1 : base };
}
/** ¿El lunes llega después de un fin de semana con poco registro (ninguna sesión y a lo sumo un plato)? */
export function mondayAfterQuietWeekend(today: string, sessionDays: readonly string[], plateDays: readonly string[]): boolean {
  if (weekdayIndex(today) !== 0) return false;
  const sat = addDays(today, -2), sun = addDays(today, -1);
  const sessions = sessionDays.filter((x) => x === sat || x === sun).length;
  const plates = plateDays.filter((x) => x === sat || x === sun).length;
  return sessions === 0 && plates <= 1;
}

export type OfferOrigin = "A" | "B";
/**
 * Doc 01 §12: A = primer plato guardado Y primer micro-reencuadre visto; B = primera revisión completada.
 * Gana el primero que ocurra. Bajo D10 nunca hay oferta (y no se registra por qué).
 */
export function offerEligibility(p: { plateSavedAt: Date | null; microViewedAt: Date | null; reviewCompletedAt: Date | null; suppressPaywall: boolean }): { eligible: boolean; origin: OfferOrigin | null; at: Date | null } {
  if (p.suppressPaywall) return { eligible: false, origin: null, at: null };
  const a = p.plateSavedAt && p.microViewedAt ? new Date(Math.max(p.plateSavedAt.getTime(), p.microViewedAt.getTime())) : null;
  const b = p.reviewCompletedAt;
  if (a && b) return a.getTime() <= b.getTime() ? { eligible: true, origin: "A", at: a } : { eligible: true, origin: "B", at: b };
  if (a) return { eligible: true, origin: "A", at: a };
  if (b) return { eligible: true, origin: "B", at: b };
  return { eligible: false, origin: null, at: null };
}

export type Sex = "male" | "female" | "undisclosed";
export const MEASURE_RANGES = { weightKg: [25, 300], waistCm: [40, 200], neckCm: [20, 70], hipCm: [50, 200], heightCm: [120, 220] } as const;
export interface NavyInput {
  sex: Sex | null; heightCm: number | null; waistCm: number | null; neckCm: number | null; hipCm: number | null;
  /** Embarazo/posparto sí o sin responder: la fórmula no es válida. */
  pregnancyUnknownOrYes: boolean;
  /** Bajo D10 nunca se calcula. */
  protectedMode: boolean;
}
const inRange = (v: number | null, [lo, hi]: readonly [number, number]): v is number => v !== null && Number.isFinite(v) && v >= lo && v <= hi;
export type NavyField = "sex" | "height" | "waist" | "neck" | "hip";
/**
 * Qué dato falta (o no vale) para la estimación U.S. Navy, en el orden en que se piden. La cadera solo se pide a mujeres.
 * Lista vacía = la fórmula se puede calcular (si no hay otro motivo, como D10 o el embarazo, que se deciden aparte).
 */
export function navyMissing(i: Omit<NavyInput, "pregnancyUnknownOrYes" | "protectedMode">): NavyField[] {
  const out: NavyField[] = [];
  if (i.sex === null || i.sex === "undisclosed") out.push("sex");
  if (!inRange(i.heightCm, MEASURE_RANGES.heightCm)) out.push("height");
  if (!inRange(i.waistCm, MEASURE_RANGES.waistCm)) out.push("waist");
  if (!inRange(i.neckCm, MEASURE_RANGES.neckCm)) out.push("neck");
  if (i.sex === "female" && !inRange(i.hipCm, MEASURE_RANGES.hipCm)) out.push("hip");
  return out;
}
/**
 * Estimación U.S. Navy (métrica). Estimación con error típico de varios puntos porcentuales; NO es una medición ni una meta.
 * Devuelve null —nunca 0— cuando falta un dato o la fórmula no aplica.
 */
export function navyBodyFat(i: NavyInput): number | null {
  if (i.protectedMode || i.pregnancyUnknownOrYes || i.sex === null || i.sex === "undisclosed") return null;
  if (!inRange(i.heightCm, MEASURE_RANGES.heightCm) || !inRange(i.waistCm, MEASURE_RANGES.waistCm) || !inRange(i.neckCm, MEASURE_RANGES.neckCm)) return null;
  let pct: number;
  if (i.sex === "male") {
    if (i.waistCm <= i.neckCm) return null;
    pct = 495 / (1.0324 - 0.19077 * Math.log10(i.waistCm - i.neckCm) + 0.15456 * Math.log10(i.heightCm)) - 450;
  } else {
    if (!inRange(i.hipCm, MEASURE_RANGES.hipCm) || i.waistCm + i.hipCm <= i.neckCm) return null;
    pct = 495 / (1.29579 - 0.35004 * Math.log10(i.waistCm + i.hipCm - i.neckCm) + 0.221 * Math.log10(i.heightCm)) - 450;
  }
  if (!Number.isFinite(pct) || pct < 2 || pct > 60) return null;
  return Math.round(pct);
}
