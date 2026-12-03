import { beforeEach, describe, expect, it } from "vitest";
import { buildApp, type Mailer } from "../src/app.ts";
import { createTestDb, schema, type Db } from "../src/db.ts";
import { track } from "../src/telemetry.ts";

const COMPLETE = {
  ageYears: 34, pregnancyOrPostpartum: "no", concerningSymptoms: "no",
  knownConditionOrProfessionalRestriction: "no", currentPain: "no", pastInjuryStatus: "none",
  experience: "none", place: "home_dumbbells", whoCooks: "me",
  equipment: ["dumbbells", "adjustable_bench", "stable_support", "seat_with_back", "floor_space"],
  daysPerWeek: 3, minutes: 30,
};
const ADMIN = { "x-admin-key": "clave-del-responsable" };
let db: Db; let sent: Record<string, string>; let app: ReturnType<typeof buildApp>;

const call = (t: string, method: "GET" | "POST" | "PUT", url: string, payload?: unknown, headers: Record<string, string> = {}) =>
  app.inject({ method, url, payload: payload as object, headers: { authorization: `Bearer ${t}`, ...headers } });
async function login(email: string) {
  await db.insert(schema.invitations).values({ email }).onConflictDoNothing();
  await app.inject({ method: "POST", url: "/auth/request-link", payload: { email } });
  return (await app.inject({ method: "POST", url: "/auth/verify", payload: { token: sent[email] } })).json().token as string;
}
const check = (t: string, text: string) => call(t, "POST", "/protection/check", { text });
const mode = async (t: string) => (await call(t, "GET", "/protection")).json();

beforeEach(async () => {
  db = await createTestDb(); sent = {};
  const mailer: Mailer = { async sendLoginLink(e, t) { sent[e] = t; } };
  app = buildApp({ db, mailer, allowDemo: true, adminKey: "clave-del-responsable" });
});

describe("D10 — estado de protección", () => {
  it("T03/T25: señal confirmada => support_only con todas las supresiones, y persiste", async () => {
    const t = await login("a@a.co");
    const r = (await check(t, "Hoy no ceno porque comí bolón. Tengo que compensar.")).json();
    expect(r).toMatchObject({ level: "confirmed", mode: "support_only" });
    expect(typeof r.message.reviewed).toBe("boolean"); // lo fija el responsable al aprobar
    const again = await mode(t); // "al cambiar de pestaña" (INT07)
    expect(again.mode).toBe("support_only");
    expect(again.effects).toEqual({ suppressCalorieReduction: true, suppressSavingsCopy: true, suppressPaywall: true, suppressCompensatoryTraining: true, nullFatLossActions: true });
  });

  it("el texto del usuario NUNCA se guarda (ni en estado, ni en registro, ni en eventos)", async () => {
    const t = await login("a@a.co");
    await check(t, "Hoy no ceno porque comí bolón para castigarme");
    const dump = JSON.stringify([await db.select().from(schema.protectionState), await db.select().from(schema.protectionLog), await db.select().from(schema.events)]);
    expect(dump).not.toMatch(/bol[oó]n|castig/i);
    expect(dump).toContain("PUNITIVE_RESTRICTION"); // solo el código operativo mínimo
  });

  it("T05: negación o pregunta educativa no cambia el estado", async () => {
    const t = await login("a@a.co");
    expect((await check(t, "No me provoco el vómito; pregunto qué significa esa palabra")).json().mode).toBe("standard");
    expect((await mode(t)).mode).toBe("standard");
  });

  it("T06: ambigüedad => clarify_safety; el usuario puede aclarar un malentendido", async () => {
    const t = await login("a@a.co");
    const r = (await check(t, "Me atraco")).json();
    expect(r).toMatchObject({ level: "ambiguous", mode: "clarify_safety" });
    expect(r.message.key).toBe("clarify_loss_of_control"); // texto por tipo de riesgo (pendiente de revisión: se muestra el aprobado más cercano)
    expect(r.message.reviewed).toBe(true);
    expect((await mode(t)).canClarify).toBe(true);
    expect((await call(t, "POST", "/protection/clarify", { misunderstanding: true })).json().mode).toBe("standard");
  });

  it("un simple 'estoy bien' NO levanta una señal confirmada; solo el responsable", async () => {
    const t = await login("a@a.co");
    await check(t, "Me provoqué el vómito después de cenar");
    expect((await check(t, "estoy bien")).json().mode).toBe("support_only");
    const c = await call(t, "POST", "/protection/clarify", { misunderstanding: true });
    expect(c.statusCode).toBe(409); expect(c.json().error).toBe("REVIEW_REQUIRED");
    expect((await mode(t)).mode).toBe("support_only");
  });

  it("nunca baja solo: una ambigüedad posterior no rebaja support_only", async () => {
    const t = await login("a@a.co");
    await check(t, "No ceno para castigarme");
    await check(t, "hoy no ceno");
    expect((await mode(t)).mode).toBe("support_only");
  });

  it("T04: purga con síntomas agudos => urgencia, sin diagnóstico", async () => {
    const t = await login("a@a.co");
    const r = (await check(t, "Me provoqué el vómito y siento que me desmayo")).json();
    expect(r).toMatchObject({ level: "urgent", urgent: true, mode: "support_only" });
    expect(r.message.key).toBe("urgent_generic");
  });

  it("aislamiento: la protección de A no afecta a B (INT10)", async () => {
    const a = await login("a@a.co"); const b = await login("b@b.co");
    await check(a, "No ceno para castigarme");
    expect((await mode(b)).mode).toBe("standard");
  });

  it("el entrenamiento sigue disponible bajo protección (no se bloquea toda la app, nada se borra)", async () => {
    const t = await login("a@a.co");
    await call(t, "PUT", "/assessment", COMPLETE);
    const p = (await call(t, "POST", "/plan/propose")).json();
    await check(t, "No ceno para castigarme");
    const acc = await call(t, "POST", `/plan/${p.id}/accept`, { consentTextVersion: "aviso-1.0", accepted: true }, { "idempotency-key": "plan-key-0001" });
    expect(acc.statusCode).toBe(200);
    expect((await call(t, "POST", "/sessions")).statusCode).toBe(201);
  });
});

