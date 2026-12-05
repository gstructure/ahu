import { and, eq, inArray, like } from "drizzle-orm";
import { localDay } from "@ahu/engine";
import { schema, type Db } from "./db.ts";

/**
 * Los días con registro de una persona: una sesión hecha (completa, parcial o externa) o un «Hoy no, pero ya volví».
 * Con esto se miden los regresos y se decide si hoy toca la pantalla de regreso. No hay rachas.
 */
export async function recordDays(db: Db, uid: string): Promise<string[]> {
  const ss = await db.select({ at: schema.workoutSessions.startedAt }).from(schema.workoutSessions)
    .where(and(eq(schema.workoutSessions.userId, uid), inArray(schema.workoutSessions.status, ["completed", "partial", "external"])));
  const acks = await db.select({ key: schema.events.dedupeKey }).from(schema.events).where(and(eq(schema.events.userId, uid), eq(schema.events.name, "return_ack"), like(schema.events.dedupeKey, "return_ack:%")));
  const days = new Set<string>(ss.map((r) => localDay(r.at)));
  for (const a of acks) { const d = a.key?.slice("return_ack:".length); if (d && /^\d{4}-\d{2}-\d{2}$/.test(d)) days.add(d); }
  return [...days].sort();
}
