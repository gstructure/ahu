import type { FastifyInstance } from "fastify";
import { asc, eq } from "drizzle-orm";
import { z } from "zod";
import { OFFER } from "@ahu/content";
import { effectsOf, offerEligibility } from "@ahu/engine";
import { schema, type Db } from "./db.ts";
import { getProtection } from "./protection.ts";
import { track } from "./telemetry.ts";

const { offerState, events, weeklyReviews } = schema;

/**
 * Registra la elegibilidad la PRIMERA vez que se cumple (Doc 01 §12): A = plato guardado + micro-reencuadre visto,
 * B = primera revisión completada; gana el que ocurra primero. Bajo D10 no se registra nada ni el motivo.
 */
export async function refreshOffer(db: Db, uid: string, now: Date): Promise<void> {
  if (effectsOf((await getProtection(db, uid)).mode).suppressPaywall) return;
  const [existing] = await db.select().from(offerState).where(eq(offerState.userId, uid)).limit(1);
  if (existing) return;
  const mine = await db.select({ name: events.name, at: events.createdAt }).from(events).where(eq(events.userId, uid)).orderBy(asc(events.createdAt));
  const first = (n: string) => mine.find((e) => e.name === n)?.at ?? null;
  const [rev] = await db.select({ at: weeklyReviews.completedAt }).from(weeklyReviews).where(eq(weeklyReviews.userId, uid)).orderBy(asc(weeklyReviews.completedAt)).limit(1);
  const e = offerEligibility({ plateSavedAt: first("plate_saved"), microViewedAt: first("micro_reframe_viewed"), reviewCompletedAt: rev?.at ?? null, suppressPaywall: false });
  if (!e.eligible || !e.origin || !e.at) return;
  await db.insert(offerState).values({ userId: uid, origin: e.origin, eligibleAt: e.at, updatedAt: now }).onConflictDoNothing();
  await track(db, uid, "offer_eligible", { origin: e.origin }, "offer_eligible:first");
}

export function registerOfferRoutes(app: FastifyInstance, deps: { db: Db; now: () => Date }) {
  const { db, now } = deps;
  const protectedUser = async (uid: string) => effectsOf((await getProtection(db, uid)).mode).suppressPaywall;
  const deny = (reply: { code: (n: number) => { send: (b: unknown) => unknown } }) => reply.code(403).send({ error: "NOT_AVAILABLE" });

  app.get("/offer", async (req) => {
    const uid = req.userId!;
    if (await protectedUser(uid)) return { eligible: false }; // sin motivo
    await refreshOffer(db, uid, now());
    const [o] = await db.select().from(offerState).where(eq(offerState.userId, uid)).limit(1);
    if (!o) return { eligible: false };
    return {
      eligible: true, origin: o.origin, price: { usd: OFFER.priceFor(uid), hypothesis: OFFER.hypothesis },
      /** Tarjeta automática: una sola exposición. Después, solo acceso voluntario desde Perfil. */
      auto: o.shownAt === null && o.outcome === null, outcome: o.outcome,
    };
  });
  app.post("/offer/viewed", async (req, reply) => {
    const uid = req.userId!; if (await protectedUser(uid)) return deny(reply);
    const [o] = await db.select().from(offerState).where(eq(offerState.userId, uid)).limit(1);
    if (!o) return reply.code(404).send({ error: "NOT_FOUND" });
    if (o.shownAt === null) await db.update(offerState).set({ shownAt: now(), updatedAt: now() }).where(eq(offerState.userId, uid));
    await track(db, uid, "offer_viewed", { price: String(OFFER.priceFor(uid)) as "4.99" | "9.99" | "14.99" }, "offer_viewed:first");
    return { ok: true };
  });
  app.post("/offer/interest", async (req, reply) => {
    const uid = req.userId!; if (await protectedUser(uid)) return deny(reply);
    const [o] = await db.select().from(offerState).where(eq(offerState.userId, uid)).limit(1);
    if (!o) return reply.code(404).send({ error: "NOT_FOUND" });
    await db.update(offerState).set({ outcome: "interest", shownAt: o.shownAt ?? now(), updatedAt: now() }).where(eq(offerState.userId, uid));
    await track(db, uid, "offer_interest_clicked", { price: String(OFFER.priceFor(uid)) as "4.99" | "9.99" | "14.99" }, "offer_interest_clicked:first");
    return { ok: true, charged: false };
  });
  app.post("/offer/dismiss", async (req, reply) => {
    const uid = req.userId!; if (await protectedUser(uid)) return deny(reply);
    const b = z.object({ reason: z.enum(["price", "not_now", "unclear", "other"]).optional() }).strict().parse(req.body ?? {});
    const [o] = await db.select().from(offerState).where(eq(offerState.userId, uid)).limit(1);
    if (!o) return reply.code(404).send({ error: "NOT_FOUND" });
    await db.update(offerState).set({ outcome: o.outcome ?? "dismissed", reason: b.reason ?? null, shownAt: o.shownAt ?? now(), updatedAt: now() }).where(eq(offerState.userId, uid));
    await track(db, uid, "offer_dismissed", b.reason ? { reason: b.reason } : {}, "offer_dismissed:first");
    return { ok: true };
  });
}
