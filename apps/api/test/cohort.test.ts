import { beforeEach, describe, expect, it } from "vitest";
import { eq } from "drizzle-orm";
import { buildApp, type Mailer } from "../src/app.ts";
import { createTestDb, schema, type Db } from "../src/db.ts";

const COMPLETE = {
  ageYears: 34, pregnancyOrPostpartum: "no", concerningSymptoms: "no", knownConditionOrProfessionalRestriction: "no",
  currentPain: "no", pastInjuryStatus: "none", experience: "none", place: "home_dumbbells", whoCooks: "me",
  equipment: ["dumbbells", "adjustable_bench", "stable_support", "seat_with_back", "floor_space"], daysPerWeek: 3, minutes: 30,
};
const KEY = "clave-del-responsable";
let db: Db; let sent: Record<string, string>; let clock: Date; let app: ReturnType<typeof mk>;
const mk = (adminKey: string | null = KEY) => buildApp({ db, mailer: { async sendLoginLink(e, t) { sent[e] = t; } } as Mailer, allowDemo: true, now: () => clock, reviewAnyDay: true, ...(adminKey ? { adminKey } : {}) });
const at = (day: string) => { clock = new Date(`${day}T12:00:00Z`); };
async function login(email: string) {
  await app.inject({ method: "POST", url: "/auth/request-link", payload: { email } });
  return (await app.inject({ method: "POST", url: "/auth/verify", payload: { token: sent[email] } })).json().token as string;
}
const user = (t: string, method: "GET" | "POST" | "PUT" | "DELETE", url: string, payload?: unknown, headers: Record<string, string> = {}) =>
  app.inject({ method, url, payload: payload as object, headers: { authorization: `Bearer ${t}`, ...headers } });
const admin = (method: "GET" | "POST" | "DELETE", url: string, payload?: unknown, key = KEY) =>
  app.inject({ method, url, payload: payload as object, headers: { "x-admin-key": key } });
const invite = (emails: string[], cohort?: string) => admin("POST", "/admin/invitations", { emails, ...(cohort ? { cohort } : {}) });
async function onboard(email: string) {
  const t = await login(email);
  await db.update(schema.authSessions).set({ expiresAt: new Date("2030-01-01") });
  await user(t, "PUT", "/assessment", COMPLETE);
  const p = (await user(t, "POST", "/plan/propose")).json();
  await user(t, "POST", `/plan/${p.id}/accept`, { consentTextVersion: "aviso-1.0", accepted: true }, { "idempotency-key": `plan-${email}-0001` });
  return t;
}

beforeEach(async () => { db = await createTestDb(); sent = {}; at("2026-11-30"); app = mk(); });

describe("administración protegida por clave", () => {
  it("sin clave configurada o con clave errónea, /admin responde 404", async () => {
    expect((await admin("GET", "/admin/overview", undefined, "otra-clave-larga-123")).statusCode).toBe(404);
    const off = mk(null);
    expect((await off.inject({ method: "GET", url: "/admin/overview", headers: { "x-admin-key": KEY } })).statusCode).toBe(404);
    expect((await app.inject({ method: "GET", url: "/admin/alfa" })).statusCode).toBe(404);
  });
});

