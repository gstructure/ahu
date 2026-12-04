import { beforeEach, describe, expect, it } from "vitest";
import { eq } from "drizzle-orm";
import { buildApp, type Mailer } from "../src/app.ts";
import { loadConfig } from "../src/config.ts";
import { createTestDb, schema, type Db } from "../src/db.ts";

const COMPLETE = {
  ageYears: 34, pregnancyOrPostpartum: "no", concerningSymptoms: "no", knownConditionOrProfessionalRestriction: "no",
  currentPain: "no", pastInjuryStatus: "none", experience: "none", place: "home_dumbbells", whoCooks: "me",
  equipment: ["dumbbells", "adjustable_bench", "stable_support", "seat_with_back", "floor_space"], daysPerWeek: 3, minutes: 30,
};
let db: Db; let sent: Record<string, string>; let clock: Date; let app: ReturnType<typeof mk>;
const mk = () => buildApp({ db, mailer: { async sendLoginLink(e, t) { sent[e] = t; } } as Mailer, allowDemo: true, now: () => clock, adminKey: "clave-del-responsable" });
type App = ReturnType<typeof mk>;
const at = (iso: string) => { clock = new Date(iso); };
// Hora local de Guayaquil = UTC−5: las 12:00Z son las 07:00 locales del mismo día.
const LOCAL = (day: string) => `${day}T12:00:00Z`;

async function login(a: App, email: string) {
  await db.insert(schema.invitations).values({ email }).onConflictDoNothing();
  await a.inject({ method: "POST", url: "/auth/request-link", payload: { email } });
  return (await a.inject({ method: "POST", url: "/auth/verify", payload: { token: sent[email] } })).json().token as string;
}
const call = (a: App, t: string, method: "GET" | "POST" | "PUT" | "DELETE", url: string, payload?: unknown, headers: Record<string, string> = {}) =>
  a.inject({ method, url, payload: payload as object, headers: { authorization: `Bearer ${t}`, ...headers } });

/** Alta el lunes 2026-11-30, plan aceptado de 3 días. */
async function ready(email = "a@a.co", assessment: object = COMPLETE) {
  at(LOCAL("2026-11-30"));
  const t = await login(app, email);
  await db.update(schema.users).set({ createdAt: clock }).where(eq(schema.users.email, email));
  await call(app, t, "PUT", "/assessment", assessment);
  const p = (await call(app, t, "POST", "/plan/propose")).json();
  await call(app, t, "POST", `/plan/${p.id}/accept`, { consentTextVersion: "aviso-1.0", accepted: true }, { "idempotency-key": `plan-${email}-0001` });
  return t;
}
const uidOf = async (email: string) => (await db.select().from(schema.users).where(eq(schema.users.email, email)))[0]!.id;
async function addSession(email: string, day: string, status: "completed" | "partial" | "not_done" | "external") {
  const uid = await uidOf(email);
  const [plan] = await db.select().from(schema.plans).where(eq(schema.plans.userId, uid));
  const d = new Date(LOCAL(day));
  await db.insert(schema.workoutSessions).values({ userId: uid, planId: plan!.id, letter: "A", status, snapshot: { exercises: [] }, startedAt: d, closedAt: d });
}
const savePlate = (t: string, key: string) => call(app, t, "POST", "/plates", { selection: { dishId: "encebollado", size: "M", beverage: { status: "none" }, meal: null } }, { "idempotency-key": key });
const complete = (t: string, key: string, over: Record<string, unknown> = {}) =>
  call(app, t, "POST", "/weekly/complete", { weekStart: "2026-11-30", weekend: "skip", next: "keep_all", ...over }, { "idempotency-key": key });

beforeEach(async () => { db = await createTestDb(); sent = {}; app = mk(); });

