import { beforeEach, describe, expect, it } from "vitest";
import { buildApp, type Mailer } from "../src/app.ts";
import { createTestDb, schema, type Db } from "../src/db.ts";

/**
 * Prueba completa final de la v6 (encargo bloque 7): dos perfiles de punta a punta con reloj simulado.
 * Andrea (revisión 15, «Método»): vuelve tras una pausa, compra fuera, 3 días de 45 minutos.
 * «Pierde el lunes y vuelve el jueves»: no entrena el lunes, se le complica el día y vuelve el jueves.
 */
const GYM = ["dumbbells", "adjustable_bench", "stable_support", "seat_with_back", "floor_space", "firm_chair", "cable_pulley", "leg_press"];
const ANDREA = {
  name: "Andrea", sex: "female", ageYears: 34, pregnancyOrPostpartum: "no", concerningSymptoms: "no", knownConditionOrProfessionalRestriction: "no", currentPain: "no", pastInjuryStatus: "none",
  priorAttempts: "many", experience: "returning_unverified", experienceLevel: "returning", place: "gym", daysPerWeek: 3, minutes: 45, equipment: GYM, planBreaksWhen: "fines_de_semana",
}; // sin «¿Quién cocina?»: ya no es requisito del onboarding
const LUNES = { ...ANDREA, name: "Mateo", sex: "male", experience: "none", experienceLevel: "never", priorAttempts: "once", minutes: 30, planBreaksWhen: "salgo_tarde" };
let db: Db; let sent: Record<string, string>; let clock: Date; let app: ReturnType<typeof buildApp>;
const call = (t: string, method: "GET" | "POST" | "PUT" | "DELETE", url: string, payload?: unknown, headers: Record<string, string> = {}) =>
  app.inject({ method, url, payload: payload as object, headers: { authorization: `Bearer ${t}`, ...headers } });
async function onboard(email: string, a: Record<string, unknown>) {
  await db.insert(schema.invitations).values({ email }).onConflictDoNothing();
  await app.inject({ method: "POST", url: "/auth/request-link", payload: { email } });
  const t = (await app.inject({ method: "POST", url: "/auth/verify", payload: { token: sent[email] } })).json().token as string;
  expect((await call(t, "PUT", "/assessment", a)).statusCode).toBe(200);
  const p = (await call(t, "POST", "/plan/propose")).json();
  expect(p.status).toBe("proposed");
  expect((await call(t, "POST", `/plan/${p.id}/accept`, { consentTextVersion: "aviso-1.0", accepted: true, trainingDays: [0, 2, 4] }, { "idempotency-key": `plan-${email}-0001` })).statusCode).toBe(200);
  return t;
}
async function train(t: string, day: string, opts: { minimal?: boolean; home?: boolean } = {}) {
  clock = new Date(`${day}T15:00:00Z`);
  const s = (await call(t, "POST", "/sessions", opts)).json();
  await call(t, "PUT", `/sessions/${s.id}/sets`, { exerciseId: s.snapshot.exercises[0].id, setIndex: 0, reps: 12, effortMargin: true, controlOk: true });
  return (await call(t, "POST", `/sessions/${s.id}/close`, { durationSeconds: 900, exercisesCompleted: 1 })).json();
}
const FORBIDDEN = /sesi[oó]n [AB]\b|\bme alegra\b|te extra(?:ñ|n)|trampa|llevas \d+ d[ií]as|¡excelente!/i;
beforeEach(async () => { db = await createTestDb(); sent = {}; clock = new Date("2026-12-07T15:00:00Z"); const mailer: Mailer = { async sendLoginLink(e, t) { sent[e] = t; } }; app = buildApp({ db, mailer, allowDemo: true, reviewAnyDay: true, now: () => clock }); }); // lunes 10:00 Guayaquil

describe("v6 · prueba completa: perfil de Andrea", () => {
  it("onboarding sin «¿Quién cocina?», plan en gimnasio, saludo con su nombre una vez y sin etiquetas internas, regreso tras la pausa", async () => {
    const t = await onboard("andrea@a.co", ANDREA);
    const g = (await call(t, "GET", "/coach/greeting")).json().text as string;
    expect(g.match(/Andrea/g)?.length ?? 0).toBeLessThanOrEqual(1);
    expect(g).not.toMatch(FORBIDDEN);
    await train(t, "2026-12-07");
    // una pausa de 6 días: el jueves siguiente es un regreso (pantalla de regreso, sin culpa ni conteo de días)
    clock = new Date("2026-12-14T15:00:00Z");
    const facts = (await call(t, "GET", "/today/facts")).json();
    expect(facts.comeback).toBe(true);
    const back = (await call(t, "GET", "/coach/greeting")).json().text as string;
    expect(back).not.toMatch(FORBIDDEN);
    const r = await train(t, "2026-12-14", { minimal: true });
    expect(r.status === "completed" || r.status === "partial").toBe(true);
    expect((await call(t, "GET", "/returns")).json().returns).toBe(1);
    const base = (await call(t, "GET", "/base")).json();
    expect(base.stones.find((s: { id: string }) => s.id === "regreso").at).not.toBeNull();
    expect(base.stones.find((s: { id: string }) => s.id === "dia_dificil").at).toBeNull(); // la versión corta sola no basta: antes hay que decir «Hoy no puedo así»
    await call(t, "POST", "/life-events", { type: "tarde" });
    expect((await call(t, "GET", "/base")).json().stones.find((s: { id: string }) => s.id === "dia_dificil").at).not.toBeNull(); // «Hoy no puedo así» + versión corta ese día
    for (const s of base.stones) expect(`${s.how} ${s.because}`).not.toMatch(/ganada el|por ganar/);
  });
  it("el experimento de la semana queda para el lunes siguiente", async () => {
    const t = await onboard("andrea2@a.co", ANDREA);
    expect((await call(t, "PUT", "/experiment", { experiment: "plato_antes" })).statusCode).toBe(200);
    clock = new Date("2026-12-14T15:00:00Z");
    expect((await call(t, "GET", "/experiment")).json().current).toMatchObject({ id: "plato_antes", result: null });
  });
});

describe("v6 · prueba completa: pierde el lunes y vuelve el jueves", () => {
  it("el lunes no entrena y toca «Se me complicó el día»; el jueves llega al regreso y sin etiquetas internas", async () => {
    const t = await onboard("mateo@a.co", LUNES);
    const rest = await call(t, "POST", "/life-events", { type: "tarde" });
    expect(rest.statusCode).toBe(200);
    expect(rest.json().action.line).not.toMatch(FORBIDDEN);
    // días 8 y 9 sin registro; el jueves 10 ya pasaron 3 días desde el último registro (el lunes de la semana anterior)
    await train(t, "2026-12-01");
    clock = new Date("2026-12-10T15:00:00Z"); // jueves
    expect((await call(t, "GET", "/today/facts")).json().comeback).toBe(true);
    const ack = await call(t, "POST", "/return/ack");
    expect(ack.statusCode).toBe(200);
    expect((await call(t, "GET", "/returns")).json().returns).toBe(1);
    const g = (await call(t, "GET", "/coach/greeting")).json().text as string;
    expect(g).not.toMatch(FORBIDDEN);
    // el viernes sigue el plan normal, sin castigo por el hueco
    clock = new Date("2026-12-11T15:00:00Z");
    expect((await call(t, "GET", "/today/facts")).json().comeback).toBe(false);
  });
});
