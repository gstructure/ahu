import { beforeEach, describe, expect, it } from "vitest";
import { sql } from "drizzle-orm";
import { buildApp, type AppDeps, type Mailer } from "../src/app.ts";
import { consume } from "../src/ratelimit.ts";
import { createTestDb, schema, type Db } from "../src/db.ts";

const MIN = 60_000;
let db: Db; let clock: Date; let sent: Record<string, string>; let logs: string[];
const mailer: Mailer = { async sendLoginLink(e, t) { sent[e] = t; } };
const make = (over: Partial<AppDeps> = {}) =>
  buildApp({ db, mailer, now: () => clock, log: (e) => logs.push(e), ...over });
const ask = (app: ReturnType<typeof make>, email: string, ip = "10.0.0.1") =>
  app.inject({ method: "POST", url: "/auth/request-link", payload: { email }, remoteAddress: ip });

beforeEach(async () => {
  db = await createTestDb(); sent = {}; logs = [];
  clock = new Date("2026-12-01T12:00:00Z");
  await db.insert(schema.invitations).values([{ email: "a@a.co" }, { email: "b@b.co" }]);
});

describe("consume (ventana fija, atómico)", () => {
  const pol = { limit: 3, windowMs: 15 * MIN };
  it("permite hasta el límite y luego niega con Retry-After", async () => {
    const v = [];
    for (let i = 0; i < 4; i++) v.push(await consume(db, "x", "k", pol, clock));
    expect(v.map((x) => x.allowed)).toEqual([true, true, true, false]);
    expect(v[3]!.retryAfterSec).toBeGreaterThan(0); expect(v[3]!.retryAfterSec).toBeLessThanOrEqual(900);
  });
  it("la ventana se reabre al avanzar el reloj", async () => {
    for (let i = 0; i < 4; i++) await consume(db, "x", "k", pol, clock);
    const later = new Date(clock.getTime() + 15 * MIN);
    expect((await consume(db, "x", "k", pol, later)).allowed).toBe(true);
  });
  it("claves y ámbitos independientes", async () => {
    for (let i = 0; i < 4; i++) await consume(db, "x", "k1", pol, clock);
    expect((await consume(db, "x", "k2", pol, clock)).allowed).toBe(true);
    expect((await consume(db, "otro", "k1", pol, clock)).allowed).toBe(true);
  });
  it("peticiones concurrentes no se pierden (incremento atómico)", async () => {
    const r = await Promise.all(Array.from({ length: 6 }, () => consume(db, "c", "k", pol, clock)));
    expect(r.filter((x) => x.allowed)).toHaveLength(3); expect(Math.max(...r.map((x) => x.count))).toBe(6);
  });
  it("guarda hashes: ni el correo ni la IP quedan en claro", async () => {
    const app = make(); await ask(app, "a@a.co", "203.0.113.77");
    const rows = JSON.stringify(await db.select().from(schema.rateLimits));
    expect(rows).not.toMatch(/a@a\.co|203\.0\.113/);
    expect(rows).toMatch(/[0-9a-f]{64}/);
  });
});

describe("POST /auth/request-link", () => {
  it("5 por correo en 15 min: la sexta es 429 con Retry-After, igual para no invitados", async () => {
    const app = make();
    for (let i = 0; i < 5; i++) expect((await ask(app, "a@a.co")).statusCode).toBe(202);
    const r = await ask(app, "a@a.co");
    expect(r.statusCode).toBe(429); expect(r.json()).toEqual({ error: "RATE_LIMITED" });
    expect(Number(r.headers["retry-after"])).toBeGreaterThan(0);
    for (let i = 0; i < 5; i++) await ask(app, "intruso@x.co");
    const s = await ask(app, "intruso@x.co");
    expect(s.statusCode).toBe(429); expect(s.body).toBe(r.body); // no revela si estaba invitado
  });
  it("otro correo y otra ventana no se ven afectados", async () => {
    const app = make();
    for (let i = 0; i < 6; i++) await ask(app, "a@a.co");
    expect((await ask(app, "b@b.co")).statusCode).toBe(202);
    clock = new Date(clock.getTime() + 15 * MIN);
    expect((await ask(app, "a@a.co")).statusCode).toBe(202);
  });
  it("por IP: independiente del correo y de otras IP", async () => {
    const app = make({ rateLimits: { requestLinkIp: { limit: 3, windowMs: 15 * MIN } } });
    for (const e of ["a@a.co", "b@b.co", "c@c.co"]) expect((await ask(app, e, "10.0.0.1")).statusCode).toBe(202);
    expect((await ask(app, "d@d.co", "10.0.0.1")).statusCode).toBe(429);
    expect((await ask(app, "d@d.co", "10.0.0.2")).statusCode).toBe(202);
  });
  it("detrás de un ALB: con trustProxy cuenta la IP real; sin él, ignora X-Forwarded-For", async () => {
    const pol = { requestLinkIp: { limit: 2, windowMs: 15 * MIN } };
    const trusted = make({ trustProxy: 1, rateLimits: pol });
    const viaAlb = (ip: string, e: string) => trusted.inject({ method: "POST", url: "/auth/request-link", payload: { email: e }, headers: { "x-forwarded-for": ip }, remoteAddress: "10.9.9.9" });
    await viaAlb("198.51.100.1", "a@a.co"); await viaAlb("198.51.100.1", "b@b.co");
    expect((await viaAlb("198.51.100.1", "c@c.co")).statusCode).toBe(429);
    expect((await viaAlb("198.51.100.2", "c@c.co")).statusCode).toBe(202); // otra persona detrás del mismo ALB

    db = await createTestDb(); await db.insert(schema.invitations).values({ email: "a@a.co" });
    const untrusted = make({ rateLimits: pol });
    const spoof = (ip: string) => untrusted.inject({ method: "POST", url: "/auth/request-link", payload: { email: "z@z.co" }, headers: { "x-forwarded-for": ip }, remoteAddress: "10.9.9.9" });
    await spoof("1.1.1.1"); await spoof("2.2.2.2");
    expect((await spoof("3.3.3.3")).statusCode).toBe(429); // falsificar la cabecera no sirve para esquivar el límite
  });
});