describe("invitaciones y cohorte", () => {
  it("invitar es idempotente, normaliza el correo y deja etiqueta de cohorte", async () => {
    expect((await invite(["Ana@Mail.co", "ana@mail.co", "luis@mail.co"], "alfa-1")).json()).toEqual({ added: 2, alreadyInvited: 0 });
    expect((await invite(["ana@mail.co", "nuevo@mail.co"])).json()).toEqual({ added: 1, alreadyInvited: 1 });
    const o = (await admin("GET", "/admin/overview")).json();
    expect(o.map((x: { email: string }) => x.email).sort()).toEqual(["ana@mail.co", "luis@mail.co", "nuevo@mail.co"]);
    expect(o.find((x: { email: string }) => x.email === "ana@mail.co")).toMatchObject({ cohort: "alfa-1", entered: false, steps: null });
  });
  it("valida los correos y el tamaño del lote", async () => {
    expect((await invite(["no-es-correo"])).statusCode).toBe(400);
    expect((await invite(Array.from({ length: 51 }, (_, i) => `u${i}@mail.co`))).statusCode).toBe(400);
  });
  it("el panel muestra por persona qué pasos hizo (sí/no), sin contenidos", async () => {
    await invite(["a@a.co"], "alfa-1"); await onboard("a@a.co");
    const row = (await admin("GET", "/admin/overview")).json()[0];
    expect(row).toMatchObject({ entered: true, steps: { planAccepted: true, plateSaved: false, reviewDone: false, goalSet: false } });
    expect(JSON.stringify(row)).not.toMatch(/kg|weight|waist|peso|cintura|text/i);
  });
  it("revocar impide nuevos accesos y cierra las sesiones, pero NO borra los datos", async () => {
    await invite(["a@a.co"]); const t = await onboard("a@a.co");
    expect((await user(t, "GET", "/plan")).statusCode).toBe(200);
    expect((await admin("DELETE", "/admin/invitations/a%40a.co")).json()).toEqual({ revoked: true });
    expect((await user(t, "GET", "/plan")).statusCode).toBe(401);
    expect((await app.inject({ method: "POST", url: "/auth/request-link", payload: { email: "a@a.co" } })).statusCode).toBe(202); // respuesta uniforme
    expect(Object.keys(sent).filter((e) => e === "a@a.co")).toHaveLength(1); // no se envió un segundo enlace
    expect(await db.select().from(schema.assessments)).toHaveLength(1);
    expect((await admin("DELETE", "/admin/invitations/nadie%40a.co")).statusCode).toBe(404);
  });
});

describe("soporte sin texto libre", () => {
  it("el reporte solo admite opciones cerradas; rechaza cualquier campo extra", async () => {
    await invite(["a@a.co"]); const t = await onboard("a@a.co");
    expect((await user(t, "POST", "/support/report", { category: "not_loading", screen: "today" })).statusCode).toBe(201);
    expect((await user(t, "POST", "/support/report", { category: "inventada", screen: "today" })).statusCode).toBe(400);
    expect((await user(t, "POST", "/support/report", { category: "other", screen: "today", text: "me duele el cuerpo" })).statusCode).toBe(400);
    expect(await db.select().from(schema.issueReports)).toHaveLength(1);
  });
  it("«me sentí incómodo/a» devuelve la ayuda inmediata con enlaces tel:", async () => {
    await invite(["a@a.co"]); const t = await onboard("a@a.co");
    const r = (await user(t, "POST", "/support/report", { category: "uncomfortable", screen: "coach", canContact: true })).json();
    expect(r.resources.map((x: { tel: string }) => x.tel)).toEqual(["tel:171", "tel:+593997196911", "tel:911", "tel:1800335486"]);
    expect(r.disclaimer).toMatch(/no sustituye/i);
  });
  it("tope de 5 reportes por hora", async () => {
    await invite(["a@a.co"]); const t = await onboard("a@a.co");
    for (let i = 0; i < 5; i++) expect((await user(t, "POST", "/support/report", { category: "other", screen: "other" })).statusCode).toBe(201);
    expect((await user(t, "POST", "/support/report", { category: "other", screen: "other" })).statusCode).toBe(429);
    at("2026-11-30"); clock = new Date(clock.getTime() + 3700_000);
    expect((await user(t, "POST", "/support/report", { category: "other", screen: "other" })).statusCode).toBe(201);
  });
  it("el responsable ve el correo solo si la persona dijo que se le puede escribir; puede cerrar el reporte; la telemetría no lleva identidad", async () => {
    await invite(["a@a.co", "b@b.co"]); const a = await onboard("a@a.co"); const b = await onboard("b@b.co");
    await user(a, "POST", "/support/report", { category: "login", screen: "other", canContact: true });
    await user(b, "POST", "/support/report", { category: "text_unclear", screen: "food" });
    const rs = (await admin("GET", "/admin/reports?status=open")).json();
    expect(rs).toHaveLength(2);
    expect(rs.find((r: { category: string }) => r.category === "login").contact).toBe("a@a.co");
    expect(rs.find((r: { category: string }) => r.category === "text_unclear").contact).toBeUndefined();
    expect((await admin("POST", `/admin/reports/${rs[0].id}/close`)).json()).toEqual({ closed: true });
    expect((await admin("GET", "/admin/reports?status=open")).json()).toHaveLength(1);
    const ev = (await db.select().from(schema.events)).filter((e) => e.name === "issue_reported");
    expect(ev.map((e) => e.props).sort((x, y) => JSON.stringify(x).localeCompare(JSON.stringify(y)))).toEqual([{ category: "login" }, { category: "text_unclear" }]);
  });
});

