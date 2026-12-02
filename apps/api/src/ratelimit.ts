import { createHash } from "node:crypto";
import { lt, sql } from "drizzle-orm";
import { schema, type Db } from "./db.ts";

/**
 * Límite de peticiones por ventana fija, con contadores en Postgres.
 * Postgres (y no memoria) porque con varias tareas detrás del balanceador un límite en memoria se
 * multiplica por instancia y se pierde al reiniciar. Las claves se guardan hasheadas: ni el correo ni
 * la IP quedan en claro en la base.
 */
export interface Policy { limit: number; windowMs: number }

export const DEFAULT_POLICIES = {
  requestLinkEmail: { limit: 5, windowMs: 15 * 60_000 },
  requestLinkIp: { limit: 20, windowMs: 15 * 60_000 },
  verifyIp: { limit: 10, windowMs: 15 * 60_000 }, // frena adivinar enlaces
  protectionCheck: { limit: 30, windowMs: 60_000 }, // será la puerta del LLM en B2
  user: { limit: 400, windowMs: 60_000 }, // Hoy lanza varias consultas (plan, sesión, progresión, revisión, medidas, oferta)
  adminIp: { limit: 30, windowMs: 60_000 },
  nutritionCompute: { limit: 300, windowMs: 60_000 }, // el Constructor calcula en cada toque; es sin estado y barato
  coachTurn: { limit: 10, windowMs: 60_000 }, // protege el costo del modelo
  coachDaily: { limit: 60, windowMs: 24 * 3600_000 },
} as const satisfies Record<string, Policy>;
export type Policies = Record<keyof typeof DEFAULT_POLICIES, Policy>;

export interface Verdict { allowed: boolean; count: number; retryAfterSec: number }

const keyHash = (scope: string, raw: string) => createHash("sha256").update(`${scope}:${raw}`).digest("hex");

/** Cuenta una petición en la ventana vigente. El incremento es atómico (sin carreras entre tareas). */
export async function consume(db: Db, scope: string, raw: string, policy: Policy, now: Date): Promise<Verdict> {
  const t = now.getTime();
  const windowStart = new Date(Math.floor(t / policy.windowMs) * policy.windowMs);
  const [row] = await db.insert(schema.rateLimits)
    .values({ keyHash: keyHash(scope, raw), windowStart, count: 1 })
    .onConflictDoUpdate({ target: [schema.rateLimits.keyHash, schema.rateLimits.windowStart], set: { count: sql`${schema.rateLimits.count} + 1` } })
    .returning({ count: schema.rateLimits.count });
  const count = row!.count;
  // Limpieza oportunista de ventanas viejas (las ventanas duran minutos; se conserva un día).
  if (count === 1 && Math.random() < 0.02)
    await db.delete(schema.rateLimits).where(lt(schema.rateLimits.windowStart, new Date(t - 24 * 3600_000))).catch(() => undefined);
  const retryAfterSec = Math.max(1, Math.ceil((windowStart.getTime() + policy.windowMs - t) / 1000));
  return { allowed: count <= policy.limit, count, retryAfterSec };
}
