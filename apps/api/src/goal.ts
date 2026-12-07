import type { FastifyInstance } from "fastify";
import { and, asc, desc, eq } from "drizzle-orm";
import { z } from "zod";
import { GOAL, GOAL_CHOICES, defaultLossTarget, evaluateGoal, localDay, lossLine, navyBodyFat, planGoal, type BasePlan, type GoalBlock, type GoalChoice, type GoalDecision, type GoalProfile, type GoalView, type Revision } from "@ahu/engine";
import { schema, type Db } from "./db.ts";
import { bodyGate } from "./gate.ts";
import { track } from "./telemetry.ts";
import { GOAL_CHOICE_COPY } from "@ahu/content";

const { assessments, bodyMeasures, bodyProfile, goals, goalRevisions } = schema;
const num = (v: string | null): number | null => (v === null ? null : Number(v));
const s1 = (n: number) => n.toFixed(1);
class HttpError extends Error { constructor(public status: number, public code: string) { super(code); } }

/** Todo lo que el motor necesita saber de la persona (estatura, sexo, edad, % de grasa de partida si se conoce o se estima). */
async function loadContext(db: Db, uid: string) {
  const [a] = await db.select().from(assessments).where(eq(assessments.userId, uid)).orderBy(desc(assessments.version)).limit(1);
  const [prof] = await db.select().from(bodyProfile).where(eq(bodyProfile.userId, uid)).limit(1);
  const rows = await db.select().from(bodyMeasures).where(eq(bodyMeasures.userId, uid)).orderBy(asc(bodyMeasures.takenOn));
  const weights = rows.filter((r) => r.weightKg !== null);
  const baseline = rows.find((r) => r.kind === "baseline" && r.weightKg !== null) ?? null;
  const latest = weights.at(-1) ?? null;
  const pick = (f: (r: typeof rows[number]) => string | null) => { for (let i = rows.length - 1; i >= 0; i--) { const v = f(rows[i]!); if (v !== null) return Number(v); } return null; };
  const sex = (prof?.sex as "male" | "female" | "undisclosed" | null) ?? null; const heightCm = num(prof?.heightCm ?? null);
  const navy = navyBodyFat({ sex, heightCm, waistCm: pick((r) => r.waistCm), neckCm: pick((r) => r.neckCm), hipCm: pick((r) => r.hipCm), pregnancyUnknownOrYes: false, protectedMode: false });
  return {
    ageYears: ((a?.data as { ageYears?: number } | undefined)?.ageYears) ?? null, sex, heightCm, navy,
    baseline: baseline ? { weightKg: Number(baseline.weightKg), takenOn: baseline.takenOn } : null,
    latestKg: latest ? Number(latest.weightKg) : null,
    checkins: rows.filter((r) => r.kind === "checkin" && r.weightKg !== null).map((r) => ({ takenOn: r.takenOn, weightKg: Number(r.weightKg) })),
  };
}

export type Needs = ("baseline" | "height" | "age")[];
const needsOf = (c: Awaited<ReturnType<typeof loadContext>>): Needs => {
  const n: Needs = [];
  if (!c.baseline) n.push("baseline"); if (c.heightCm === null) n.push("height");
  if (c.ageYears === null || c.ageYears < GOAL.minAge) n.push("age");
  return n;
};

type GoalRow = typeof goals.$inferSelect;
async function activeGoal(db: Db, uid: string): Promise<GoalRow | null> {
  const [g] = await db.select().from(goals).where(and(eq(goals.userId, uid), eq(goals.status, "active"))).limit(1);
  return g ?? null;
}
async function revisionsOf(db: Db, goalId: string): Promise<Revision[]> {
  const rows = await db.select().from(goalRevisions).where(eq(goalRevisions.goalId, goalId)).orderBy(asc(goalRevisions.createdAt));
  return rows.map((r) => r.kind === "maintenance" ? { kind: "maintenance", fromDate: r.fromDate } : { kind: "replan", fromDate: r.fromDate, fromKg: Number(r.fromKg), achievedCount: r.achievedCount });
}
async function viewOf(db: Db, g: GoalRow, today: string, c?: Awaited<ReturnType<typeof loadContext>>): Promise<GoalView> {
  const ctx = c ?? await loadContext(db, g.userId);
  return evaluateGoal({ plan: g.plan as BasePlan, revisions: await revisionsOf(db, g.id), checkins: ctx.checkins.filter((k) => k.takenOn > g.startDate), today });
}

