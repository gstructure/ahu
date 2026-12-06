import type { FastifyInstance } from "fastify";
import { and, asc, desc, eq, inArray, isNotNull, ne } from "drizzle-orm";
import { z } from "zod";
import { progressFeedback, type FeedbackScenario } from "@ahu/content";
import {
  MEASURE_RANGES, addDays, localDay, navyBodyFat, progressView, reviewWindow, summarizeWeek, weekStartOf,
  type Consistency, type Measure, type PlanSegment, type ReviewWindow, type SessionStatus, type WeekSummary,
} from "@ahu/engine";
import { schema, type Db } from "./db.ts";
import { applyAvailability } from "./coach.ts";
import { getProtection } from "./protection.ts";
import { bodyGate } from "./gate.ts";
import { syncGoal, goalChoiceOf, ensureLossGoal } from "./goal.ts";
import { refreshOffer } from "./offer.ts";
import { track } from "./telemetry.ts";

const { users, plans, assessments, workoutSessions, plateSelections, weeklyReviews, bodyMeasures, bodyProfile, memoryItems } = schema;
interface Deps { db: Db; now: () => Date; allowDemo: boolean; reviewAnyDay: boolean | (() => boolean); log: (e: string, d?: Record<string, string | number>) => void }

const num = (v: string | null): number | null => (v === null ? null : Number(v));
const SESSION_STATUSES: SessionStatus[] = ["completed", "partial", "not_done", "external"];

/** Reúne, desde la base, los hechos de un periodo (días locales de Guayaquil) y los resume con el motor. */
export async function collectSummary(db: Db, uid: string, periodStart: string, periodEnd: string): Promise<WeekSummary> {
  const sess = await db.select().from(workoutSessions).where(and(eq(workoutSessions.userId, uid), inArray(workoutSessions.status, SESSION_STATUSES))).limit(1000);
  const pl = await db.select().from(plateSelections).where(eq(plateSelections.userId, uid)).limit(2000);
  const planRows = await db.select().from(plans).where(and(eq(plans.userId, uid), isNotNull(plans.acceptedAt))).orderBy(asc(plans.acceptedAt));
  const asm = await db.select().from(assessments).where(eq(assessments.userId, uid));
  const byId = new Map(asm.map((a) => [a.id, a.data as { daysPerWeek?: 2 | 3; minutes?: 20 | 30 }]));
  const segments: PlanSegment[] = planRows.map((p) => {
    const d = byId.get(p.assessmentId);
    return { from: localDay(p.acceptedAt!), to: p.supersededAt ? localDay(p.supersededAt) : null, daysPerWeek: d?.daysPerWeek ?? null, minutes: d?.minutes ?? null };
  });
  return summarizeWeek({
    periodStart, periodEnd, plans: segments,
    sessions: sess.map((s) => ({ day: localDay(s.closedAt ?? s.startedAt), status: s.status as SessionStatus })),
    plates: pl.map((p) => ({ day: localDay(p.createdAt), eaten: p.eatenAt !== null })),
  });
}

const toMeasure = (r: typeof bodyMeasures.$inferSelect): Measure => ({ takenOn: r.takenOn, weightKg: num(r.weightKg), waistCm: num(r.waistCm) });