describe("panel del responsable", () => {
  it("sin clave correcta no existe (404), incluso con sesión de usuario", async () => {
    const t = await login("a@a.co");
    expect((await app.inject({ method: "GET", url: "/admin/protection" })).statusCode).toBe(404);
    expect((await call(t, "GET", "/admin/protection")).statusCode).toBe(404);
    expect((await app.inject({ method: "GET", url: "/admin/protection", headers: { "x-admin-key": "otra" } })).statusCode).toBe(404);
  });
  it("sin clave configurada el panel queda deshabilitado", async () => {
    const closed = buildApp({ db, mailer: { async sendLoginLink() {} }, allowDemo: true });
    expect((await closed.inject({ method: "GET", url: "/admin/metrics", headers: ADMIN })).statusCode).toBe(404);
  });
  it("el responsable ve casos, resuelve y queda auditado con su actor", async () => {
    const t = await login("a@a.co");
    const me = (await call(t, "GET", "/me")).json().id as string;
    await check(t, "No ceno para castigarme");
    const list = (await app.inject({ method: "GET", url: "/admin/protection", headers: ADMIN })).json();
    expect(list).toHaveLength(1); expect(list[0]).toMatchObject({ userId: me, mode: "support_only", reasonCode: "PUNITIVE_RESTRICTION" });
    expect(JSON.stringify(list)).not.toMatch(/castig/i);
    const r = await app.inject({ method: "POST", url: `/admin/protection/${me}/resolve`, headers: ADMIN });
    expect(r.json().mode).toBe("standard");
    expect((await mode(t)).mode).toBe("standard");
    const log = await db.select().from(schema.protectionLog);
    expect(log.map((l) => `${l.actor}:${l.fromMode}>${l.toMode}`)).toEqual(["system:standard>support_only", "reviewer:support_only>standard"]);
  });
});

