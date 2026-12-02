import type { FastifyInstance } from "fastify";
import { and, asc, desc, eq, inArray } from "drizzle-orm";
import { z } from "zod";
import { byId } from "@ahu/content";
import { HOME_DUMBBELLS_EQUIPMENT, HOME_NONE_EQUIPMENT, decideLoadProgression, decideStageGate, selectPlan, type Exposure, type StageExposure } from "@ahu/engine";
import { AssessmentSchema, FLAGS, type Stage } from "@ahu/shared";
import { schema, type Db } from "./db.ts";
import { track } from "./telemetry.ts";

const { plans, assessments, workoutSessions, setLogs, userLoads, acceptedChanges, symptomClearances } = schema;

interface SnapEx { id: string; version: number; name: string; stage: Stage; dose: { sets: number; repMin: number; repMax: number }; restSeconds: readonly [number, number]; upgradeTo?: string; targetLoad?: { load: number; unit: string } }
interface Snapshot { exercises: SnapEx[]; plannedMinutes?: number }

const UnitEnum = z.enum(["per_dumbbell", "total", "machine_selector"]);

/** Etapa vigente por movimiento: la última aceptada; A0 si nunca cambió. */
export async function currentStages(db: Db, uid: string): Promise<Record<string, Stage>> {
  const rows = await db.select().from(acceptedChanges)
    .where(and(eq(acceptedChanges.userId, uid), eq(acceptedChanges.kind, "stage"))).orderBy(asc(acceptedChanges.createdAt));
  const out: Record<string, Stage> = {};
  for (const r of rows) out[r.exerciseId] = (r.payload as { to: Stage }).to;
  return out;
}
async function currentLoadTargets(db: Db, uid: string) {
  const rows = await db.select().from(acceptedChanges)
    .where(and(eq(acceptedChanges.userId, uid), eq(acceptedChanges.kind, "load"))).orderBy(asc(acceptedChanges.createdAt));
  const out: Record<string, { load: number; unit: string }> = {};
  for (const r of rows) { const p = r.payload as { to: number; unit: string }; out[r.exerciseId] = { load: p.to, unit: p.unit }; }
  return out;
}

const triAll = (v: (boolean | null)[]): boolean | undefined =>
  v.length === 0 || v.some((x) => x === null) ? undefined : v.every((x) => x === true) ? true : false;

/** Semana de Base (0 = primera) desde que se aceptó el plan. */
export const weekOfBase = (acceptedAt: Date | null, now: Date): number => (acceptedAt ? Math.max(0, Math.floor((now.getTime() - acceptedAt.getTime()) / (7 * 86_400_000))) : 0);

/**
 * Selección VIGENTE del plan aceptado: el motor la recalcula con la semana de Base (rota un complemento equivalente por semana)
 * y con lo que la persona confirmó (p. ej. «ya hago dominadas sin asistencia»). Si ya no se puede armar, queda la guardada.
 */
export async function currentSelection(db: Db, uid: string, plan: typeof plans.$inferSelect, now: Date, allowDemo: boolean) {
  const stored = plan.selection as Record<string, unknown> & { status?: string };
  if (plan.status !== "accepted") return stored;
  const [asm] = await db.select().from(assessments).where(eq(assessments.userId, uid)).orderBy(desc(assessments.version)).limit(1);
  if (!asm) return stored;
  const parsed = AssessmentSchema.safeParse(asm.data);
  if (!parsed.success) return stored;
  const sel = selectPlan(parsed.data, { allowDemo, week: weekOfBase(plan.acceptedAt, now), stageByExercise: await currentStages(db, uid) });
  return sel.status === "proposed" ? (sel as unknown as typeof stored) : stored;
}

