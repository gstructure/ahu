import type { FastifyInstance } from "fastify";
import { and, eq, inArray } from "drizzle-orm";
import { z } from "zod";
import { FLAGS, EXPERIMENTS, EXPERIMENT_LABEL, EXPERIMENT_RESULTS, type Experiment } from "@ahu/shared";
import { LIFE_EVENT_TYPES, addDays, comebackDue, countReturns, effectsOf, lifeAction, localDay, weekStartOf } from "@ahu/engine";
import { schema, type Db } from "./db.ts";
import { getProtection } from "./protection.ts";
import { track } from "./telemetry.ts";
import { recordDays } from "./records.ts";
import { todayState } from "./today.ts";
import { recordBehavior } from "./behavior.ts";

const { workoutSessions, weeklyReviews, priceSurvey, weeklyExperiments } = schema;

export function registerLifeRoutes(app: FastifyInstance, deps: { db: Db; now: () => Date }) {
  const { db, now } = deps;

  /** «Se me complicó el día»: una salida de un toque. Solo cuenta el evento (enumeración); nada reductivo en ningún modo. */
  app.post("/life-events", async (req, reply) => {
    const b = z.object({ type: z.enum(LIFE_EVENT_TYPES as unknown as [string, ...string[]]) }).strict().safeParse(req.body);
    if (!b.success) return reply.code(400).send({ error: "INVALID_EVENT" });
    const uid = req.userId!; const type = b.data.type as (typeof LIFE_EVENT_TYPES)[number];
    const action = lifeAction(type, { minimalSessionEnabled: FLAGS.minimalSession, hasSessionToday: false });
    await track(db, uid, "life_event", { type }, `life_event:${type}:${localDay(now())}`);
    if (type === "descanso") await recordBehavior(db, uid, "rest", now());
    if (type === "calle") await recordBehavior(db, uid, "off_plan_plate", now(), { reason: "comio_fuera" });
    if (type === "social") await recordBehavior(db, uid, "off_plan_plate", now(), { reason: "plan_social" });
    return { action };
  });

  /**
   * Domingo funcional: «¿qué cambias?». El experimento elegido en la revisión rige la semana que empieza (lista cerrada, uno por semana);
   * el de la semana en curso se cierra con su resultado en la revisión siguiente. Nada de texto libre.
   */
  const label = (e: string | undefined) => (e ? EXPERIMENT_LABEL[e as Experiment] ?? null : null);
  app.get("/experiment", async (req) => {
    const ws = weekStartOf(localDay(now()));
    const rows = await db.select().from(weeklyExperiments).where(and(eq(weeklyExperiments.userId, req.userId!), inArray(weeklyExperiments.weekStart, [ws, addDays(ws, 7)])));
    const cur = rows.find((r) => r.weekStart === ws); const nxt = rows.find((r) => r.weekStart === addDays(ws, 7));
    return {
      options: EXPERIMENTS.map((id) => ({ id, label: EXPERIMENT_LABEL[id] })),
      current: cur ? { id: cur.experiment, label: label(cur.experiment), result: cur.result } : null,
      next: nxt ? { id: nxt.experiment, label: label(nxt.experiment) } : null,
    };
  });
  app.put("/experiment", async (req, reply) => {
    const b = z.object({ experiment: z.enum(EXPERIMENTS) }).strict().safeParse(req.body);
    if (!b.success) return reply.code(400).send({ error: "INVALID_EXPERIMENT" });
    const weekStart = addDays(weekStartOf(localDay(now())), 7);
    await db.insert(weeklyExperiments).values({ userId: req.userId!, weekStart, experiment: b.data.experiment })
      .onConflictDoUpdate({ target: [weeklyExperiments.userId, weeklyExperiments.weekStart], set: { experiment: b.data.experiment, result: null } });
    return { next: { id: b.data.experiment, label: EXPERIMENT_LABEL[b.data.experiment] } };
  });
  app.put("/experiment/result", async (req, reply) => {
    const b = z.object({ result: z.enum(EXPERIMENT_RESULTS) }).strict().safeParse(req.body);
    if (!b.success) return reply.code(400).send({ error: "INVALID_RESULT" });
    const ws = weekStartOf(localDay(now()));
    const r = await db.update(weeklyExperiments).set({ result: b.data.result }).where(and(eq(weeklyExperiments.userId, req.userId!), eq(weeklyExperiments.weekStart, ws))).returning({ id: weeklyExperiments.id });
    if (!r.length) return reply.code(404).send({ error: "NO_EXPERIMENT" });
    return { ok: true };
  });

  /** «Tus regresos»: registros que llegan tras un hueco de 3 días o más (una sesión o «Hoy no, pero ya volví»). Sin rachas. */
  app.get("/returns", async (req) => ({ returns: countReturns(await recordDays(db, req.userId!)) }));

  /** Dos hechos de Hoy que solo el servidor conoce (los «ya volví» y los registros de la semana): ¿es un regreso? y ¿hay una sesión atrasada? */
  app.get("/today/facts", async (req) => {
    const s = await todayState(db, req.userId!, now());
    return { comeback: s.input.comeback === true, overdue: s.overdue };
  });

  /** «Hoy no, pero ya volví»: cuenta como regreso (evento y piedra) sin pedir nada más. Solo si hoy de verdad es un regreso. */
  app.post("/return/ack", async (req, reply) => {
    const uid = req.userId!; const today = localDay(now());
    const [already] = await db.select({ id: schema.events.id }).from(schema.events).where(and(eq(schema.events.userId, uid), eq(schema.events.dedupeKey, `return_ack:${today}`))).limit(1);
    if (already) return { ok: true }; // doble toque: ya cuenta
    if (!comebackDue(today, await recordDays(db, uid))) return reply.code(409).send({ error: "NOT_A_RETURN" });
    await track(db, uid, "return_ack", {}, `return_ack:${today}`);
    await recordBehavior(db, uid, "return", now());
    return { ok: true };
  });

  // ---- Encuesta de precio (Van Westendorp): después de cerrar la primera revisión; una vez; nunca bajo protección ----
  const available = async (uid: string) => {
    if (effectsOf((await getProtection(db, uid)).mode).suppressPaywall) return false;
    const [rev] = await db.select({ id: weeklyReviews.id }).from(weeklyReviews).where(eq(weeklyReviews.userId, uid)).limit(1);
    const [done] = await db.select({ id: priceSurvey.id }).from(priceSurvey).where(eq(priceSurvey.userId, uid)).limit(1);
    return !!rev && !done;
  };
  app.get("/price-survey", async (req) => ({ available: await available(req.userId!) }));
  const Money = z.number().min(0).max(100).optional();
  const Body = z.object({ tooCheap: Money, cheap: Money, expensive: Money, tooExpensive: Money, skip: z.boolean().optional() }).strict();
  app.post("/price-survey", async (req, reply) => {
    const uid = req.userId!;
    if (!(await available(uid))) return reply.code(409).send({ error: "NOT_AVAILABLE" });
    const b = Body.safeParse(req.body);
    if (!b.success) return reply.code(400).send({ error: "INVALID_SURVEY" });
    const d = b.data; const skipped = d.skip === true;
    // Si hay varias respuestas, deben ir de menor a mayor (muy barato < barato < caro < muy caro).
    const given = [d.tooCheap, d.cheap, d.expensive, d.tooExpensive].filter((x): x is number => x !== undefined);
    if (!skipped && given.some((v, i) => i > 0 && v < given[i - 1]!)) return reply.code(400).send({ error: "ORDER", message: "Los precios van de menor a mayor: muy barato, barato, caro y muy caro." });
    const f = (v: number | undefined) => (skipped || v === undefined ? null : v.toFixed(2));
    await db.insert(priceSurvey).values({ userId: uid, tooCheap: f(d.tooCheap), cheap: f(d.cheap), expensive: f(d.expensive), tooExpensive: f(d.tooExpensive), skipped: skipped || given.length === 0 });
    await track(db, uid, "price_survey_answered", { skipped: skipped || given.length === 0 }, "price_survey_answered");
    return { ok: true };
  });
}
