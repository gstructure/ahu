/**
 * Gol SMART con hitos (B4.1). Puro y determinista: sin reloj, sin E/S.
 * La métrica primaria es el PESO SUAVIZADO (la cintura apoya; el % de grasa es solo una etiqueta derivada: la estimación Navy
 * tiene un error de varios puntos y no puede confirmar hitos). Las fechas se recalculan tipo GPS: una semana lenta mueve el rango
 * proyectado, nunca marca fracaso. Los pisos de seguridad recortan metas inseguras en lugar de aceptarlas.
 */
import { addDays, daysBetween, type Sex } from "./weekly";

export const GOAL_RULES_VERSION = "goal-1";
export const GOAL = {
  /**
   * Ritmo semanal de pérdida (fracción del peso). Rango previsto 0,5–0,7 %; punto medio por defecto.
   * Es un CRITERIO CONSERVADOR DE AHÚ, no el único límite fisiológico válido: la literatura acepta 0,5–1,0 % por semana
   * (Helms, Aragon y Fitschen, 2014, J Int Soc Sports Nutr, DOI 10.1186/1550-2783-11-20; auditoría de R-01, 2026-12-06).
   */
  rateMid: 0.006, rateLean: 0.005, rateMax: 0.007, rateMin: 0.0025,
  /** Factor de adherencia (la fecha no es la del mejor caso) y semana de mantenimiento cada N. */
  adherence: 0.85, maintenanceEvery: 8,
  /** A partir de este % de grasa (estimado) se baja a 0,5 %: protege la masa magra. */
  leanBfMale: 15, leanBfFemale: 25, leanBmiProxy: 25,
  /** Pisos de seguridad. */
  bfFloorMale: 12, bfFloorFemale: 20, bmiFloor: 20, bmiHard: 18.5, minAge: 18,
  /** Un plan no promete más de 12 meses: si hace falta más, se ofrece un tramo. */
  maxWeeks: 52, sanityCapWeeks: 156,
  emaAlpha: 0.3, reactAfter: 3, reactFull: 6,
  tolKgMin: 0.5, tolPct: 0.006, fastPct: 0.01, slowStreak: 3, adjustCooldownDays: 21,
} as const;

export type GoalBlock = "need_height" | "need_weight" | "not_a_loss_goal" | "already_low" | "under_age" | "missing_age" | "bad_target";
export type ClampReason = "bf_floor" | "bmi_floor" | "horizon";
export interface GoalProfile { sex: Sex | null; heightCm: number | null; ageYears: number | null; bodyFatPct0: number | null }
export interface GoalRequest { startKg: number; targetKg?: number; targetBodyFatPct?: number }

const bmi = (kg: number, cm: number) => kg / ((cm / 100) ** 2);
const r1 = (n: number) => Math.round(n * 10) / 10;
const leanMass = (kg: number, bf: number) => kg * (1 - bf / 100);
const bfAt = (kg: number, lean: number) => (1 - lean / kg) * 100;

/** Trayectoria semanal simulada (semana 0 = inicio). Hay semanas de mantenimiento y se baja el ritmo al acercarse a un nivel bajo de grasa. */
export function trajectory(startKg: number, targetKg: number, profile: Pick<GoalProfile, "sex" | "heightCm" | "bodyFatPct0">): number[] {
  const w = [startKg]; let cur = startKg;
  const lean = profile.bodyFatPct0 !== null ? leanMass(startKg, profile.bodyFatPct0) : null;
  const thr = profile.sex === "male" ? GOAL.leanBfMale : GOAL.leanBfFemale;
  for (let k = 1; cur > targetKg && k <= GOAL.sanityCapWeeks; k++) {
    if (k % GOAL.maintenanceEvery === 0) { w.push(cur); continue; }
    const isLean = lean !== null && profile.sex ? bfAt(cur, lean) < thr : (lean === null && profile.heightCm !== null ? bmi(cur, profile.heightCm) < GOAL.leanBmiProxy : false);
    cur = cur * (1 - (isLean ? GOAL.rateLean : GOAL.rateMid) * GOAL.adherence);
    w.push(cur);
  }
  w[w.length - 1] = Math.min(w[w.length - 1]!, Math.max(targetKg, 0)); // el último punto es exactamente la meta
  if (w[w.length - 1]! > targetKg) w[w.length - 1] = targetKg;
  return w;
}