/** Calcula decisiones de progresión por ejercicio a partir de registros reales. Solo propone; nunca aplica. */
export async function computeProgression(db: Db, uid: string, now: Date = new Date(), allowDemo = false) {
  const [plan] = await db.select().from(plans).where(and(eq(plans.userId, uid), eq(plans.status, "accepted"))).limit(1);
  if (!plan) return [];
  const sel = (await currentSelection(db, uid, plan, now, allowDemo)) as unknown as { sessions: Record<"A" | "B", { id: string }[]>; startStage?: Stage };
  const [asm] = await db.select().from(assessments).where(eq(assessments.userId, uid)).orderBy(desc(assessments.version)).limit(1);
  const returning = (asm?.data as { experienceLevel?: string } | undefined)?.experienceLevel === "returning";
  const ids = [...new Set([...sel.sessions.A, ...sel.sessions.B].map((e) => e.id))];
  const stages = await currentStages(db, uid);
  const closed = await db.select().from(workoutSessions)
    .where(and(eq(workoutSessions.userId, uid), inArray(workoutSessions.status, ["completed", "partial"])));
  const closedAt = new Map(closed.map((s) => [s.id, s.closedAt!]));
  const logs = closed.length ? await db.select().from(setLogs).where(and(eq(setLogs.userId, uid), inArray(setLogs.sessionId, closed.map((s) => s.id)))).orderBy(asc(setLogs.setIndex)) : [];
  const loadRows = await db.select().from(userLoads).where(eq(userLoads.userId, uid));
  const clearances = await db.select().from(symptomClearances).where(eq(symptomClearances.userId, uid));
  const available = new Map(loadRows.map((r) => [r.exerciseId, (r.loads as number[]).slice().sort((a, b) => a - b)]));

  return ids.map((id) => {
    const card = byId(id)!;
    const stage = stages[id] ?? sel.startStage ?? "A0";
    const dose = card.doses[stage];
    const groups = new Map<string, typeof logs>();
    for (const l of logs.filter((x) => x.exerciseId === id)) groups.set(l.sessionId, [...(groups.get(l.sessionId) ?? []), l]);

    const stageExposures: StageExposure[] = [];
    const loadExposures: (Exposure & { at: Date })[] = [];
    for (const [sid, g] of groups) {
      const at = closedAt.get(sid)!;
      const first = g[0]!;
      const hadMargin = triAll(g.map((x) => x.effortMargin)); const control = triAll(g.map((x) => x.controlOk));
      stageExposures.push({ exerciseId: id, exerciseVersion: first.exerciseVersion, stage: first.stage as Stage, at,
        reps: g.map((x) => x.reps), hadMargin, controlReported: control, symptom: g.some((x) => x.symptom) });
      if (g.every((x) => x.reps !== null && x.load !== null && x.unit !== null)) {
        loadExposures.push({ at, exerciseId: id, exerciseVersion: first.exerciseVersion, stage: first.stage as Stage,
          equipmentId: first.equipmentId ?? "default", load: first.load!, unit: first.unit as Exposure["unit"],
          reps: g.map((x) => x.reps!), hadMargin, controlReported: control, symptomsPending: g.some((x) => x.symptom) });
      }
    }
    loadExposures.sort((a, b) => a.at.getTime() - b.at.getTime());
    // Síntomas: la suspensión se mantiene hasta que la persona confirme que ya no tiene la molestia (no basta una sesión limpia).
    const lastSymptomAt = stageExposures.filter((e) => e.symptom).reduce<Date | null>((m, e) => (!m || e.at > m ? e.at : m), null);
    const clearedAt = clearances.filter((c) => c.exerciseId === id).reduce<Date | null>((m, c) => (!m || c.clearedAt > m ? c.clearedAt : m), null);
    const symptomHold = lastSymptomAt !== null && (clearedAt === null || clearedAt < lastSymptomAt);
    const loadDecision = decideLoadProgression(loadExposures, {
      repRange: [dose.repMin, dose.repMax], plannedSets: dose.sets, availableLoads: available.get(id) ?? [], symptomHold,
    });
    const stageDecision = decideStageGate(stageExposures, stage, card.doses[stage].repMin, { returning });
    return { exerciseId: id, stage, dose, load: loadDecision, loadUnit: loadExposures.at(-1)?.unit ?? null, stageGate: stageDecision, symptomHold };
  });
}