describe("revisión dominical: dos semanas simuladas", () => {
  it("lunes a sábado no hay revisión; el domingo se abre con hechos y huecos «sin dato»", async () => {
    const t = await ready();
    at(LOCAL("2026-12-02")); expect((await call(app, t, "GET", "/weekly/current")).json().window.state).toBe("not_yet");
    await addSession("a@a.co", "2026-12-01", "completed"); await addSession("a@a.co", "2026-12-03", "partial");
    at(LOCAL("2026-12-05")); await savePlate(t, "plate-key-0001");
    at(LOCAL("2026-12-06"));
    const r = (await call(app, t, "GET", "/weekly/current")).json();
    expect(r.window).toMatchObject({ state: "open", short: false, observedDays: 7 });
    expect(r.summary.sessions).toMatchObject({ planned: 3, completed: 1, partial: 1, unknown: 1 });
    expect(r.summary.plates).toMatchObject({ saved: 1, eaten: 0, savedNotConfirmed: 1, partial: true });
    expect(r.summary.days.filter((d: { plateRecorded: boolean }) => !d.plateRecorded)).toHaveLength(6); // desconocidos, no cero
    expect(JSON.stringify(r.summary)).not.toMatch(/kcal/);
  });

  it("semana 1 → semana 2: la revisión es idempotente, el historial no se reescribe al cambiar el plan, y el feedback sale de hechos", async () => {
    const t = await ready();
    await addSession("a@a.co", "2026-12-01", "completed");
    at(LOCAL("2026-12-06"));
    const c1 = await complete(t, "review-key-0001", { measure: { kind: "baseline", values: { weightKg: 92.8, waistCm: 90 } } });
    expect(c1.statusCode).toBe(201);
    expect(c1.json().review.feedback).toMatch(/punto de partida/);
    const replay = await complete(t, "review-key-0001"); expect(replay.statusCode).toBe(200); expect(replay.json().replayed).toBe(true);
    expect((await complete(t, "review-key-0002")).statusCode).toBe(409); // misma semana, otra clave
    at(LOCAL("2026-12-07")); expect((await call(app, t, "GET", "/weekly/current")).json().window.state).toBe("done");

    // Semana 2: tres sesiones, bajó peso y cintura; la persona ajusta a 2 días.
    for (const d of ["2026-12-08", "2026-12-10", "2026-12-12"]) await addSession("a@a.co", d, "completed");
    at(LOCAL("2026-12-13"));
    const c2 = await call(app, t, "POST", "/weekly/complete", {
      weekStart: "2026-12-07", weekend: "changed", next: "change_plan", availability: { daysPerWeek: 2 },
      measure: { kind: "checkin", values: { weightKg: 92.0, waistCm: 89 } },
    }, { "idempotency-key": "review-key-0003" });
    expect(c2.statusCode).toBe(201);
    const r2 = c2.json().review;
    expect(r2.summary.sessions).toMatchObject({ planned: 3, completed: 3, unknown: 0 }); // el plan vigente DURANTE la semana
    expect(r2.progress.sinceStart).toEqual({ weightKg: -0.8, waistCm: -1 });
    expect(r2.feedback).toMatch(/se nota en tus medidas/); // escenario A
    expect(r2.feedback).toMatch(/-0,8 kg/);
    expect(r2.feedback).not.toMatch(/falla|mal|culp|compens(a|e)r? (el|con)/i);

    const hist = (await call(app, t, "GET", "/weekly/history")).json();
    expect(hist).toHaveLength(2);
    expect(hist[1].summary.sessions.planned).toBe(3); // la semana 1 sigue igual después del cambio de plan
    const plans = await db.select().from(schema.plans).where(eq(schema.plans.userId, await uidOf("a@a.co")));
    expect(plans.filter((p) => p.status === "superseded" && p.supersededAt)).not.toHaveLength(0);
    const asm = await db.select().from(schema.assessments).where(eq(schema.assessments.userId, await uidOf("a@a.co")));
    expect(Math.max(...asm.map((a) => a.version))).toBe(2); expect(asm.at(-1)!.data).toMatchObject({ daysPerWeek: 2 });
  });

  it("primer periodo corto: llegar un jueves muestra solo los días observados y no inventa previstas", async () => {
    at(LOCAL("2026-12-03")); const t = await login(app, "b@b.co");
    await db.update(schema.users).set({ createdAt: clock }).where(eq(schema.users.email, "b@b.co"));
    await call(app, t, "PUT", "/assessment", COMPLETE);
    const p = (await call(app, t, "POST", "/plan/propose")).json();
    await call(app, t, "POST", `/plan/${p.id}/accept`, { consentTextVersion: "aviso-1.0", accepted: true }, { "idempotency-key": "plan-b-0001" });
    at(LOCAL("2026-12-06"));
    const r = (await call(app, t, "GET", "/weekly/current")).json();
    expect(r.window).toMatchObject({ state: "open", short: true, observedDays: 4 });
    expect(r.summary.days).toHaveLength(4);
    expect(r.summary.sessions).toMatchObject({ planned: null, plannedNote: "short_period", unknown: null });
  });

  it("completar antes de que se abra, o una semana ajena: 409; ajustar con un plan sin catálogo: 409 sin cambiar nada", async () => {
    const t = await ready(); at(LOCAL("2026-12-03"));
    expect((await complete(t, "review-key-0001")).statusCode).toBe(409);
    at(LOCAL("2026-12-06"));
    expect((await complete(t, "review-key-0002", { weekStart: "2026-11-23" })).statusCode).toBe(409);
    expect((await complete(t, "review-key-0003", { next: "change_plan" })).statusCode).toBe(400); // pide días o minutos
    expect(await db.select().from(schema.weeklyReviews)).toHaveLength(0);
  });
});