describe("métricas del Alfa: numerador y denominador siempre juntos", () => {
  it("cohorte de tres personas a lo largo de dos semanas simuladas", async () => {
    await invite(["a@a.co", "b@b.co", "c@c.co"], "alfa-1");
    const ta = await onboard("a@a.co"); const tb = await onboard("b@b.co"); // c no entra
    for (const e of ["a@a.co", "b@b.co"]) await db.update(schema.users).set({ createdAt: clock }).where(eq(schema.users.email, e));
    at("2026-12-06"); // domingo: A y B pueden revisar; solo A cierra
    await user(ta, "POST", "/weekly/complete", { weekStart: "2026-11-30", weekend: "skip", next: "keep_all" }, { "idempotency-key": "review-a-0001" });
    let m = (await admin("GET", "/admin/alfa")).json();
    expect(m.invited).toBe(3);
    expect(m.entered).toMatchObject({ numerator: 2, denominator: 3 });
    expect(m.planAccepted).toMatchObject({ numerator: 2, denominator: 2 });
    expect(m.weeklyReview).toMatchObject({ numerator: 1, denominator: 2 });
    expect(m.returnNextWeek).toMatchObject({ numerator: 0, denominator: 0 }); // la semana siguiente aún no termina
    expect(m.label).toMatch(/no miden eficacia clínica/);
    // Semana siguiente: A vuelve (guarda un plato) y la semana termina.
    at("2026-12-10");
    await user(ta, "POST", "/plates", { selection: { dishId: "encebollado", size: "M", beverage: { status: "none" }, meal: null } }, { "idempotency-key": "plate-a-0001" });
    at("2026-12-15");
    m = (await admin("GET", "/admin/alfa")).json();
    expect(m.returnNextWeek).toMatchObject({ numerator: 1, denominator: 1 });
    expect(m.firstPlateSaved).toMatchObject({ numerator: 1, denominator: 2 });
    void tb;
  });
  it("app instalada: los tres eventos son cerrados, sin datos, y se cuentan sin duplicar", async () => {
    await invite(["a@a.co", "b@b.co"]); const ta = await onboard("a@a.co"); const tb = await onboard("b@b.co");
    at("2026-12-07");
    for (const n of ["install_prompt_shown", "install_prompt_shown", "install_accepted", "app_opened_standalone", "app_opened_standalone"]) expect((await user(ta, "POST", "/events", { name: n })).statusCode).toBe(200);
    expect((await user(tb, "POST", "/events", { name: "app_opened_standalone" })).statusCode).toBe(200);
    expect((await user(ta, "POST", "/events", { name: "install_accepted", texto: "libre" })).statusCode).toBe(400); // sin campos extra
    at("2026-12-08"); await user(ta, "POST", "/events", { name: "app_opened_standalone" }); // otro día = otra apertura
    const m = (await admin("GET", "/admin/alfa")).json();
    expect(m.install).toEqual({ promptShown: 1, accepted: 1, standaloneOpens: 3, standalonePeople: 2 });
  });
  it("la salida no contiene texto de personas ni valores corporales", async () => {
    await invite(["a@a.co"]); const t = await onboard("a@a.co");
    await user(t, "PUT", "/body/baseline", { weightKg: 90 });
    const dump = JSON.stringify((await admin("GET", "/admin/alfa")).json());
    expect(dump).not.toMatch(/a@a\.co|90|weightKg|waist/i);
  });
  it("la oferta se cuenta por embudo con denominador de cada etapa", async () => {
    await invite(["a@a.co"]); const t = await onboard("a@a.co");
    at("2026-12-06");
    await user(t, "POST", "/weekly/complete", { weekStart: "2026-11-30", weekend: "skip", next: "keep_all" }, { "idempotency-key": "review-a-0001" });
    await user(t, "POST", "/offer/viewed");
    let m = (await admin("GET", "/admin/alfa")).json();
    expect(m.offer.viewed).toMatchObject({ numerator: 1, denominator: 1 }); expect(m.offer.interested).toMatchObject({ numerator: 0, denominator: 1 });
    await user(t, "POST", "/offer/interest");
    m = (await admin("GET", "/admin/alfa")).json();
    expect(m.offer.interested).toMatchObject({ numerator: 1, denominator: 1 }); expect(m.offer.byOrigin).toEqual({ A: 0, B: 1 });
  });
});