/** «Desde tu inicio». `consistency` viene del resumen del periodo que se está mostrando. */
export { bodyGate };
export async function progressFor(db: Db, uid: string, summary: WeekSummary, numbersVisible: boolean) {
  const rows = await db.select().from(bodyMeasures).where(eq(bodyMeasures.userId, uid)).orderBy(asc(bodyMeasures.takenOn));
  const base = rows.find((r) => r.kind === "baseline");
  const checkins = rows.filter((r) => r.kind === "checkin");
  const consistency: Consistency = {
    sessionsDone: summary.sessions.completed + summary.sessions.partial + summary.sessions.external,
    sessionsPlanned: summary.sessions.planned, platesSaved: summary.plates.saved,
  };
  const view = progressView({ baseline: base ? toMeasure(base) : null, checkins: checkins.map(toMeasure), consistency });
  // El mensaje del coach solo se da si HAY un check-in en el periodo mostrado (o la línea base recién guardada).
  const latestRow = checkins.at(-1);
  const inPeriod = latestRow?.weekStart != null && latestRow.weekStart >= weekStartOf(summary.periodStart) && latestRow.weekStart <= summary.periodEnd;
  const scenario: FeedbackScenario | null = inPeriod ? view.scenario : (base && !latestRow ? "start" : null);
  const feedback = scenario ? progressFeedback(scenario, {
    numbers: numbersVisible, weightDeltaKg: view.sinceLast?.weightKg ?? null, waistDeltaCm: view.sinceLast?.waistCm ?? null,
    sessionsDone: consistency.sessionsDone, sessionsPlanned: consistency.sessionsPlanned, platesSaved: consistency.platesSaved,
  }) : null;
  const strip = <T>(v: T): T | null => (numbersVisible ? v : null);
  return {
    available: true as const, numbersVisible, hasBaseline: !!base, checkinCount: checkins.length,
    baseline: strip(view.baseline), latest: strip(view.latest), sinceStart: strip(view.sinceStart), sinceLast: strip(view.sinceLast),
    weekNumber: view.weekNumber, scenario, feedback,
    history: numbersVisible ? rows.filter((r, _i, all) => !(r.kind === "checkin" && all.some((b) => b.kind === "baseline" && b.takenOn === r.takenOn))).map((r) => ({ id: r.id, kind: r.kind, takenOn: r.takenOn, weightKg: num(r.weightKg), waistCm: num(r.waistCm) })).reverse().slice(0, 30) : [],
    consistency,
  };
}

const MeasureBody = z.object({
  weightKg: z.number().min(MEASURE_RANGES.weightKg[0]).max(MEASURE_RANGES.weightKg[1]).optional(),
  waistCm: z.number().min(MEASURE_RANGES.waistCm[0]).max(MEASURE_RANGES.waistCm[1]).optional(),
  neckCm: z.number().min(MEASURE_RANGES.neckCm[0]).max(MEASURE_RANGES.neckCm[1]).optional(),
  hipCm: z.number().min(MEASURE_RANGES.hipCm[0]).max(MEASURE_RANGES.hipCm[1]).optional(),
}).strict().refine((b) => b.weightKg !== undefined || b.waistCm !== undefined, { message: "al menos peso o cintura" });
type MeasureIn = z.infer<typeof MeasureBody>;
const s1 = (n: number | undefined): string | null => (n === undefined ? null : n.toFixed(1));

class HttpError extends Error { constructor(public status: number, public code: string, public extra?: object) { super(code); } }

/** Guarda la línea base (única, editable) o el check-in de la semana (uno por semana). */
async function saveMeasure(db: Db, uid: string, kind: "baseline" | "checkin", m: MeasureIn, today: string): Promise<void> {
  const week = weekStartOf(today);
  const vals = { weightKg: s1(m.weightKg), waistCm: s1(m.waistCm), neckCm: s1(m.neckCm), hipCm: s1(m.hipCm) };
  if (kind === "baseline") {
    const [ex] = await db.select().from(bodyMeasures).where(and(eq(bodyMeasures.userId, uid), eq(bodyMeasures.kind, "baseline"))).limit(1);
    if (ex) await db.update(bodyMeasures).set({ ...vals, takenOn: today }).where(eq(bodyMeasures.id, ex.id));
    else await db.insert(bodyMeasures).values({ userId: uid, kind: "baseline", takenOn: today, ...vals });
    // Punto de partida y check-in del mismo día son UNA sola medida: gana el punto de partida.
    await db.delete(bodyMeasures).where(and(eq(bodyMeasures.userId, uid), eq(bodyMeasures.kind, "checkin"), eq(bodyMeasures.takenOn, today)));
    return;
  }
  const [base] = await db.select().from(bodyMeasures).where(and(eq(bodyMeasures.userId, uid), eq(bodyMeasures.kind, "baseline"))).limit(1);
  if (!base) throw new HttpError(409, "NO_BASELINE");
  if (base.takenOn === today) { await db.update(bodyMeasures).set(vals).where(eq(bodyMeasures.id, base.id)); return; } // mismo día que el punto de partida: una sola medida
  const [ex] = await db.select().from(bodyMeasures).where(and(eq(bodyMeasures.userId, uid), eq(bodyMeasures.kind, "checkin"), eq(bodyMeasures.weekStart, week))).limit(1);
  if (ex) await db.update(bodyMeasures).set({ ...vals, takenOn: today }).where(eq(bodyMeasures.id, ex.id));
  else await db.insert(bodyMeasures).values({ userId: uid, kind: "checkin", takenOn: today, weekStart: week, ...vals });
}