/** Sin cifras de cuerpo (modo visual): se conservan fechas, estados y la barra; no kg ni % de grasa. */
function present(v: GoalView, numbersVisible: boolean) {
  if (numbersVisible) return v;
  return {
    ...v, startKg: null, targetKg: null, smoothedKg: null,
    milestones: v.milestones.map((m) => ({ ...m, targetKg: null, bodyFatPct: null })),
    next: v.next ? { ...v.next, targetKg: null, bodyFatPct: null } : null,
  };
}
const presentDecision = (d: GoalDecision, numbersVisible: boolean) => {
  if (!d.ok) return { ok: false as const, reason: d.reason };
  const plan = d.plan;
  return {
    ok: true as const, clamped: d.clamped ? { reason: d.clamped.reason, alsoHorizon: d.clamped.alsoHorizon, requestedKg: numbersVisible ? d.clamped.requestedKg : null } : null,
    targetKg: numbersVisible ? d.targetKg : null, weeks: plan.weeks, endDate: plan.milestones.at(-1)!.plannedDate, ratePct: plan.ratePct,
    milestones: plan.milestones.map((m) => ({ index: m.index, plannedDate: m.plannedDate, isFinal: m.isFinal, targetKg: numbersVisible ? m.targetKg : null, bodyFatPct: numbersVisible ? m.bodyFatPct : null })),
  };
};

/**
 * Registra los hitos que se acaban de lograr (telemetría solo con el índice, nunca valores) y actualiza el contador.
 * Se llama tras guardar un check-in. Bajo D10 / sin permiso no hace nada.
 */
export async function syncGoal(db: Db, uid: string, now: Date): Promise<void> {
  const gate = await bodyGate(db, uid); if (!gate.allowed) return;
  const g = await activeGoal(db, uid); if (!g) return;
  const v = await viewOf(db, g, localDay(now));
  const done = v.milestones.filter((m) => m.achievedOn !== null);
  if (done.length <= g.reachedCount) return;
  await db.update(goals).set({ reachedCount: done.length }).where(eq(goals.id, g.id));
  for (const m of done.slice(g.reachedCount)) await track(db, uid, "milestone_reached", { index: Math.min(9, m.index) }, `milestone:${g.id}:${m.index}`);
}

const Req = z.object({
  targetKg: z.number().min(25).max(300).optional(),
  targetBodyFatPct: z.number().min(3).max(50).optional(),
  bodyFatPct0: z.number().min(5).max(60).optional(),
}).strict().refine((b) => (b.targetKg === undefined) !== (b.targetBodyFatPct === undefined), { message: "una meta: peso o % de grasa" });
const Adjust = z.object({ kind: z.enum(["maintenance", "replan"]) }).strict();

/** La meta elegida de la persona (o null si todavía no eligió). */
export async function goalChoiceOf(db: Db, uid: string): Promise<GoalChoice | null> {
  const [p] = await db.select({ c: bodyProfile.goalChoice }).from(bodyProfile).where(eq(bodyProfile.userId, uid)).limit(1);
  return GOAL_CHOICES.includes(p?.c as GoalChoice) ? (p!.c as GoalChoice) : null;
}

/**
 * «Bajar grasa» elegida y sin plan todavía: en cuanto hay peso, estatura y edad se arma el plan con el motor (meta de partida y pisos de seguridad).
 * Devuelve la razón si no se pudo. Se llama al elegir y al guardar medidas; nunca crea una segunda meta.
 */
export async function ensureLossGoal(db: Db, uid: string, now: Date): Promise<{ ok: true } | { ok: false; reason: GoalBlock | "no_permission" }> {
  const gate = await bodyGate(db, uid); if (!gate.allowed) return { ok: false, reason: "no_permission" };
  if (await activeGoal(db, uid)) return { ok: true };
  const c = await loadContext(db, uid); const needs = needsOf(c);
  if (needs.includes("baseline") || c.latestKg === null) return { ok: false, reason: "need_weight" };
  const profile: GoalProfile = { sex: c.sex, heightCm: c.heightCm, ageYears: c.ageYears, bodyFatPct0: c.navy };
  const d = planGoal({ startKg: c.latestKg, targetKg: defaultLossTarget(c.latestKg) }, profile, localDay(now));
  if (!d.ok) return { ok: false, reason: d.reason };
  const p = d.plan;
  const [row] = await db.insert(goals).values({
    userId: uid, metric: "weight", startDate: p.startDate, startKg: s1(p.startKg), targetKg: s1(p.targetKg),
    bodyFatPct0: p.bodyFatPct0 === null ? null : s1(p.bodyFatPct0), sex: p.sex, heightCm: p.heightCm === null ? null : s1(p.heightCm),
    plan: p, rulesVersion: "goal-1", idempotencyKey: `choice:${uid}:${globalThis.crypto.randomUUID()}`, createdAt: now,
  }).onConflictDoNothing().returning();
  if (row) await track(db, uid, "goal_created", { metric: "weight" }, `goal_created:${row.id}`);
  return { ok: true };
}