export function registerSessionRoutes(app: FastifyInstance, deps: { db: Db; now: () => Date; allowDemo?: boolean }) {
  const { db, now } = deps;

  async function buildSnapshot(uid: string, plan: typeof plans.$inferSelect, letter: "A" | "B", minimal = false, home = false): Promise<Snapshot> {
    const planSel = (await currentSelection(db, uid, plan, now(), deps.allowDemo === true)) as unknown as { sessions: Record<"A" | "B", { id: string; upgradeTo?: string }[]>; minimalSessions?: Record<"A" | "B", { id: string }[]>; startStage?: Stage };
    const [asm] = await db.select().from(assessments).where(eq(assessments.userId, uid)).orderBy(desc(assessments.version)).limit(1);
    const known = ((asm?.data as { knownMovements?: string[] } | undefined)?.knownMovements ?? []) as string[];
    // Si confirmó que ya hace dominadas sin asistencia, la ficha asistida se reemplaza por la normal desde esta sesión.
    const upgraded = (list: { id: string; upgradeTo?: string }[]) => list.map((e) => (e.upgradeTo && known.includes(e.upgradeTo) ? { id: e.upgradeTo } : e));
    // «No hay gimnasio»: la misma sesión, armada por el motor con el equipo de casa (con mancuernas; si no hay variante, con el propio peso).
    let homeSel: { sessions: Record<"A" | "B", { id: string }[]>; minimalSessions: Record<"A" | "B", { id: string }[]> } | null = null;
    if (home && asm) {
      const parsed = AssessmentSchema.safeParse(asm.data);
      if (parsed.success) for (const [place, eq] of [["home_dumbbells", HOME_DUMBBELLS_EQUIPMENT], ["home_none", HOME_NONE_EQUIPMENT]] as const) {
        const r = selectPlan({ ...parsed.data, place, equipment: [...eq] }, { allowDemo: deps.allowDemo === true, week: weekOfBase(plan.acceptedAt, now()), stageByExercise: await currentStages(db, uid) });
        if (r.status === "proposed") { homeSel = r; break; }
      }
    }
    const src = homeSel ?? planSel;
    const planned = minimal && src.minimalSessions ? upgraded(src.minimalSessions[letter]) : upgraded(src.sessions[letter]);
    const stages = await currentStages(db, uid); const targets = await currentLoadTargets(db, uid);
    return { exercises: planned.map(({ id }) => {
      const c = byId(id)!; const stage = stages[id] ?? planSel.startStage ?? "A0";
      return { id, version: c.version, name: c.name, stage, dose: minimal ? { ...c.doses[stage], sets: 1 } : c.doses[stage], restSeconds: c.restSeconds, ...((planned.find((p) => p.id === id) as { upgradeTo?: string } | undefined)?.upgradeTo ? { upgradeTo: (planned.find((p) => p.id === id) as { upgradeTo: string }).upgradeTo } : {}), ...(targets[id] ? { targetLoad: targets[id] } : {}) };
    }) };
  }

  app.post("/sessions", async (req, reply) => {
    const uid = req.userId!;
    const [open] = await db.select().from(workoutSessions).where(and(eq(workoutSessions.userId, uid), eq(workoutSessions.status, "in_progress"))).limit(1);
    if (open) return reply.code(200).send({ ...open, replayed: true }); // iniciar dos veces no duplica
    const [plan] = await db.select().from(plans).where(and(eq(plans.userId, uid), eq(plans.status, "accepted"))).limit(1);
    if (!plan) return reply.code(409).send({ error: "NO_ACCEPTED_PLAN" });
    // La secuencia A/B avanza con sesiones realmente realizadas (completas o parciales); no hay "deuda".
    const done = await db.select({ id: workoutSessions.id }).from(workoutSessions)
      .where(and(eq(workoutSessions.userId, uid), eq(workoutSessions.planId, plan.id), inArray(workoutSessions.status, ["completed", "partial"])));
    const letter: "A" | "B" = done.length % 2 === 0 ? "A" : "B";
    const body = (req.body ?? {}) as { minimal?: boolean; home?: boolean };
    const minimal = FLAGS.minimalSession && body.minimal === true; // versión de 15 minutos
    const snapshot = await buildSnapshot(uid, plan, letter, minimal, body.home === true);
    try {
      const [s] = await db.insert(workoutSessions).values({ userId: uid, planId: plan.id, letter, status: "in_progress", snapshot, startedAt: now() }).returning();
      await track(db, uid, "session_started", { letter }, `session_started:${s!.id}`);
      return reply.code(201).send({ ...s, replayed: false });
    } catch {
      const [again] = await db.select().from(workoutSessions).where(and(eq(workoutSessions.userId, uid), eq(workoutSessions.status, "in_progress"))).limit(1);
      if (again) return reply.code(200).send({ ...again, replayed: true });
      throw new Error("session insert failed");
    }
  });

  app.get("/sessions/current", async (req) => {
    const [s] = await db.select().from(workoutSessions).where(and(eq(workoutSessions.userId, req.userId!), eq(workoutSessions.status, "in_progress"))).limit(1);
    if (!s) return null;
    const sets = await db.select().from(setLogs).where(and(eq(setLogs.sessionId, s.id), eq(setLogs.userId, req.userId!)));
    return { ...s, sets };
  });

  app.get("/sessions", async (req) =>
    db.select().from(workoutSessions).where(eq(workoutSessions.userId, req.userId!)).orderBy(desc(workoutSessions.startedAt)).limit(100));

  const SetBody = z.object({
    exerciseId: z.string(), setIndex: z.number().int().min(0).max(9),
    reps: z.number().int().min(0).max(200).nullable().optional(),
    load: z.number().min(0).max(1000).nullable().optional(), unit: UnitEnum.nullable().optional(),
    equipmentId: z.string().max(40).nullable().optional(),
    effortMargin: z.boolean().nullable().optional(), controlOk: z.boolean().nullable().optional(),
    symptom: z.boolean().optional(),
  }).refine((b) => (b.load == null) === (b.unit == null), { message: "carga y unidad van juntas (10 kg por mancuerna ≠ 10 kg totales)" });

  app.put<{ Params: { id: string } }>("/sessions/:id/sets", async (req, reply) => {
    const uid = req.userId!;
    const [s] = await db.select().from(workoutSessions).where(and(eq(workoutSessions.id, req.params.id), eq(workoutSessions.userId, uid))).limit(1);
    if (!s) return reply.code(404).send({ error: "NOT_FOUND" });
    if (s.status !== "in_progress") return reply.code(409).send({ error: "SESSION_CLOSED" });
    const b = SetBody.parse(req.body);
    const ex = (s.snapshot as Snapshot).exercises.find((e) => e.id === b.exerciseId);
    if (!ex) return reply.code(400).send({ error: "EXERCISE_NOT_IN_SESSION" });
    const values = { sessionId: s.id, userId: uid, exerciseId: ex.id, exerciseVersion: ex.version, stage: ex.stage, setIndex: b.setIndex,
      equipmentId: b.equipmentId ?? null, reps: b.reps ?? null, load: b.load ?? null, unit: b.unit ?? null,
      effortMargin: b.effortMargin ?? null, controlOk: b.controlOk ?? null, symptom: b.symptom ?? false };
    await db.insert(setLogs).values(values).onConflictDoUpdate({ target: [setLogs.sessionId, setLogs.exerciseId, setLogs.setIndex], set: values });
    if (b.symptom) {
      await db.update(workoutSessions).set({ discomfort: true }).where(eq(workoutSessions.id, s.id));
      // Dolor/síntoma: detener y aplicar ruta; sin regresión como tratamiento (Doc 04 §6).
      return { ok: true, stop: true, code: "SYMPTOM_STOP" };
    }
    return { ok: true, stop: false };
  });

  const CloseBody = z.object({
    durationSeconds: z.number().int().min(0).max(6 * 3600),
    exercisesCompleted: z.number().int().min(0).max(20),
    effort: z.number().int().min(1).max(10).optional(),
    difficulty: z.enum(["easy", "adequate", "hard"]).optional(),
    discomfort: z.boolean().optional(),
  });
  app.post<{ Params: { id: string } }>("/sessions/:id/close", async (req, reply) => {
    const uid = req.userId!;
    const [s] = await db.select().from(workoutSessions).where(and(eq(workoutSessions.id, req.params.id), eq(workoutSessions.userId, uid))).limit(1);
    if (!s) return reply.code(404).send({ error: "NOT_FOUND" });
    if (s.status !== "in_progress") return reply.code(200).send({ ...s, replayed: true }); // reintento seguro
    const b = CloseBody.parse(req.body);
    const total = (s.snapshot as Snapshot).exercises.length;
    if (b.exercisesCompleted > total) return reply.code(400).send({ error: "TOO_MANY_EXERCISES" });
    // El servidor deriva el estado: saltar todo no completa una sesión.
    const status = b.exercisesCompleted === 0 ? "not_done" : b.exercisesCompleted === total ? "completed" : "partial";
    const [closed] = await db.update(workoutSessions).set({
      status, closedAt: now(), durationSeconds: b.durationSeconds, effort: b.effort ?? null, difficulty: b.difficulty ?? null,
      discomfort: (b.discomfort ?? false) || s.discomfort === true,
    }).where(eq(workoutSessions.id, s.id)).returning();
    await track(db, uid, "session_closed", { status }, `session_closed:${s.id}`);
    return reply.code(200).send({ ...closed, replayed: false, followUp: closed!.discomfort ? "REVIEW_DISCOMFORT" : null });
  });

  // Actividad realizada fuera de la app: estado propio, distinto de "no realizada" y sin avanzar A/B.
  app.post("/sessions/external", async (req, reply) => {
    const uid = req.userId!;
    const [plan] = await db.select().from(plans).where(and(eq(plans.userId, uid), eq(plans.status, "accepted"))).limit(1);
    if (!plan) return reply.code(409).send({ error: "NO_ACCEPTED_PLAN" });
    const [s] = await db.insert(workoutSessions).values({ userId: uid, planId: plan.id, letter: "A", status: "external",
      snapshot: { exercises: [] }, startedAt: now(), closedAt: now() }).returning();
    return reply.code(201).send(s);
  });

  app.put<{ Params: { exerciseId: string } }>("/loads/:exerciseId", async (req, reply) => {
    if (!byId(req.params.exerciseId)) return reply.code(404).send({ error: "NOT_FOUND" });
    const { loads } = z.object({ loads: z.array(z.number().positive().max(1000)).max(60) }).parse(req.body);
    await db.insert(userLoads).values({ userId: req.userId!, exerciseId: req.params.exerciseId, loads })
      .onConflictDoUpdate({ target: [userLoads.userId, userLoads.exerciseId], set: { loads } });
    return { ok: true };
  });

  app.get("/progression", async (req) => computeProgression(db, req.userId!, now(), deps.allowDemo === true));

  // La persona confirma que ya no tiene la molestia: solo entonces se levanta la suspensión de ese ejercicio.
  app.post<{ Params: { exerciseId: string } }>("/progression/:exerciseId/clear-symptom", async (req, reply) => {
    const uid = req.userId!;
    const cur = (await computeProgression(db, uid, now(), deps.allowDemo === true)).find((p) => p.exerciseId === req.params.exerciseId);
    if (!cur) return reply.code(404).send({ error: "NOT_FOUND" });
    if (!cur.symptomHold) return { ok: true, alreadyClear: true };
    await db.insert(symptomClearances).values({ userId: uid, exerciseId: cur.exerciseId, clearedAt: now() });
    return { ok: true, alreadyClear: false };
  });

  // Aceptar un cambio propuesto: se recalcula en el momento (si la base cambió, no se aplica) y es idempotente.
  const AcceptBody = z.discriminatedUnion("kind", [
    z.object({ kind: z.literal("stage"), wantsMoreDemand: z.literal(true) }),
    z.object({ kind: z.literal("load"), to: z.number().positive() }),
  ]);
  app.post<{ Params: { exerciseId: string } }>("/progression/:exerciseId/accept", async (req, reply) => {
    const uid = req.userId!; const key = req.headers["idempotency-key"];
    if (typeof key !== "string" || key.length < 8) return reply.code(400).send({ error: "IDEMPOTENCY_KEY_REQUIRED" });
    const body = AcceptBody.safeParse(req.body);
    if (!body.success) return reply.code(400).send({ error: "INVALID_INPUT" });
    return db.transaction(async (tx) => {
      const [prior] = await tx.select().from(acceptedChanges).where(and(eq(acceptedChanges.userId, uid), eq(acceptedChanges.idempotencyKey, key))).limit(1);
      if (prior) return reply.code(200).send({ ...prior, replayed: true });
      const cur = (await computeProgression(tx as unknown as Db, uid, now(), deps.allowDemo === true)).find((p) => p.exerciseId === req.params.exerciseId);
      if (!cur) return reply.code(404).send({ error: "NOT_FOUND" });
      let payload: unknown;
      if (body.data.kind === "stage") {
        if (cur.stageGate.action !== "propose") return reply.code(409).send({ error: "NOT_PROPOSED", code: cur.stageGate.code });
        payload = { from: cur.stage, to: cur.stageGate.code === "PROPOSE_I1" ? "I1" : "A1" };
      } else {
        if (cur.load.action !== "propose" || cur.load.to !== body.data.to) return reply.code(409).send({ error: "STALE_PROPOSAL", code: cur.load.code });
        const unit = cur.loadUnit; // la unidad sale de las exposiciones que originaron la propuesta (determinista)
        if (!unit) return reply.code(409).send({ error: "STALE_PROPOSAL", code: cur.load.code });
        payload = { from: cur.load.from, to: cur.load.to, unit };
      }
      const [row] = await tx.insert(acceptedChanges).values({ userId: uid, exerciseId: cur.exerciseId, kind: body.data.kind, payload, idempotencyKey: key }).returning();
      await track(tx as unknown as Db, uid, "change_accepted", { kind: body.data.kind }, `change:${row!.id}`);
      return reply.code(200).send({ ...row, replayed: false });
    });
  });
}
