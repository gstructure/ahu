import { beforeEach, describe, expect, it } from "vitest";
import { eq } from "drizzle-orm";
import { buildApp, type Mailer } from "../src/app.ts";
import { createTestDb, schema, type Db } from "../src/db.ts";
import { PROTECTION_RETENTION } from "../src/protection.ts";

let db: Db; let sent: Record<string, string>; let app: ReturnType<typeof mk>; let clock: Date;
const mk = () => buildApp({ db, mailer: { async sendLoginLink(e, t) { sent[e] = t; } } as Mailer, allowDemo: true, adminKey: "clave-del-responsable", now: () => clock });
const H = { "x-admin-key": "clave-del-responsable" };
const mkUser = async (id: string) => { await db.insert(schema.users).values({ id, email: `${id}@a.co` }); return id; };
beforeEach(async () => { db = await createTestDb(); sent = {}; clock = new Date("2026-12-07T15:00:00Z"); app = mk(); });

describe("v8.1 · /admin/protection: registro de accesos y retención", () => {
  it("cada acceso deja quién, cuándo y qué vio, sin texto de la persona", async () => {
    const uid = await mkUser("11111111-1111-4111-8111-111111111111");
    await db.insert(schema.protectionState).values({ userId: uid, mode: "support_only", reasonCode: "RESTRICTION", reasonLevel: "confirmed" });
    expect((await app.inject({ method: "GET", url: "/admin/protection", headers: H })).statusCode).toBe(200);
    const rows = await db.select().from(schema.adminAccessLog);
    expect(rows).toHaveLength(1);
    expect(rows[0]).toMatchObject({ actor: "responsable", action: "list" });
    expect(JSON.stringify(rows[0]!.saw)).toContain(uid);
    expect(JSON.stringify(rows[0])).not.toMatch(/texto|text"/);
    const acc = (await app.inject({ method: "GET", url: "/admin/protection/accesses", headers: H })).json() as { action: string }[];
    expect(acc.map((r) => r.action)).toEqual(expect.arrayContaining(["list", "accesses"]));
  });
  it("sin la clave no hay acceso ni fila", async () => {
    expect((await app.inject({ method: "GET", url: "/admin/protection" })).statusCode).toBe(404);
    expect(await db.select().from(schema.adminAccessLog)).toHaveLength(0);
  });
  it("resolver también queda registrado", async () => {
    const uid = await mkUser("22222222-2222-4222-8222-222222222222");
    await db.insert(schema.protectionState).values({ userId: uid, mode: "support_only", reasonCode: "RESTRICTION", reasonLevel: "ambiguous" });
    await app.inject({ method: "POST", url: `/admin/protection/${uid}/resolve`, headers: H });
    expect((await db.select().from(schema.adminAccessLog).where(eq(schema.adminAccessLog.action, "resolve")))).toHaveLength(1);
  });
  it("retención: borra accesos de más de 180 días y cambios de más de 365 de quien ya está en estándar; conserva el resto", async () => {
    const day = 86_400_000; const old = (d: number) => new Date(clock.getTime() - d * day);
    await db.insert(schema.adminAccessLog).values([{ at: old(PROTECTION_RETENTION.accessLogDays + 5), actor: "responsable", action: "list" }, { at: old(10), actor: "responsable", action: "list" }]);
    const std = await mkUser("33333333-3333-4333-8333-333333333333"), act = await mkUser("44444444-4444-4444-8444-444444444444");
    await db.insert(schema.protectionState).values([{ userId: std, mode: "standard" }, { userId: act, mode: "support_only", reasonCode: "X", reasonLevel: "confirmed" }]);
    const row = (u: string, d: number) => ({ userId: u, fromMode: "standard", toMode: "support_only", actor: "system", rulesVersion: "r", at: old(d) });
    await db.insert(schema.protectionLog).values([row(std, 400), row(std, 30), row(act, 400)]);
    await app.inject({ method: "GET", url: "/admin/protection", headers: H });
    expect((await db.select().from(schema.adminAccessLog)).filter((r) => r.action === "list")).toHaveLength(2); // el de 10 días y el recién hecho
    const logs = await db.select().from(schema.protectionLog);
    expect(logs).toHaveLength(2); expect(logs.some((l) => l.userId === std && l.at.getTime() < old(365).getTime())).toBe(false);
    expect(logs.some((l) => l.userId === act)).toBe(true);
  });
});