/** La frase de la meta elegida: «Bajar grasa» la arma el motor con el plan vigente; las otras dos son fijas. */
export async function goalChoiceView(db: Db, uid: string, now: () => Date) {
  const gate = await bodyGate(db, uid);
  if (!gate.allowed) return { available: false as const };
  const c = await loadContext(db, uid);
  if (c.ageYears !== null && c.ageYears < GOAL.minAge) return { available: false as const };
  const kind = await goalChoiceOf(db, uid);
  let text: string | null = kind === "mantener" ? GOAL_CHOICE_COPY.mantener : kind === "fuerza" ? GOAL_CHOICE_COPY.fuerza : null;
  if (kind === "baja") {
    const g = await activeGoal(db, uid);
    if (g) text = lossLine(g.plan as BasePlan, gate.numbersVisible, c.latestKg);
    else { const r = await ensureLossGoal(db, uid, now()); const g2 = r.ok ? await activeGoal(db, uid) : null; text = g2 ? lossLine(g2.plan as BasePlan, gate.numbersVisible, c.latestKg) : r.ok ? GOAL_CHOICE_COPY.bajaNeeds : r.reason === "need_weight" || r.reason === "need_height" ? GOAL_CHOICE_COPY.bajaNeeds : GOAL_CHOICE_COPY.bajaBlocked; }
  }
  return { available: true as const, kind, text, numbersVisible: gate.numbersVisible };
}

