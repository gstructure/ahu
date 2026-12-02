import type { FastifyInstance } from "fastify";
import { and, eq, inArray } from "drizzle-orm";
import { z } from "zod";
import { FLAGS } from "@ahu/shared";
import { LIFE_EVENT_TYPES, countReturns, effectsOf, lifeAction, localDay } from "@ahu/engine";
import { schema, type Db } from "./db.ts";
import { getProtection } from "./protection.ts";
import { track } from "./telemetry.ts";

const { workoutSessions, weeklyReviews, priceSurvey } = schema;

export function registerLifeRoutes(app: FastifyInstance, deps: { db: Db; now: () => Date }) {
  const { db, now } = deps;

  /** «Se me complicó el día»: una salida de un toque. Solo cuenta el evento (enumeración); nada reductivo en ningún modo. */
  app.post("/life-events", async (req, reply) => {
    const b = z.object({ type: z.enum(LIFE_EVENT_TYPES as unknown as [string, ...string[]]) }).strict().safeParse(req.body);
    if (!b.success) return reply.code(400).send({ error: "INVALID_EVENT" });
    const uid = req.userId!; const type = b.data.type as (typeof LIFE_EVENT_TYPES)[number];
    const action = lifeAction(type, { minimalSessionEnabled: FLAGS.minimalSession, hasSessionToday: false });
    await track(db, uid, "life_event", { type }, `life_event:${type}:${localDay(now())}`);
    return { action };
  });

  /** «Tus regresos»: sesiones que llegan tras un hueco de 3 días o más. Sin rachas. */
  app.get("/returns", async (req) => {
    const rows = await db.select({ at: workoutSessions.startedAt, status: workoutSessions.status }).from(workoutSessions)
      .where(and(eq(workoutSessions.userId, req.userId!), inArray(workoutSessions.status, ["completed", "partial", "external"])));
    return { returns: countReturns(rows.map((r) => localDay(r.at))) };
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