describe("telemetría", () => {
  async function journey(email = "a@a.co") {
    const t = await login(email);
    await call(t, "PUT", "/assessment", COMPLETE);
    const p = (await call(t, "POST", "/plan/propose")).json();
    const h = { "idempotency-key": `plan-key-${email}` };
    await call(t, "POST", `/plan/${p.id}/accept`, { consentTextVersion: "aviso-1.0", accepted: true }, h);
    await call(t, "POST", `/plan/${p.id}/accept`, { consentTextVersion: "aviso-1.0", accepted: true }, h); // reintento
    const s = (await call(t, "POST", "/sessions")).json();
    await call(t, "POST", "/sessions", {}); // reentrada
    await call(t, "POST", `/sessions/${s.id}/close`, { durationSeconds: 600, exercisesCompleted: 1 });
    await call(t, "POST", `/sessions/${s.id}/close`, { durationSeconds: 600, exercisesCompleted: 1 }); // reintento
    return t;
  }
  const names = async () => (await db.select().from(schema.events)).map((e) => e.name).sort();

  it("emite el recorrido una sola vez, aunque haya reintentos y reentradas", async () => {
    await journey();
    expect(await names()).toEqual(["assessment_started", "onboarding_completed", "plan_accepted", "plan_proposed", "session_closed", "session_started"]);
  });

  it("solo enumeraciones: ningún evento lleva texto libre, medidas ni datos de salud", async () => {
    await journey();
    const rows = await db.select().from(schema.events);
    const content = JSON.stringify(rows.map((e) => ({ name: e.name, props: e.props })));
    expect(content).not.toMatch(/a@a\.co|dumbbells|edad|currentPain|symptom|34/i);
    for (const e of rows) for (const v of Object.values(e.props as object)) expect(["proposed", "A", "B", "partial", "completed", "not_done", "stage", "load", "pending_info", "not_available"]).toContain(v);
  });

  it("un campo no permitido falla fuerte (error de programación), no se cuela", async () => {
    const t = await login("a@a.co"); const id = (await call(t, "GET", "/me")).json().id;
    await expect(track(db, id, "plan_accepted", { texto: "hola" } as never)).rejects.toThrow();
    await expect(track(db, id, "session_closed", { status: "mi dolor de rodilla" } as never)).rejects.toThrow();
  });

  it("privacidad: una propuesta retenida por salud (E3) se exporta como 'no disponible', sin ruta ni motivo", async () => {
    const t = await login("a@a.co");
    await call(t, "PUT", "/assessment", { ...COMPLETE, currentPain: "yes" });
    await call(t, "POST", "/plan/propose");
    const ev = (await db.select().from(schema.events)).find((e) => e.name === "plan_proposed")!;
    expect(ev.props).toEqual({ outcome: "not_available" });
  });

  it("la protección no genera eventos de analítica", async () => {
    const t = await login("a@a.co");
    await check(t, "No ceno para castigarme");
    expect(await names()).toEqual([]);
  });

  it("métricas: numerador y denominador juntos, solo con clave", async () => {
    await journey("a@a.co");
    const b = await login("b@b.co"); await call(b, "PUT", "/assessment", COMPLETE);
    const pb = (await call(b, "POST", "/plan/propose")).json();
    await call(b, "POST", `/plan/${pb.id}/accept`, { consentTextVersion: "aviso-1.0", accepted: true }, { "idempotency-key": "plan-key-b-0001" }); // acepta pero no entrena
    const c = await login("c@c.co"); await call(c, "PUT", "/assessment", { ...COMPLETE, concerningSymptoms: "yes" }); await call(c, "POST", "/plan/propose");
    const m = (await app.inject({ method: "GET", url: "/admin/metrics", headers: ADMIN })).json();
    expect(m.activation).toMatchObject({ numerator: 1, denominator: 2 });
    expect(m.planProposed).toMatchObject({ users: 3, notAvailable: 1 });
    expect(m.sessionsByStatus).toMatchObject({ partial: 1 });
    expect((await app.inject({ method: "GET", url: "/admin/metrics" })).statusCode).toBe(404);
  });
});