export function registerWeeklyRoutes(app: FastifyInstance, deps: Deps) {
  const { db, now } = deps;
  const today = () => localDay(now());
  const anyDay = (): boolean => (typeof deps.reviewAnyDay === "function" ? deps.reviewAnyDay() : deps.reviewAnyDay === true);

  async function windowFor(uid: string, q: Db = db): Promise<ReviewWindow> {
    const [u] = await q.select().from(users).where(eq(users.id, uid)).limit(1);
    const done = await q.select({ w: weeklyReviews.weekStart }).from(weeklyReviews).where(eq(weeklyReviews.userId, uid));
    return reviewWindow({ today: today(), signupDay: localDay(u!.createdAt), completedWeekStarts: done.map((d) => d.w), anyDay: anyDay() });
  }
  /** Una revisión guardada se muestra con su snapshot CONGELADO; las medidas solo si la persona las ve. */
  const presentReview = (r: typeof weeklyReviews.$inferSelect, visible: boolean) => {
    const snap = r.snapshot as { summary: WeekSummary; feedback: string | null; progress?: unknown };
    return { id: r.id, weekStart: r.weekStart, periodStart: r.periodStart, periodEnd: r.periodEnd, short: r.short, summary: snap.summary, feedback: snap.feedback, progress: visible ? snap.progress ?? null : null, answers: r.answers, completedAt: r.completedAt };
  };

  app.get("/weekly/current", async (req) => {
    const uid = req.userId!;
    const [win, gate, prot] = [await windowFor(uid), await bodyGate(db, uid), await getProtection(db, uid)];
    // El punto de partida es un dato de la persona, no de la ventana: después de cerrar la semana también hay que saber si ya existe.
    const hasBaseline = (await db.select({ id: bodyMeasures.id }).from(bodyMeasures).where(and(eq(bodyMeasures.userId, uid), eq(bodyMeasures.kind, "baseline"))).limit(1)).length > 0;
    const agreements = await db.select().from(memoryItems).where(and(eq(memoryItems.userId, uid), eq(memoryItems.kind, "agreement"), ne(memoryItems.status, "discarded"))).orderBy(desc(memoryItems.createdAt)).limit(10);
    const base = { window: win, anyDay: anyDay(), protected: prot.mode !== "standard", agreements: agreements.map((a) => ({ id: a.id, text: a.text, status: a.status })), measures: { available: gate.allowed, numbersVisible: gate.numbersVisible, hasBaseline } };
    if (!win.weekStart) return { ...base, summary: null, review: null, progress: null };
    if (win.state === "done") {
      const [r] = await db.select().from(weeklyReviews).where(and(eq(weeklyReviews.userId, uid), eq(weeklyReviews.weekStart, win.weekStart))).limit(1);
      return { ...base, summary: null, review: r ? presentReview(r, gate.allowed && gate.numbersVisible) : null, progress: null };
    }
    const summary = await collectSummary(db, uid, win.periodStart!, win.periodEnd!);
    return { ...base, summary, review: null, progress: gate.allowed ? await progressFor(db, uid, summary, gate.numbersVisible) : null };
  });

  const Complete = z.object({
    weekStart: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
    weekend: z.enum(["same", "changed", "skip"]),
    next: z.enum(["keep_all", "change_plan", "skip"]),
    availability: z.object({ daysPerWeek: z.union([z.literal(2), z.literal(3), z.literal(4)]).optional(), minutes: z.union([z.literal(20), z.literal(30), z.literal(45), z.literal(60)]).optional() }).strict().optional(),
    measure: z.object({ kind: z.enum(["baseline", "checkin"]), values: MeasureBody }).optional(),
  }).strict();

  app.post("/weekly/complete", async (req, reply) => {
    const key = req.headers["idempotency-key"];
    if (typeof key !== "string" || key.length < 8) return reply.code(400).send({ error: "IDEMPOTENCY_KEY_REQUIRED" });
    const body = Complete.parse(req.body); const uid = req.userId!;
    try {
      const out = await db.transaction(async (txRaw) => {
        const tx = txRaw as unknown as Db;
        const [prior] = await tx.select().from(weeklyReviews).where(and(eq(weeklyReviews.userId, uid), eq(weeklyReviews.idempotencyKey, key))).limit(1);
        const gate = await bodyGate(tx, uid);
        if (prior) return { replayed: true, review: presentReview(prior, gate.allowed && gate.numbersVisible) };
        const win = await windowFor(uid, tx);
        if (win.state === "done" && win.weekStart === body.weekStart) throw new HttpError(409, "ALREADY_DONE");
        if ((win.state !== "open" && win.state !== "pending_overdue") || win.weekStart !== body.weekStart) throw new HttpError(409, "NOT_AVAILABLE");
        if (body.next === "change_plan" && !(body.availability?.daysPerWeek || body.availability?.minutes)) throw new HttpError(400, "AVAILABILITY_REQUIRED");
        // Medidas (opcionales; sin permiso del modo estándar se ignoran sin dejar rastro).
        if (body.measure && gate.allowed) { await saveMeasure(tx, uid, body.measure.kind, body.measure.values, today()); if (body.measure.kind === "baseline" && (await goalChoiceOf(tx, uid)) === "baja") await ensureLossGoal(tx, uid, now()); await syncGoal(tx, uid, now()); }
        // El resumen se calcula ANTES de cambiar el plan: la semana que se cierra conserva el plan que estuvo vigente.
        const summary = await collectSummary(tx, uid, win.periodStart!, win.periodEnd!);
        const progress = gate.allowed ? await progressFor(tx, uid, summary, true) : null;
        const feedback = gate.allowed && progress ? (await progressFor(tx, uid, summary, gate.numbersVisible)).feedback : null;
        if (body.next === "change_plan") {
          const r = await applyAvailability(tx, { allowDemo: deps.allowDemo, now }, uid, `weekly:${key}`, { type: "change_availability", reason: "revisión dominical", ...body.availability });
          if (!r.ok) throw new HttpError(409, "AVAILABILITY_NOT_APPLICABLE");
        }
        const [row] = await tx.insert(weeklyReviews).values({
          userId: uid, weekStart: win.weekStart!, periodStart: win.periodStart!, periodEnd: win.periodEnd!, short: win.short,
          snapshot: { summary, feedback, progress: progress ? { baseline: progress.baseline, latest: progress.latest, sinceStart: progress.sinceStart, sinceLast: progress.sinceLast, weekNumber: progress.weekNumber } : null },
          answers: { weekend: body.weekend, next: body.next, ...(body.next === "change_plan" ? { availability: body.availability } : {}) },
          idempotencyKey: key, completedAt: now(),
        }).returning();
        await track(tx, uid, "review_completed", { short: win.short }, `review_completed:${win.weekStart}`);
        await refreshOffer(tx, uid, now());
        return { replayed: false, review: presentReview(row!, gate.allowed && gate.numbersVisible) };
      });
      return reply.code(out.replayed ? 200 : 201).send(out);
    } catch (e) {
      if (e instanceof HttpError) return reply.code(e.status).send({ error: e.code, ...e.extra });
      throw e;
    }
  });

  app.get("/weekly/history", async (req) => {
    const uid = req.userId!; const gate = await bodyGate(db, uid);
    const rows = await db.select().from(weeklyReviews).where(eq(weeklyReviews.userId, uid)).orderBy(desc(weeklyReviews.weekStart)).limit(26);
    return rows.map((r) => presentReview(r, gate.allowed && gate.numbersVisible));
  });

  // ---- «Desde tu inicio» y medidas -------------------------------------------------------------------------------
  app.get("/progress", async (req) => {
    const uid = req.userId!; const gate = await bodyGate(db, uid);
    if (!gate.allowed) return { available: false }; // sin motivo: bajo D10 no se revela por qué
    const t = today();
    return progressFor(db, uid, await collectSummary(db, uid, weekStartOf(t), t), gate.numbersVisible);
  });
  const guard = async (uid: string) => { if (!(await bodyGate(db, uid)).allowed) throw new HttpError(403, "NOT_AVAILABLE"); };
  const wrap = async <T>(reply: { code: (n: number) => { send: (b: unknown) => unknown } }, fn: () => Promise<T>) => {
    try { return await fn(); } catch (e) { if (e instanceof HttpError) return reply.code(e.status).send({ error: e.code }); throw e; }
  };
  app.put("/body/baseline", async (req, reply) => wrap(reply, async () => {
    const uid = req.userId!; await guard(uid);
    await saveMeasure(db, uid, "baseline", MeasureBody.parse(req.body), today());
    if ((await goalChoiceOf(db, uid)) === "baja") await ensureLossGoal(db, uid, now());
    const gate = await bodyGate(db, uid); const t = today();
    return progressFor(db, uid, await collectSummary(db, uid, weekStartOf(t), t), gate.numbersVisible);
  }));
  app.post("/body/checkin", async (req, reply) => wrap(reply, async () => {
    const uid = req.userId!; await guard(uid);
    await saveMeasure(db, uid, "checkin", MeasureBody.parse(req.body), today());
    await syncGoal(db, uid, now());
    const gate = await bodyGate(db, uid); const t = today();
    return progressFor(db, uid, await collectSummary(db, uid, weekStartOf(t), t), gate.numbersVisible);
  }));
  app.delete<{ Params: { id: string } }>("/body/measures/:id", async (req, reply) => {
    const r = await db.delete(bodyMeasures).where(and(eq(bodyMeasures.id, req.params.id), eq(bodyMeasures.userId, req.userId!))).returning({ id: bodyMeasures.id });
    return r.length ? { deleted: true } : reply.code(404).send({ error: "NOT_FOUND" });
  });
  const Profile = z.object({ sex: z.enum(["male", "female", "undisclosed"]).nullable().optional(), heightCm: z.number().min(MEASURE_RANGES.heightCm[0]).max(MEASURE_RANGES.heightCm[1]).nullable().optional() }).strict();
  app.get("/body/profile", async (req, reply) => wrap(reply, async () => {
    await guard(req.userId!);
    const uid = req.userId!; const gate = await bodyGate(db, uid);
    const [p] = await db.select().from(bodyProfile).where(eq(bodyProfile.userId, uid)).limit(1);
    // Lo último que se midió de cada cosa (para que «Medidas y meta» parta de lo que ya sabemos).
    const rows = await db.select().from(bodyMeasures).where(eq(bodyMeasures.userId, uid)).orderBy(desc(bodyMeasures.takenOn), desc(bodyMeasures.createdAt));
    const last = (f: (r: typeof rows[number]) => string | null) => { for (const r of rows) { const v = f(r); if (v !== null) return Number(v); } return null; };
    return {
      sex: p?.sex ?? null, heightCm: num(p?.heightCm ?? null), navyOk: gate.pregnancyOk, numbersVisible: gate.numbersVisible,
      latest: { weightKg: last((r) => r.weightKg), waistCm: last((r) => r.waistCm), neckCm: last((r) => r.neckCm), hipCm: last((r) => r.hipCm), takenOn: rows[0]?.takenOn ?? null },
    };
  }));
  app.put("/body/profile", async (req, reply) => wrap(reply, async () => {
    const uid = req.userId!; await guard(uid); const b = Profile.parse(req.body);
    const v = { ...(b.sex !== undefined ? { sex: b.sex } : {}), ...(b.heightCm !== undefined ? { heightCm: b.heightCm === null ? null : b.heightCm.toFixed(1) } : {}), updatedAt: now() };
    await db.insert(bodyProfile).values({ userId: uid, ...v }).onConflictDoUpdate({ target: bodyProfile.userId, set: v });
    const [p] = await db.select().from(bodyProfile).where(eq(bodyProfile.userId, uid)).limit(1);
    return { sex: p?.sex ?? null, heightCm: num(p?.heightCm ?? null) };
  }));
  /** Estimación Navy: solo bajo petición explícita, con cifras visibles y en modo estándar. */
  app.get("/body/estimate", async (req, reply) => wrap(reply, async () => {
    const uid = req.userId!; const gate = await bodyGate(db, uid);
    if (!gate.allowed || !gate.numbersVisible) throw new HttpError(403, "NOT_AVAILABLE");
    const [p] = await db.select().from(bodyProfile).where(eq(bodyProfile.userId, uid)).limit(1);
    const rows = await db.select().from(bodyMeasures).where(eq(bodyMeasures.userId, uid)).orderBy(desc(bodyMeasures.takenOn));
    const pick = (f: (r: typeof rows[number]) => string | null) => { for (const r of rows) { const v = f(r); if (v !== null) return Number(v); } return null; };
    const input = { sex: (p?.sex as "male" | "female" | "undisclosed" | null) ?? null, heightCm: num(p?.heightCm ?? null), waistCm: pick((r) => r.waistCm), neckCm: pick((r) => r.neckCm), hipCm: pick((r) => r.hipCm), pregnancyUnknownOrYes: !gate.pregnancyOk, protectedMode: false };
    const pct = navyBodyFat(input);
    return { estimate: pct, complete: pct !== null };
  }));
  void addDays;
}
