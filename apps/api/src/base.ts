import type { FastifyInstance } from "fastify";
import { and, asc, eq, inArray, isNotNull, like } from "drizzle-orm";
import { addDays, countReturns, daysBetween, localDay } from "@ahu/engine";
import { schema, type Db } from "./db.ts";
import { track } from "./telemetry.ts";
import { recordDays } from "./records.ts";

const { planAcceptances, workoutSessions, beliefMap, weeklyReviews, events, behaviorEvents } = schema;

export const BASE_STONES = 8;

/** Cuándo ocurrió el primer regreso: el primer registro tras un hueco de 3 días vacíos o más. */
function firstReturnAt(days: readonly string[]): string | null {
  for (let i = 1; i < days.length; i++) if (daysBetween(days[i - 1]!, days[i]!) - 1 >= 3) return `${days[i]}T17:00:00.000Z`;
  return null;
}

/** «Tu base»: ocho piedras reales, cada una con el hecho que la ganó. Sin puntos ni rachas; nada de comida ni de cuerpo (sirve igual bajo D10). */
export async function baseStones(db: Db, uid: string) {
  const done = await db.select({ at: workoutSessions.startedAt }).from(workoutSessions)
    .where(and(eq(workoutSessions.userId, uid), inArray(workoutSessions.status, ["completed", "partial", "external"]))).orderBy(asc(workoutSessions.startedAt));
  const [acc] = await db.select({ at: planAcceptances.createdAt }).from(planAcceptances).where(eq(planAcceptances.userId, uid)).orderBy(asc(planAcceptances.createdAt)).limit(1);
  const rec = await recordDays(db, uid);
  const ret = countReturns(rec);
  const [dec] = await db.select({ at: beliefMap.decidedAt }).from(beliefMap).where(and(eq(beliefMap.userId, uid), isNotNull(beliefMap.decisionOption))).orderBy(asc(beliefMap.decidedAt)).limit(1);
  const [myth] = await db.select({ at: beliefMap.resolvedAt }).from(beliefMap).where(and(eq(beliefMap.userId, uid), like(beliefMap.cardId, "myth_%"), isNotNull(beliefMap.resolvedAt))).orderBy(asc(beliefMap.resolvedAt)).limit(1);
  // «Un día difícil cuidado»: solo tras «Hoy no puedo así» y una conducta real — la versión corta o la de casa ese mismo día, o volver al día siguiente.
  // El día sale de la clave del evento (`life_event:<tipo>:<día>`), que se escribe con el reloj de la app.
  const lifeDays = new Set((await db.select({ k: events.dedupeKey }).from(events).where(and(eq(events.userId, uid), eq(events.name, "life_event")))).map((e) => e.k?.split(":").pop() ?? "").filter(Boolean));
  const conducts = await db.select({ at: behaviorEvents.createdAt, kind: behaviorEvents.kind, day: behaviorEvents.day }).from(behaviorEvents)
    .where(and(eq(behaviorEvents.userId, uid), inArray(behaviorEvents.kind, ["short_or_home", "return"]))).orderBy(asc(behaviorEvents.createdAt));
  const hard = conducts.find((b) => (b.kind === "short_or_home" && lifeDays.has(b.day)) || (b.kind === "return" && lifeDays.has(addDays(b.day, -1))));
  const [rev] = await db.select({ at: weeklyReviews.completedAt }).from(weeklyReviews).where(eq(weeklyReviews.userId, uid)).orderBy(asc(weeklyReviews.completedAt)).limit(1);
  const iso = (d: Date | null | undefined) => (d ? d.toISOString() : null);
  return [
    { id: "semana", label: "Tu primera semana", how: "Se gana al aceptar tu primera semana de entrenamiento.", because: "Aceptaste tu primera semana de entrenamiento.", at: iso(acc?.at) },
    { id: "entreno", label: "Tu primer entreno", how: "Se gana con tu primer entreno, completo o parcial.", because: "Hiciste tu primer entreno.", at: iso(done[0]?.at) },
    { id: "tres", label: "Tres entrenos", how: "Se gana al llegar a tres entrenos. No importa en cuánto tiempo.", because: "Llegaste a tres entrenos.", at: iso(done[2]?.at) },
    { id: "regreso", label: "Un regreso", how: "Se gana cuando vuelves después de tres días o más: entrenando o diciendo «hoy no, pero ya volví». Volver también cuenta.", because: "Volviste después de unos días.", at: ret > 0 ? firstReturnAt(rec) : null },
    { id: "decision", label: "Una decisión", how: "Se gana al elegir una opción en una decisión de «Aprender» (por ejemplo, cómo entrenar).", because: "Tomaste una decisión en «Aprender».", at: iso(dec?.at) },
    { id: "mito", label: "Un mito resuelto", how: "Se gana al terminar de leer un mito en «Aprender».", because: "Resolviste un mito en «Aprender».", at: iso(myth?.at) },
    { id: "dia_dificil", label: "Un día difícil cuidado", how: "Llega cuando, en un día complicado, haces la versión corta o la de casa en vez de nada.", because: "En un día complicado hiciste la versión corta o la de casa.", at: iso(hard?.at) },
    { id: "revision", label: "Tu primera revisión", how: "Se gana al cerrar tu primera revisión de la semana.", because: "Cerraste tu primera revisión de la semana.", at: iso(rev?.at) },
  ];
}

export function registerBaseRoutes(app: FastifyInstance, deps: { db: Db; now: () => Date }) {
  const { db } = deps;
  const celebrated = async (uid: string) => !!(await db.select({ id: events.id }).from(events).where(and(eq(events.userId, uid), eq(events.name, "base_celebrated"))).limit(1))[0];

  app.get("/base", async (req) => {
    const uid = req.userId!; const stones = await baseStones(db, uid);
    const earned = stones.filter((s) => s.at).length;
    return { total: BASE_STONES, earned, stones, complete: earned >= BASE_STONES, celebrated: await celebrated(uid) };
  });
  // El «¡Ahú!» se muestra una sola vez por persona, y el servidor lo recuerda (no el navegador).
  app.post("/base/celebrated", async (req, reply) => {
    const uid = req.userId!; const earned = (await baseStones(db, uid)).filter((s) => s.at).length;
    if (earned < BASE_STONES) return reply.code(409).send({ error: "BASE_INCOMPLETE" });
    const first = !(await celebrated(uid));
    if (first) await track(db, uid, "base_celebrated", {}, "base_celebrated:first");
    return { celebrated: true, first };
  });
}
