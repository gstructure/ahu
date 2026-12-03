import { beforeEach, describe, expect, it } from "vitest";
import { eq } from "drizzle-orm";
import { buildApp, type Mailer } from "../src/app.ts";
import { createTestDb, schema, type Db } from "../src/db.ts";

const COMPLETE = {
  ageYears: 34, pregnancyOrPostpartum: "no", concerningSymptoms: "no",
  knownConditionOrProfessionalRestriction: "no", currentPain: "no", pastInjuryStatus: "none",
  experience: "none", place: "home_dumbbells",
  equipment: ["dumbbells", "adjustable_bench", "stable_support", "seat_with_back", "floor_space"],
  daysPerWeek: 3, minutes: 30,
};

let db: Db;
let sent: Record<string, string>;
let app: ReturnType<typeof buildApp>;

async function login(email: string): Promise<string> {
  await db.insert(schema.invitations).values({ email }).onConflictDoNothing();
  await app.inject({ method: "POST", url: "/auth/request-link", payload: { email } });
  const v = await app.inject({ method: "POST", url: "/auth/verify", payload: { token: sent[email] } });
  return v.json().token as string;
}
const call = (token: string, method: "GET" | "POST" | "PUT", url: string, payload?: unknown, headers: Record<string, string> = {}) =>
  app.inject({ method, url, payload: payload as object, headers: { authorization: `Bearer ${token}`, ...headers } });

beforeEach(async () => {
  db = await createTestDb();
  sent = {};
  const mailer: Mailer = { async sendLoginLink(e, t) { sent[e] = t; } };
  app = buildApp({ db, mailer, allowDemo: true });
});

describe("acceso privado", () => {
  it("no invitado: respuesta uniforme y sin enlace", async () => {
    const r = await app.inject({ method: "POST", url: "/auth/request-link", payload: { email: "x@y.co" } });
    expect(r.statusCode).toBe(202); expect(sent["x@y.co"]).toBeUndefined();
  });
  it("el enlace sirve una sola vez", async () => {
    await db.insert(schema.invitations).values({ email: "a@a.co" });
    await app.inject({ method: "POST", url: "/auth/request-link", payload: { email: "a@a.co" } });
    const ok = await app.inject({ method: "POST", url: "/auth/verify", payload: { token: sent["a@a.co"] } });
    const again = await app.inject({ method: "POST", url: "/auth/verify", payload: { token: sent["a@a.co"] } });
    expect(ok.statusCode).toBe(200); expect(again.statusCode).toBe(401);
  });
  it("rutas protegidas exigen sesión", async () => {
    expect((await app.inject({ method: "GET", url: "/me" })).statusCode).toBe(401);
  });
});

describe("evaluación y propuesta", () => {
  it("INT04: borrador recuperable y sin versiones duplicadas", async () => {
    const t = await login("a@a.co");
    await call(t, "PUT", "/assessment", { ageYears: 34 });
    const same = await call(t, "PUT", "/assessment", { ageYears: 34 });
    expect(same.json().changed).toBe(false);
    await call(t, "PUT", "/assessment", { minutes: 30 });
    const got = (await call(t, "GET", "/assessment")).json();
    expect(got.version).toBe(2); expect(got.data).toMatchObject({ ageYears: 34, minutes: 30 });
  });
  it("evaluación incompleta => propuesta retenida (E2), no aceptable", async () => {
    const t = await login("a@a.co");
    await call(t, "PUT", "/assessment", { ageYears: 34 });
    const p = (await call(t, "POST", "/plan/propose")).json();
    expect(p).toMatchObject({ status: "held", route: "E2" });
    const acc = await call(t, "POST", `/plan/${p.id}/accept`, { consentTextVersion: "aviso-1.0", accepted: true }, { "idempotency-key": "key-12345678" });
    expect(acc.statusCode).toBe(409); // INT14: el aviso no desbloquea
  });
  it("evaluación completa => propuesta con ejercicios", async () => {
    const t = await login("a@a.co");
    await call(t, "PUT", "/assessment", COMPLETE);
    const p = (await call(t, "POST", "/plan/propose")).json();
    expect(p.status).toBe("proposed"); expect(p.selection.sessions.A.length).toBeGreaterThan(0);
  });
});