describe("medidas: el punto de partida se sabe aun con la semana cerrada", () => {
  it("measures.hasBaseline viene del servidor: sigue siendo cierto después de cerrar (ahí `progress` viene vacío)", async () => {
    const t = await ready(); at(LOCAL("2026-12-06"));
    expect((await call(app, t, "GET", "/weekly/current")).json().measures.hasBaseline).toBe(false);
    await call(app, t, "PUT", "/body/baseline", { weightKg: 92.8 });
    expect((await complete(t, "review-key-0001")).statusCode).toBe(201);
    const r = (await call(app, t, "GET", "/weekly/current")).json();
    expect(r.window.state).toBe("done"); expect(r.progress).toBeNull(); expect(r.measures.hasBaseline).toBe(true);
  });
});

describe("medidas y «Desde tu inicio»", () => {
  it("sin línea base el check-in se rechaza; la línea base es única y editable; hay un check-in por semana", async () => {
    const t = await ready(); at(LOCAL("2026-12-02"));
    expect((await call(app, t, "POST", "/body/checkin", { weightKg: 91 })).statusCode).toBe(409);
    expect((await call(app, t, "PUT", "/body/baseline", { weightKg: 92.8 })).statusCode).toBe(200);
    const b = (await call(app, t, "PUT", "/body/baseline", { weightKg: 92.8, waistCm: 90 })).json();
    expect(b.baseline).toMatchObject({ weightKg: 92.8, waistCm: 90 }); expect(b.hasBaseline).toBe(true);
    at(LOCAL("2026-12-09")); await call(app, t, "POST", "/body/checkin", { weightKg: 91.5 });
    at(LOCAL("2026-12-11")); const c = (await call(app, t, "POST", "/body/checkin", { weightKg: 91.0, waistCm: 88.5 })).json();
    expect(c.checkinCount).toBe(1); // mismo lunes: se actualiza
    expect(c.sinceStart).toEqual({ weightKg: -1.8, waistCm: -1.5 });
    expect(c.history.map((h: { kind: string }) => h.kind)).toEqual(["checkin", "baseline"]);
    expect(await db.select().from(schema.bodyMeasures)).toHaveLength(2);
  });
  it("valida rangos y exige al menos peso o cintura", async () => {
    const t = await ready();
    expect((await call(app, t, "PUT", "/body/baseline", { weightKg: 5 })).statusCode).toBe(400);
    expect((await call(app, t, "PUT", "/body/baseline", {})).statusCode).toBe(400);
    expect((await call(app, t, "PUT", "/body/baseline", { weightKg: 90, extra: 1 })).statusCode).toBe(400);
  });
  it("los tres escenarios del coach salen de los datos", async () => {
    const t = await ready(); await call(app, t, "PUT", "/body/baseline", { weightKg: 90, waistCm: 90 });
    at(LOCAL("2026-12-07")); await call(app, t, "POST", "/body/checkin", { weightKg: 90.1, waistCm: 88.5 });
    expect((await call(app, t, "GET", "/progress")).json().scenario).toBe("B"); // peso estable, cintura baja
    at(LOCAL("2026-12-14")); await call(app, t, "POST", "/body/checkin", { weightKg: 91.0, waistCm: 88.6 });
    expect((await call(app, t, "GET", "/progress")).json().scenario).toBe("C"); // subió ligeramente
    at(LOCAL("2026-12-21")); await call(app, t, "POST", "/body/checkin", { weightKg: 90.2, waistCm: 88.4 });
    expect((await call(app, t, "GET", "/progress")).json().scenario).toBe("A"); // bajó
  });
  it("modo visual: ninguna medida ni delta sale del servidor; el mensaje no lleva cifras de cuerpo", async () => {
    const t = await ready(); await call(app, t, "PUT", "/body/baseline", { weightKg: 92.8, waistCm: 90 });
    at(LOCAL("2026-12-07")); await call(app, t, "POST", "/body/checkin", { weightKg: 91, waistCm: 88 });
    await call(app, t, "PUT", "/nutrition/prefs", { numbersVisible: false });
    const r = (await call(app, t, "GET", "/progress")).json();
    expect(r).toMatchObject({ available: true, numbersVisible: false, baseline: null, latest: null, sinceStart: null, history: [] });
    expect(JSON.stringify(r)).not.toMatch(/92\.8|91|88|\bkg\b|\bcm\b/);
    expect((await call(app, t, "GET", "/body/estimate")).statusCode).toBe(403);
  });
  it("D10: sin medidas, sin comparación, sin oferta y sin rastro de por qué", async () => {
    const t = await ready(); await call(app, t, "PUT", "/body/baseline", { weightKg: 92.8 });
    await db.insert(schema.protectionState).values({ userId: await uidOf("a@a.co"), mode: "support_only", reasonCode: "x", reasonLevel: "confirmed" });
    expect((await call(app, t, "GET", "/progress")).json()).toEqual({ available: false });
    expect((await call(app, t, "PUT", "/body/baseline", { weightKg: 90 })).statusCode).toBe(403);
    expect((await call(app, t, "POST", "/body/checkin", { weightKg: 90 })).statusCode).toBe(403);
    expect((await call(app, t, "GET", "/offer")).json()).toEqual({ eligible: false });
    at(LOCAL("2026-12-06"));
    const w = (await call(app, t, "GET", "/weekly/current")).json();
    expect(w.protected).toBe(true); expect(w.progress).toBeNull(); expect(w.summary).not.toBeNull(); // la revisión sigue, neutral
    const c = await complete(t, "review-key-0001", { measure: { kind: "checkin", values: { weightKg: 80 } } });
    expect(c.statusCode).toBe(201); expect(c.json().review.progress).toBeNull(); expect(c.json().review.feedback).toBeNull();
    expect(await db.select().from(schema.offerState)).toHaveLength(0);
    expect(JSON.stringify(await db.select().from(schema.events))).not.toMatch(/offer_/);
    expect((await call(app, t, "POST", "/offer/interest")).statusCode).toBe(403);
  });
  it("embarazo/posparto (o sin responder): no hay medidas ni comparación", async () => {
    const t = await ready("p@p.co", { ...COMPLETE, pregnancyOrPostpartum: "yes" });
    expect((await call(app, t, "GET", "/progress")).json()).toEqual({ available: false });
    expect((await call(app, t, "PUT", "/body/baseline", { weightKg: 70 })).statusCode).toBe(403);
  });
  it("las medidas no llegan a analítica y son de cada persona", async () => {
    const a = await ready(); const b = await login(app, "c@c.co");
    await call(app, a, "PUT", "/body/baseline", { weightKg: 92.8, waistCm: 90 });
    at(LOCAL("2026-12-06")); await complete(a, "review-key-0001", { measure: { kind: "checkin", values: { weightKg: 92, waistCm: 89 } } });
    const evs = await db.select().from(schema.events);
    expect(JSON.stringify(evs.map((e) => [e.name, e.props, e.dedupeKey]))).not.toMatch(/\b(weight|waist|neck|hip|kg|cm)\w*|peso|cintura/i);
    const id = (await db.select().from(schema.bodyMeasures))[0]!.id;
    expect((await call(app, b, "DELETE", `/body/measures/${id}`)).statusCode).toBe(404);
    expect((await call(app, b, "GET", "/progress")).json()).toEqual({ available: false }); // sin evaluación no hay medidas ni datos ajenos
  });
  it("estimación Navy: solo con perfil completo; sin dato devuelve null, nunca 0", async () => {
    const t = await ready(); await call(app, t, "PUT", "/body/baseline", { weightKg: 85, waistCm: 90, neckCm: 38 });
    expect((await call(app, t, "GET", "/body/estimate")).json()).toEqual({ estimate: null, complete: false });
    await call(app, t, "PUT", "/body/profile", { sex: "male", heightCm: 175 });
    expect((await call(app, t, "GET", "/body/estimate")).json()).toEqual({ estimate: 21, complete: true });
  });
});