export function registerGoalRoutes(app: FastifyInstance, deps: { db: Db; now: () => Date }) {
  const { db, now } = deps; const today = () => localDay(now());
  const decide = async (uid: string, b: z.infer<typeof Req>): Promise<{ d: GoalDecision; bfSource: "user" | "navy" | null; startKg: number | null }> => {
    const c = await loadContext(db, uid);
    const needs = needsOf(c);
    if (needs.includes("baseline") || c.latestKg === null) return { d: { ok: false, reason: "need_weight" as GoalBlock }, bfSource: null, startKg: null };
    const bf0 = b.bodyFatPct0 ?? c.navy; const profile: GoalProfile = { sex: c.sex, heightCm: c.heightCm, ageYears: c.ageYears, bodyFatPct0: bf0 };
    return { d: planGoal({ startKg: c.latestKg, ...(b.targetKg !== undefined ? { targetKg: b.targetKg } : { targetBodyFatPct: b.targetBodyFatPct! }) }, profile, today()), bfSource: bf0 === null ? null : b.bodyFatPct0 !== undefined ? "user" : "navy", startKg: c.latestKg };
  };
  const wrap = async (reply: { code: (n: number) => { send: (b: unknown) => unknown } }, fn: () => Promise<unknown>) => {
    try { return await fn(); } catch (e) { if (e instanceof HttpError) return reply.code(e.status).send({ error: e.code }); throw e; }
  };
  const allow = async (uid: string) => { const g = await bodyGate(db, uid); if (!g.allowed) throw new HttpError(403, "NOT_AVAILABLE"); return g; };

  app.get("/goal", async (req) => {
    const uid = req.userId!; const gate = await bodyGate(db, uid);
    if (!gate.allowed) return { available: false }; // sin motivo (D10, embarazo/posparto)
    const c = await loadContext(db, uid); const g = await activeGoal(db, uid);
    if (c.ageYears !== null && c.ageYears < GOAL.minAge) return { available: false };
    if (!g) return { available: true, goal: null, needs: needsOf(c), numbersVisible: gate.numbersVisible, bodyFatKnown: c.navy !== null };
    return { available: true, numbersVisible: gate.numbersVisible, needs: [], goal: present(await viewOf(db, g, today(), c), gate.numbersVisible) };
  });

  app.get("/goal/choice", async (req) => goalChoiceView(db, req.userId!, now));
  app.put("/goal/choice", async (req, reply) => wrap(reply, async () => {
    const uid = req.userId!; await allow(uid);
    const { kind } = z.object({ kind: z.enum(GOAL_CHOICES as unknown as [string, ...string[]]) }).strict().parse(req.body);
    const v = { goalChoice: kind, updatedAt: now() };
    await db.insert(bodyProfile).values({ userId: uid, ...v }).onConflictDoUpdate({ target: bodyProfile.userId, set: v });
    // Mantener o ganar fuerza: no hay plan de peso. Si había uno, se retira (se puede volver a «Bajar grasa»).
    if (kind !== "baja") { const g = await activeGoal(db, uid); if (g) await db.update(goals).set({ status: "retired", retiredAt: now() }).where(eq(goals.id, g.id)); }
    await track(db, uid, "goal_choice", { kind: kind as GoalChoice }, `goal_choice:${uid}:${localDay(now())}:${kind}`);
    return goalChoiceView(db, uid, now);
  }));

  app.post("/goal/preview", async (req, reply) => wrap(reply, async () => {
    const uid = req.userId!; const gate = await allow(uid); const b = Req.parse(req.body);
    return presentDecision((await decide(uid, b)).d, gate.numbersVisible);
  }));

  app.post("/goal", async (req, reply) => wrap(reply, async () => {
    const uid = req.userId!; const gate = await allow(uid);
    const key = req.headers["idempotency-key"];
    if (typeof key !== "string" || key.length < 8) throw new HttpError(400, "IDEMPOTENCY_KEY_REQUIRED");
    const b = Req.parse(req.body);
    const [prior] = await db.select().from(goals).where(and(eq(goals.userId, uid), eq(goals.idempotencyKey, key))).limit(1);
    if (prior) return reply.code(200).send({ replayed: true, goal: present(await viewOf(db, prior, today()), gate.numbersVisible) });
    if (await activeGoal(db, uid)) throw new HttpError(409, "GOAL_EXISTS");
    const { d, startKg } = await decide(uid, b);
    if (!d.ok || startKg === null) return reply.code(422).send(presentDecision(d.ok ? { ok: false, reason: "bad_target" } : d, gate.numbersVisible));
    const p = d.plan;
    const [row] = await db.insert(goals).values({
      userId: uid, metric: "weight", startDate: p.startDate, startKg: s1(p.startKg), targetKg: s1(p.targetKg),
      bodyFatPct0: p.bodyFatPct0 === null ? null : s1(p.bodyFatPct0), sex: p.sex, heightCm: p.heightCm === null ? null : s1(p.heightCm),
      plan: p, rulesVersion: "goal-1", idempotencyKey: key, createdAt: now(),
    }).returning();
    await track(db, uid, "goal_created", { metric: "weight" }, `goal_created:${row!.id}`);
    return reply.code(201).send({ replayed: false, clamped: presentDecision(d, gate.numbersVisible).clamped, goal: present(await viewOf(db, row!, today()), gate.numbersVisible) });
  }));

  app.delete("/goal", async (req, reply) => wrap(reply, async () => {
    const uid = req.userId!; const g = await activeGoal(db, uid);
    if (!g) throw new HttpError(404, "NOT_FOUND");
    await db.update(goals).set({ status: "retired", retiredAt: now() }).where(eq(goals.id, g.id));
    return { retired: true };
  }));

  /** Ajuste aceptado de forma EXPLÍCITA tras semanas lentas: re-planificar desde hoy, o una semana de mantenimiento. */
  app.post("/goal/adjust", async (req, reply) => wrap(reply, async () => {
    const uid = req.userId!; const gate = await allow(uid);
    const key = req.headers["idempotency-key"];
    if (typeof key !== "string" || key.length < 8) throw new HttpError(400, "IDEMPOTENCY_KEY_REQUIRED");
    const { kind } = Adjust.parse(req.body);
    const g = await activeGoal(db, uid); if (!g) throw new HttpError(404, "NOT_FOUND");
    const [prior] = await db.select().from(goalRevisions).where(and(eq(goalRevisions.userId, uid), eq(goalRevisions.idempotencyKey, key))).limit(1);
    if (prior) return { replayed: true, goal: present(await viewOf(db, g, today()), gate.numbersVisible) };
    const v = await viewOf(db, g, today());
    if (!v.offerAdjust || v.smoothedKg === null) throw new HttpError(409, "ADJUST_NOT_OFFERED"); // el servidor decide, no la interfaz
    await db.insert(goalRevisions).values({
      goalId: g.id, userId: uid, kind, fromDate: today(), fromKg: kind === "replan" ? s1(v.smoothedKg) : null,
      achievedCount: v.milestones.filter((m) => m.achievedOn !== null).length, idempotencyKey: key, createdAt: now(),
    });
    return { replayed: false, goal: present(await viewOf(db, g, today()), gate.numbersVisible) };
  }));
}