export interface Milestone { index: number; plannedDate: string; targetKg: number; bodyFatPct: number | null; isFinal: boolean }
export interface BasePlan {
  startDate: string; startKg: number; targetKg: number; bodyFatPct0: number | null; sex: Sex | null; heightCm: number | null;
  weeks: number; ratePct: number; milestones: Milestone[];
}

export interface Clamp { reason: ClampReason; requestedKg: number; /** Además, el plan se acortó al horizonte de 12 meses. */ alsoHorizon: boolean }
export type GoalDecision =
  | { ok: false; reason: GoalBlock }
  | { ok: true; targetKg: number; clamped: Clamp | null; plan: BasePlan };

/** Valida, aplica los pisos y arma el plan con hitos. El plan se recorta (con motivo) en vez de aceptar una meta insegura. */
export function planGoal(req: GoalRequest, p: GoalProfile, startDate: string): GoalDecision {
  if (p.ageYears === null) return { ok: false, reason: "missing_age" };
  if (p.ageYears < GOAL.minAge) return { ok: false, reason: "under_age" };
  if (!Number.isFinite(req.startKg) || req.startKg <= 0) return { ok: false, reason: "need_weight" };
  if (p.heightCm === null) return { ok: false, reason: "need_height" };
  if (bmi(req.startKg, p.heightCm) <= GOAL.bmiFloor + 0.5) return { ok: false, reason: "already_low" };
  let target = req.targetKg;
  const lean = p.bodyFatPct0 !== null ? leanMass(req.startKg, p.bodyFatPct0) : null;
  if (target === undefined && req.targetBodyFatPct !== undefined) {
    if (lean === null) return { ok: false, reason: "bad_target" };
    if (!(req.targetBodyFatPct > 0 && req.targetBodyFatPct < 60)) return { ok: false, reason: "bad_target" };
    target = r1(lean / (1 - req.targetBodyFatPct / 100));
  }
  if (target === undefined || !Number.isFinite(target)) return { ok: false, reason: "bad_target" };
  if (target >= req.startKg) return { ok: false, reason: "not_a_loss_goal" };
  const requested = target; let clamped: Clamp | null = null;
  // Piso de IMC.
  const bmiFloorKg = r1(GOAL.bmiFloor * (p.heightCm / 100) ** 2 + 0.049);
  if (target < bmiFloorKg) { target = bmiFloorKg; clamped = { reason: "bmi_floor", requestedKg: requested, alsoHorizon: false }; }
  // Piso de grasa (si se conoce el % de partida). Sin sexo declarado se usa el piso más alto.
  if (lean !== null) {
    const floor = p.sex === "male" ? GOAL.bfFloorMale : GOAL.bfFloorFemale;
    const floorKg = r1(lean / (1 - floor / 100) + 0.049);
    if (target < floorKg) { target = floorKg; clamped = { reason: "bf_floor", requestedKg: requested, alsoHorizon: false }; }
  }
  if (target >= req.startKg) return { ok: false, reason: "already_low" };
  // Horizonte: no más de 12 meses; si no cabe, se ofrece un tramo.
  let tr = trajectory(req.startKg, target, p);
  if (tr.length - 1 > GOAL.maxWeeks) {
    target = r1(tr[GOAL.maxWeeks]!);
    clamped = clamped ? { ...clamped, alsoHorizon: true } : { reason: "horizon", requestedKg: requested, alsoHorizon: true };
    tr = trajectory(req.startKg, target, p);
  }
  const weeks = tr.length - 1;
  const n = Math.max(1, Math.min(4, Math.round(weeks / 7)));
  const leanKg = lean;
  const milestones: Milestone[] = Array.from({ length: n }, (_, i) => {
    const wk = Math.max(1, Math.round((weeks * (i + 1)) / n));
    const kg = i === n - 1 ? target! : r1(tr[wk]!);
    return { index: i + 1, plannedDate: addDays(startDate, wk * 7), targetKg: kg, bodyFatPct: leanKg !== null ? Math.round(bfAt(kg, leanKg)) : null, isFinal: i === n - 1 };
  });
  const ratePct = r1(GOAL.rateMid * 100 * 10) / 10;
  return { ok: true, targetKg: target!, clamped, plan: { startDate, startKg: req.startKg, targetKg: target!, bodyFatPct0: p.bodyFatPct0, sex: p.sex, heightCm: p.heightCm, weeks, ratePct, milestones } };
}