describe("oferta ilustrativa (una vez, después de valor, sin cobro)", () => {
  it("A necesita plato guardado Y micro-frase vista; el primer plato solo no basta", async () => {
    const t = await ready(); at(LOCAL("2026-12-02"));
    await savePlate(t, "plate-key-0001");
    expect((await call(app, t, "GET", "/offer")).json()).toEqual({ eligible: false });
    await call(app, t, "POST", "/nutrition/microcopy-viewed", { key: "saved" });
    const o = (await call(app, t, "GET", "/offer")).json();
    expect(o).toMatchObject({ eligible: true, origin: "A", auto: true, price: { hypothesis: true } });
    expect([4.99, 9.99, 14.99]).toContain(o.price.usd);
    expect((await call(app, t, "GET", "/offer")).json().price.usd).toBe(o.price.usd); // estable por persona
  });
  it("B (primera revisión) la habilita; gana el primero; una sola exposición automática; interés o rechazo no cobran", async () => {
    const t = await ready(); at(LOCAL("2026-12-06"));
    expect((await call(app, t, "GET", "/offer")).json()).toEqual({ eligible: false });
    await complete(t, "review-key-0001");
    expect((await call(app, t, "GET", "/offer")).json()).toMatchObject({ eligible: true, origin: "B", auto: true });
    await call(app, t, "POST", "/offer/viewed");
    expect((await call(app, t, "GET", "/offer")).json().auto).toBe(false); // ya no se muestra sola
    const d = await call(app, t, "POST", "/offer/dismiss", { reason: "price" }); expect(d.statusCode).toBe(200);
    expect((await call(app, t, "GET", "/offer")).json()).toMatchObject({ eligible: true, auto: false, outcome: "dismissed" }); // acceso voluntario sigue
    const i = (await call(app, t, "POST", "/offer/interest")).json(); expect(i.charged).toBe(false);
    const ev = (await db.select().from(schema.events)).map((e) => e.name);
    expect(ev.filter((n) => n.startsWith("offer_")).sort()).toEqual(["offer_dismissed", "offer_eligible", "offer_interest_clicked", "offer_viewed"]);
    expect(JSON.stringify(await db.select().from(schema.events))).not.toMatch(/price_usd|usd/i); // el precio entra a los eventos solo como etiqueta cerrada ("4.99" | "9.99" | "14.99")
  });
  it("A primero: si A ocurre antes que la revisión, el origen queda A y no cambia", async () => {
    const t = await ready(); at(LOCAL("2026-12-02"));
    await savePlate(t, "plate-key-0001"); await call(app, t, "POST", "/nutrition/microcopy-viewed", { key: "saved" });
    at(LOCAL("2026-12-06")); await complete(t, "review-key-0001");
    expect((await call(app, t, "GET", "/offer")).json().origin).toBe("A");
  });
});

describe("configuración de demostración", () => {
  const env = { DATABASE_URL: "x", AHU_APP_URL: "http://localhost", AHU_MAIL_FROM: "a@b.co", AWS_REGION: "us-east-1" };
  it("AHU_REVIEW_ANY_DAY solo con AHU_ALLOW_DEMO=1 y nunca en producción", () => {
    expect(() => loadConfig({ ...env, AHU_REVIEW_ANY_DAY: "1" })).toThrow(/AHU_REVIEW_ANY_DAY/);
    expect(() => loadConfig({ ...env, AHU_REVIEW_ANY_DAY: "1", AHU_ALLOW_DEMO: "1", NODE_ENV: "production", AHU_APP_URL: "https://x.co" })).toThrow();
    expect(loadConfig({ ...env, AHU_REVIEW_ANY_DAY: "1", AHU_ALLOW_DEMO: "1" }).reviewAnyDay).toBe(true);
    expect(loadConfig(env).reviewAnyDay).toBe(false);
  });
});