describe("v6 · los tres números del lunes (/admin)", () => {
  it("semana 2, regreso y paso flexible: conteos con su definición, sin datos personales", async () => {
    await invite(["a@a.co", "b@a.co", "c@a.co", "d@a.co"]);
    const toks: Record<string, string> = {};
    for (const e of ["a@a.co", "b@a.co", "c@a.co", "d@a.co"]) toks[e] = await onboard(e);
    const uid = async (email: string) => (await db.select().from(schema.users).where(eq(schema.users.email, email)))[0]!.id;
    const plan = async (id: string) => (await db.select().from(schema.plans).where(eq(schema.plans.userId, id)))[0]!.id;
    const sess = async (email: string, day: string) => { const id = await uid(email); await db.insert(schema.workoutSessions).values({ userId: id, planId: await plan(id), letter: "A", status: "completed", snapshot: {}, startedAt: new Date(`${day}T17:00:00Z`) }); };
    const accepted = async (email: string, day: string) => { await db.update(schema.events).set({ createdAt: new Date(`${day}T12:00:00Z`) }).where(eq(schema.events.userId, await uid(email))); };
    // a y b aceptaron hace 10 y 9 días; solo a entrenó entre el día 7 y el 13
    await accepted("a@a.co", "2026-11-20"); await sess("a@a.co", "2026-11-28");
    await accepted("b@a.co", "2026-11-21");
    // c volvió tras un hueco; d no
    await accepted("c@a.co", "2026-10-01"); await accepted("d@a.co", "2026-10-01");
    await sess("c@a.co", "2026-11-01"); await sess("c@a.co", "2026-11-08"); await sess("d@a.co", "2026-11-01");
    expect((await user(toks["c@a.co"]!, "POST", "/events", { name: "comeback_viewed" })).statusCode).toBe(200);
    const bev = async (email: string, kind: string, day: string) => db.insert(schema.behaviorEvents).values({ userId: await uid(email), kind, day, weekday: 6, daypart: "tarde", dedupeKey: `${kind}::${day}` });
    await bev("a@a.co", "short_or_home", "2026-11-29"); await bev("b@a.co", "rest", "2026-11-29");
    const w = (await admin("GET", "/admin/alfa")).json().weekly3;
    expect(w.week2).toMatchObject({ numerator: 1, denominator: 2 });
    expect(w.comeback.returned).toMatchObject({ numerator: 1, denominator: 2 });
    expect(w.comeback.sawScreen).toMatchObject({ numerator: 1, denominator: 2 });
    expect(w.comeback.sawScreenAndReturned).toMatchObject({ numerator: 1, denominator: 1 });
    expect(w.flexibleStep).toMatchObject({ numerator: 1, denominator: 2 });
    expect(JSON.stringify(w)).not.toMatch(/@a\.co|2026-11/); // conteos: ni correos ni fechas de nadie
  });
});

