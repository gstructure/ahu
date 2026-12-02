import type { FastifyInstance } from "fastify";
import { eq, getTableName, is } from "drizzle-orm";
import { PgTable } from "drizzle-orm/pg-core";
import { z } from "zod";
import { schema, type Db } from "./db.ts";

/**
 * Privacidad (LOPDP, Ecuador): la persona puede descargar todo lo suyo y borrar su cuenta.
 * Se recorren TODAS las tablas con `userId` (las que se agreguen después entran solas). El borrado es real, no una marca.
 */
const SECRET_TABLES = new Set(["login_tokens", "auth_sessions"]); // hashes de acceso: no se exportan (sí se borran)
const userTables = () => (Object.values(schema) as unknown[]).filter((t): t is PgTable => is(t as never, PgTable) && "userId" in (t as Record<string, unknown>) && getTableName(t as PgTable) !== "users");

export async function exportUserData(db: Db, uid: string, now: Date): Promise<Record<string, unknown>> {
  const out: Record<string, unknown> = {};
  const [u] = await db.select().from(schema.users).where(eq(schema.users.id, uid)).limit(1);
  for (const t of userTables()) {
    const name = getTableName(t);
    if (SECRET_TABLES.has(name)) continue;
    out[name] = await db.select().from(t as never).where(eq((t as unknown as { userId: never }).userId, uid));
  }
  return { generatedAt: now.toISOString(), note: "Todo lo que Ahú guarda de ti. Los accesos (enlaces e inicios de sesión) no se incluyen.", account: u ? { id: u.id, email: u.email, createdAt: u.createdAt } : null, data: out };
}

export async function deleteUserAccount(db: Db, uid: string): Promise<void> {
  const [u] = await db.select().from(schema.users).where(eq(schema.users.id, uid)).limit(1);
  await db.transaction(async (tx) => {
    // Las tablas se vacían en el orden que permitan las llaves foráneas (p. ej. planes antes que evaluaciones): se reintenta lo que
    // falle con un punto de guardado hasta que no quede nada; así las tablas nuevas entran solas sin mantener un orden a mano.
    let pending = userTables();
    for (let pass = 0; pass < 8 && pending.length; pass++) {
      const next: PgTable[] = [];
      for (const t of pending) {
        try { await (tx as Db).transaction(async (sp) => { await (sp as Db).delete(t as never).where(eq((t as unknown as { userId: never }).userId, uid)); }); }
        catch { next.push(t); }
      }
      if (next.length === pending.length) throw new Error("No se pudo borrar la cuenta: dependencias circulares");
      pending = next;
    }
    if (u) await (tx as Db).delete(schema.invitations).where(eq(schema.invitations.email, u.email));
    await (tx as Db).delete(schema.users).where(eq(schema.users.id, uid));
  });
}

export function registerPrivacyRoutes(app: FastifyInstance, deps: { db: Db; now: () => Date }) {
  const { db, now } = deps;
  app.get("/me/export", async (req, reply) => {
    const data = await exportUserData(db, req.userId!, now());
    reply.header("content-disposition", 'attachment; filename="mis-datos-ahu.json"');
    return data;
  });
  app.delete("/me", async (req, reply) => {
    const b = z.object({ confirm: z.literal("BORRAR") }).strict().safeParse(req.body);
    if (!b.success) return reply.code(400).send({ error: "CONFIRMATION_REQUIRED" });
    await deleteUserAccount(db, req.userId!);
    return { ok: true };
  });
}