// ---- recálculo tipo GPS ----------------------------------------------------------------------------------------------
export interface Checkin { takenOn: string; weightKg: number }
export type Revision =
  | { kind: "maintenance"; fromDate: string }
  | { kind: "replan"; fromDate: string; fromKg: number; achievedCount: number };

export type MilestoneStatus = "starting" | "on_track" | "ahead" | "slower";
export interface MilestoneView extends Milestone { achievedOn: string | null }
export interface GoalView {
  rulesVersion: string; startKg: number; targetKg: number;
  milestones: MilestoneView[];
  smoothedKg: number | null; checkins: number;
  next: { index: number; targetKg: number; plannedDate: string; progress: number; status: MilestoneStatus; bodyFatPct: number | null; isFinal: boolean } | null;
  /** Rango de fecha para la meta final (semanas enteras; nunca antes de lo que permite el ritmo máximo). */
  projection: { earliest: string; latest: string; weeks: number; ratePct: number } | null;
  offerAdjust: boolean; fast: boolean; reached: boolean; nearNext: boolean;
}

/** Media móvil exponencial del peso (el agua de un día no mueve nada). Devuelve la serie suavizada tras cada check-in. */
export function smooth(startKg: number, ws: readonly number[]): number[] {
  const out: number[] = []; let e = startKg;
  for (const w of ws) { e = e + GOAL.emaAlpha * (w - e); out.push(e); }
  return out;
}

/** Aplica las revisiones aceptadas: mantenimiento desplaza hitos pendientes; re-planificar regenera los pendientes desde el peso suavizado de ese día. */
function effectiveMilestones(base: BasePlan, revs: readonly Revision[]): Milestone[] {
  let ms = base.milestones.map((m) => ({ ...m }));
  for (const r of revs) {
    if (r.kind === "maintenance") ms = ms.map((m) => (m.plannedDate > r.fromDate ? { ...m, plannedDate: addDays(m.plannedDate, 7) } : m));
    else {
      const kept = ms.filter((m) => m.index <= r.achievedCount);
      const d = planGoal({ startKg: r.fromKg, targetKg: base.targetKg }, { sex: base.sex, heightCm: base.heightCm, ageYears: 99, bodyFatPct0: base.bodyFatPct0 !== null ? Math.round(bfAt(r.fromKg, leanMass(base.startKg, base.bodyFatPct0))) : null }, r.fromDate);
      if (!d.ok) continue;
      ms = [...kept, ...d.plan.milestones.map((m, i) => ({ ...m, index: r.achievedCount + i + 1 }))];
    }
  }
  return ms;
}

/** Peso previsto por el plan en una fecha (interpolación lineal entre hitos). */
function expectedKg(startDate: string, startKg: number, ms: readonly Milestone[], day: string): number {
  const pts = [{ d: startDate, k: startKg }, ...ms.map((m) => ({ d: m.plannedDate, k: m.targetKg }))];
  if (day <= pts[0]!.d) return pts[0]!.k;
  for (let i = 1; i < pts.length; i++) {
    if (day <= pts[i]!.d) { const a = pts[i - 1]!, b = pts[i]!; const t = daysBetween(a.d, day) / Math.max(1, daysBetween(a.d, b.d)); return a.k + (b.k - a.k) * t; }
  }
  return pts.at(-1)!.k;
}
const tolKg = (kg: number) => Math.max(GOAL.tolKgMin, GOAL.tolPct * kg);
const statusAt = (ema: number, expected: number): Exclude<MilestoneStatus, "starting"> => (ema <= expected - tolKg(ema) ? "ahead" : ema >= expected + tolKg(ema) ? "slower" : "on_track");