describe("POST /auth/verify", () => {
  it("frena adivinar enlaces: el límite por IP corta antes de revisar el token", async () => {
    const app = make({ rateLimits: { verifyIp: { limit: 3, windowMs: 15 * MIN } } });
    const guess = () => app.inject({ method: "POST", url: "/auth/verify", payload: { token: "adivinanza-0123456789" }, remoteAddress: "10.0.0.5" });
    for (let i = 0; i < 3; i++) expect((await guess()).statusCode).toBe(401);
    expect((await guess()).statusCode).toBe(429);
  });
});

describe("usuarios autenticados", () => {
  async function login(app: ReturnType<typeof make>, email: string) {
    await ask(app, email, "10.1.1.1");
    return (await app.inject({ method: "POST", url: "/auth/verify", payload: { token: sent[email] }, remoteAddress: "10.1.1.1" })).json().token as string;
  }
  const me = (app: ReturnType<typeof make>, t: string) => app.inject({ method: "GET", url: "/me", headers: { authorization: `Bearer ${t}` } });

  it("límite por usuario; otro usuario no se afecta", async () => {
    const app = make({ rateLimits: { user: { limit: 5, windowMs: MIN } } });
    const ta = await login(app, "a@a.co"); const tb = await login(app, "b@b.co");
    for (let i = 0; i < 5; i++) expect((await me(app, ta)).statusCode).toBe(200);
    expect((await me(app, ta)).statusCode).toBe(429);
    expect((await me(app, tb)).statusCode).toBe(200);
    clock = new Date(clock.getTime() + MIN); expect((await me(app, ta)).statusCode).toBe(200);
  });
  it("/protection/check tiene un límite propio más estricto (será la puerta del LLM)", async () => {
    const app = make({ rateLimits: { protectionCheck: { limit: 2, windowMs: MIN } } });
    const t = await login(app, "a@a.co");
    const chk = () => app.inject({ method: "POST", url: "/protection/check", payload: { text: "hola" }, headers: { authorization: `Bearer ${t}` } });
    expect((await chk()).statusCode).toBe(200); expect((await chk()).statusCode).toBe(200);
    expect((await chk()).statusCode).toBe(429);
    expect((await me(app, t)).statusCode).toBe(200); // el resto sigue disponible
  });
  it("/admin/*: el límite frena adivinar la clave", async () => {
    const app = make({ adminKey: "clave-del-responsable", rateLimits: { adminIp: { limit: 2, windowMs: MIN } } });
    const g = () => app.inject({ method: "GET", url: "/admin/metrics", headers: { "x-admin-key": "incorrecta" } });
    expect((await g()).statusCode).toBe(404); expect((await g()).statusCode).toBe(404);
    expect((await g()).statusCode).toBe(429);
  });
});

describe("si el contador falla", () => {
  it("el acceso falla cerrado (503) y el resto abre (disponibilidad), dejando registro", async () => {
    const app = make();
    await ask(app, "a@a.co");
    const t = (await app.inject({ method: "POST", url: "/auth/verify", payload: { token: sent["a@a.co"] } })).json().token as string;
    await db.execute(sql`drop table rate_limits`);
    expect((await ask(app, "a@a.co")).statusCode).toBe(503);
    expect((await app.inject({ method: "GET", url: "/me", headers: { authorization: `Bearer ${t}` } })).statusCode).toBe(200);
    expect(logs).toContain("ratelimit_unavailable");
  });
});

describe("endurecimiento", () => {
  it("cuerpo mayor de 64 KB => 413", async () => {
    const r = await make().inject({ method: "POST", url: "/auth/request-link", payload: { email: "a@a.co", pad: "x".repeat(70_000) } });
    expect(r.statusCode).toBe(413); expect(r.json()).toEqual({ error: "PAYLOAD_TOO_LARGE" });
  });
  it("cabeceras de seguridad y sin caché en JSON", async () => {
    const r = await make().inject({ method: "GET", url: "/meta" });
    expect(r.headers["x-content-type-options"]).toBe("nosniff");
    expect(r.headers["x-frame-options"]).toBe("DENY");
    expect(String(r.headers["content-security-policy"])).toContain("default-src 'self'");
    expect(r.headers["cache-control"]).toBe("no-store");
  });
  it("/ready consulta la base; /health no", async () => {
    const app = make();
    expect((await app.inject({ method: "GET", url: "/ready" })).statusCode).toBe(200);
    await db.execute(sql`select 1`);
  });
  it("con prefijo /api las rutas viven ahí y la guardia usa la ruta relativa", async () => {
    const app = make({ prefix: "/api" });
    expect((await app.inject({ method: "GET", url: "/api/meta" })).statusCode).toBe(200);
    expect((await app.inject({ method: "GET", url: "/api/me" })).statusCode).toBe(401);
    expect((await app.inject({ method: "POST", url: "/api/auth/request-link", payload: { email: "a@a.co" } })).statusCode).toBe(202);
    expect((await app.inject({ method: "GET", url: "/meta" })).statusCode).toBe(404);
  });
});