describe("aceptación", () => {
  async function proposed() {
    const t = await login("a@a.co");
    await call(t, "PUT", "/assessment", COMPLETE);
    const p = (await call(t, "POST", "/plan/propose")).json();
    return { t, p };
  }
  it("exige consentimiento explícito y clave de idempotencia", async () => {
    const { t, p } = await proposed();
    expect((await call(t, "POST", `/plan/${p.id}/accept`, { accepted: false }, { "idempotency-key": "key-12345678" })).statusCode).toBe(400);
    expect((await call(t, "POST", `/plan/${p.id}/accept`, { consentTextVersion: "aviso-1.0", accepted: true })).statusCode).toBe(400);
  });
  it("INT05: reintento con la misma clave produce un solo cambio", async () => {
    const { t, p } = await proposed();
    const body = { consentTextVersion: "aviso-1.0", accepted: true as const };
    const h = { "idempotency-key": "key-12345678" };
    const r1 = await call(t, "POST", `/plan/${p.id}/accept`, body, h);
    const r2 = await call(t, "POST", `/plan/${p.id}/accept`, body, h);
    expect(r1.json()).toMatchObject({ status: "accepted", replayed: false });
    expect(r2.json()).toMatchObject({ status: "accepted", replayed: true });
    expect(await db.select().from(schema.consents)).toHaveLength(1);
    expect(await db.select().from(schema.planAcceptances)).toHaveLength(1);
  });
  it("v5: una versión vieja del aviso se rechaza y el texto vigente viene de /consent-text", async () => {
    const { t, p } = await proposed();
    const r = await call(t, "POST", `/plan/${p.id}/accept`, { consentTextVersion: "v0", accepted: true }, { "idempotency-key": "key-12345678" });
    expect(r.statusCode).toBe(409);
    expect(r.json()).toMatchObject({ error: "CONSENT_VERSION_MISMATCH", currentVersion: "aviso-1.0" });
    const c = (await call(t, "GET", "/consent-text")).json();
    expect(c.version).toBe("aviso-1.0"); expect(c.text.length).toBeGreaterThan(2);
  });
  it("v5: los días elegidos se validan, se guardan y los devuelve GET /plan", async () => {
    const { t, p } = await proposed();
    const need = (p.selection.calendarPattern as unknown[]).length;
    const h = { "idempotency-key": "key-12345678" };
    const bad = await call(t, "POST", `/plan/${p.id}/accept`, { consentTextVersion: "aviso-1.0", accepted: true, trainingDays: [1, 1] }, h);
    expect(bad.statusCode).toBe(400);
    expect((await call(t, "POST", `/plan/${p.id}/accept`, { consentTextVersion: "aviso-1.0", accepted: true, trainingDays: [0, 1, 2, 3, 4, 5].slice(0, need + 1) }, h)).json()).toMatchObject({ error: "TRAINING_DAYS_MISMATCH" });
    const days = [1, 3, 5, 6].slice(0, need);
    const ok = await call(t, "POST", `/plan/${p.id}/accept`, { consentTextVersion: "aviso-1.0", accepted: true, trainingDays: days }, h);
    expect(ok.json()).toMatchObject({ status: "accepted", trainingDays: days });
    expect((await call(t, "GET", "/plan")).json()).toMatchObject({ status: "accepted", trainingDays: days });
  });
  it("v5: el puente «semana lista» se ve una sola vez", async () => {
    const { t } = await proposed();
    expect((await call(t, "GET", "/first-week")).json()).toEqual({ seen: false });
    await call(t, "POST", "/first-week/seen"); await call(t, "POST", "/first-week/seen");
    expect((await call(t, "GET", "/first-week")).json()).toEqual({ seen: true });
  });
  it("INT06: si la evaluación cambió, la propuesta se revalida (STALE)", async () => {
    const { t, p } = await proposed();
    await call(t, "PUT", "/assessment", { minutes: 20 });
    const r = await call(t, "POST", `/plan/${p.id}/accept`, { consentTextVersion: "aviso-1.0", accepted: true }, { "idempotency-key": "key-87654321" });
    expect(r.statusCode).toBe(409); expect(r.json().error).toBe("STALE_PROPOSAL");
    const [row] = await db.select().from(schema.plans).where(eq(schema.plans.id, p.id));
    expect(row!.status).toBe("proposed"); // plan intacto
  });
});

describe("aislamiento (INT10)", () => {
  it("el usuario B no puede ver ni aceptar el plan de A", async () => {
    const a = await login("a@a.co"); const b = await login("b@b.co");
    await call(a, "PUT", "/assessment", COMPLETE);
    const p = (await call(a, "POST", "/plan/propose")).json();
    expect((await call(b, "GET", "/plan")).json()).toBeNull();
    expect((await call(b, "GET", "/assessment")).json()).toEqual({ version: 0, data: {} });
    const r = await call(b, "POST", `/plan/${p.id}/accept`, { consentTextVersion: "aviso-1.0", accepted: true }, { "idempotency-key": "key-12345678" });
    expect(r.statusCode).toBe(404);
  });
});