export function evaluateGoal(i: { plan: BasePlan; revisions: readonly Revision[]; checkins: readonly Checkin[]; today: string }): GoalView {
  const cs = [...i.checkins].sort((a, b) => a.takenOn.localeCompare(b.takenOn));
  const ema = smooth(i.plan.startKg, cs.map((c) => c.weightKg));
  const ms = effectiveMilestones(i.plan, i.revisions);
  // Hitos logrados: peso suavizado en el valor, o dos check-ins seguidos en él. Una vez logrado, queda logrado.
  const views: MilestoneView[] = ms.map((m) => {
    let at: string | null = null;
    for (let k = 0; k < cs.length && at === null; k++) if (ema[k]! <= m.targetKg || (k > 0 && cs[k]!.weightKg <= m.targetKg && cs[k - 1]!.weightKg <= m.targetKg)) at = cs[k]!.takenOn;
    return { ...m, achievedOn: at };
  });
  for (let k = views.length - 2; k >= 0; k--) { // si un hito posterior se logró, los anteriores también
    const later = views[k + 1]!.achievedOn;
    if (later && (views[k]!.achievedOn === null || views[k]!.achievedOn! > later)) views[k]!.achievedOn = later;
  }
  const smoothedKg = ema.at(-1) ?? null;
  const reached = views.length > 0 && views.every((m) => m.achievedOn !== null);
  const nxt = views.find((m) => m.achievedOn === null) ?? null;
  const prevTarget = nxt ? (views.filter((m) => m.index < nxt.index).at(-1)?.targetKg ?? i.plan.startKg) : i.plan.startKg;
  const cur = smoothedKg ?? i.plan.startKg;
  const lastDay = cs.at(-1)?.takenOn ?? i.plan.startDate;
  // El plan se suaviza con la MISMA media móvil: así una bajada constante no parece «lenta» solo por el retraso de la media.
  const expEma = smooth(i.plan.startKg, cs.map((c) => expectedKg(i.plan.startDate, i.plan.startKg, ms, c.takenOn)));
  const status: MilestoneStatus = nxt === null ? "on_track" : cs.length === 0 ? "starting" : statusAt(cur, expEma.at(-1)!);
  const next = nxt ? {
    index: nxt.index, targetKg: nxt.targetKg, plannedDate: nxt.plannedDate, bodyFatPct: nxt.bodyFatPct, isFinal: nxt.isFinal, status,
    progress: Math.max(0, Math.min(1, prevTarget - nxt.targetKg <= 0 ? 0 : (prevTarget - cur) / (prevTarget - nxt.targetKg))),
  } : null;

  // Proyección: mezcla del ritmo previsto y el observado (solo reacciona con ≥ 3 check-ins); fechas en semanas enteras.
  let projection: GoalView["projection"] = null;
  if (!reached) {
    const planRate = 1 - (i.plan.targetKg / i.plan.startKg) ** (1 / Math.max(1, i.plan.weeks));
    const n = cs.length;
    const w = n < GOAL.reactAfter ? 0 : Math.min(1, n / GOAL.reactFull);
    const weeksElapsed = Math.max(1, daysBetween(i.plan.startDate, lastDay) / 7);
    const obs = n >= GOAL.reactAfter ? (1 - cur / i.plan.startKg) / weeksElapsed : planRate;
    const rEf = Math.min(GOAL.rateMax, Math.max(GOAL.rateMin, w * obs + (1 - w) * planRate));
    const toWeeks = (r: number) => Math.max(1, Math.ceil(Math.log(cur / i.plan.targetKg) / -Math.log(1 - r)));
    const best = toWeeks(GOAL.rateMax);
    const mid = toWeeks(rEf);
    const spread = 0.15 + 0.15 * (1 - w);
    const lo = Math.max(best, Math.round(mid * (1 - spread))); const hi = Math.max(lo, Math.round(mid * (1 + spread)));
    const from = n === 0 ? i.plan.startDate : lastDay;
    projection = { earliest: addDays(from, lo * 7), latest: addDays(from, hi * 7), weeks: mid, ratePct: Math.round(rEf * 1000) / 10 };
  }

  // Ajuste de fecha / mantenimiento: tras 3 check-ins seguidos «más lentos». Nunca se aplica solo.
  let streak = 0;
  for (let k = cs.length - 1; k >= 0; k--) { if (statusAt(ema[k]!, expEma[k]!) === "slower") streak++; else break; }
  const lastRev = [...i.revisions].map((r) => r.fromDate).sort().at(-1) ?? null;
  const cooled = lastRev === null || daysBetween(lastRev, i.today) >= GOAL.adjustCooldownDays;
  const offerAdjust = !reached && streak >= GOAL.slowStreak && cooled;
  // Ritmo muy rápido: no se celebra ni se adelanta la fecha.
  let fast = false;
  for (let k = Math.max(1, cs.length - 2); k < cs.length; k++) { const days = Math.max(1, daysBetween(cs[k - 1]!.takenOn, cs[k]!.takenOn)); fast ||= ((cs[k - 1]!.weightKg - cs[k]!.weightKg) / cs[k - 1]!.weightKg) / (days / 7) >= GOAL.fastPct; }
  const nearNext = !!next && (daysBetween(i.today, next.plannedDate) <= 7 || next.progress >= 0.9);
  return { rulesVersion: GOAL_RULES_VERSION, startKg: i.plan.startKg, targetKg: i.plan.targetKg, milestones: views, smoothedKg, checkins: cs.length, next, projection, offerAdjust, fast, reached, nearNext };
}

/** Cintura estimada de un hito, calibrada con los datos de la propia persona (≥ 3 check-ins con cintura). */
export function milestoneWaist(baseline: { weightKg: number; waistCm: number }, checkins: readonly { weightKg: number; waistCm: number }[], targetKg: number): number | null {
  const cs = checkins.filter((c) => Number.isFinite(c.waistCm));
  if (cs.length < GOAL.reactAfter) return null;
  const last = cs.at(-1)!; const dKg = baseline.weightKg - last.weightKg; const dCm = baseline.waistCm - last.waistCm;
  if (dKg < 1 || dCm <= 0) return null;
  const perKg = Math.min(2, Math.max(0.5, dCm / dKg));
  return r1(baseline.waistCm - perKg * (baseline.weightKg - targetKg));
}

// ---- meta elegida desde el primer día (v7) ----------------------------------------------------------------------------
export type GoalChoice = "baja" | "mantener" | "fuerza";
export const GOAL_CHOICES: readonly GoalChoice[] = ["baja", "mantener", "fuerza"];
/** Meta de partida para «Bajar grasa» cuando la persona no escribió un peso: un 10 % menos que su peso de inicio (el plan recorta si pasa los pisos de seguridad). */
export const defaultLossTarget = (startKg: number): number => r1(startKg * 0.9);

const MESES = ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"];
/** «hacia principios / mediados / fines de enero» a partir de una fecha `AAAA-MM-DD`. */
export function approxWhen(day: string): string {
  const d = Number(day.slice(8, 10)); const m = MESES[Number(day.slice(5, 7)) - 1]!;
  return `hacia ${d <= 10 ? "principios" : d <= 20 ? "mediados" : "fines"} de ${m}`;
}
const es1 = (n: number) => r1(n).toFixed(1).replace(".", ",");
/**
 * Semanas hasta el primer hito «a este ritmo»: desde el peso de hoy, al ritmo medio de la meta (0,6 % por semana).
 * Se recalcula con cada peso nuevo, así que nunca queda una fecha fija que se vuelva mentira.
 */
export function weeksToFirstMilestone(currentKg: number, firstTargetKg: number): number {
  const perWeek = currentKg * GOAL.rateMid;
  return Math.max(1, Math.round((currentKg - firstTargetKg) / perWeek));
}
/**
 * La frase de «Bajar grasa»: el ritmo sano en kg por semana (0,5–0,7 % del peso) y el primer hito, «a este ritmo, en unas N semanas».
 * Lo calcula el motor; el coach y la pantalla la repiten, nunca la inventan. `currentKg` es el peso más reciente.
 */
export function lossLine(plan: Pick<BasePlan, "startKg" | "milestones">, numbersVisible: boolean, currentKg?: number | null): string {
  const first = plan.milestones[0]!;
  const weeks = weeksToFirstMilestone(currentKg ?? plan.startKg, first.targetKg);
  const when = `a este ritmo, en ${weeks === 1 ? "una semana" : `unas ${weeks} semanas`}`;
  if (!numbersVisible) return `Un ritmo sano para ti. Tu primer hito llega, ${when}.`;
  const a = r1(plan.startKg * GOAL.rateLean); const b = r1(plan.startKg * GOAL.rateMax);
  const pace = a === b ? `unos ${es1(a)} kg por semana` : `entre ${es1(a)} y ${es1(b)} kg por semana`;
  return `Un ritmo sano para ti: ${pace}. Primer hito: ${es1(first.targetKg)} kg, ${when}.`;
}
