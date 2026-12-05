import { eq } from "drizzle-orm";
import { beforeEach, describe, expect, it } from "vitest";
import { buildApp, type Mailer } from "../src/app.ts";
import { createTestDb, schema, type Db } from "../src/db.ts";

const BASE = {
  ageYears: 35, sex: "male", pregnancyOrPostpartum: "no", concerningSymptoms: "no", knownConditionOrProfessionalRestriction: "no", currentPain: "no", pastInjuryStatus: "none",
  experience: "none", experienceLevel: "never", place: "gym", daysPerWeek: 3, minutes: 30,
  equipment: ["dumbbells", "adjustable_bench", "stable_support", "seat_with_back", "floor_space", "firm_chair", "cable_pulley", "leg_press"],
};
let db: Db; let sent: Record<string, string>; let clock: Date; let app: ReturnType<typeof buildApp>;
const call = (t: string, method: "GET" | "POST" | "PUT" | "DELETE", url: string, payload?: unknown, headers: Record<string, string> = {}) =>
  app.inject({ method, url, payload: payload as object, headers: { authorization: `Bearer ${t}`, ...headers } });
async function ready(email: string) {
  await db.insert(schema.invitations).values({ email }).onConflictDoNothing();
  await app.inject({ method: "POST", url: "/auth/request-link", payload: { email } });
  const t = (await app.inject({ method: "POST", url: "/auth/verify", payload: { token: sent[email] } })).json().token as string;
  await call(t, "PUT", "/assessment", BASE);
  const p = (await call(t, "POST", "/plan/propose")).json();
  await call(t, "POST", `/plan/${p.id}/accept`, { consentTextVersion: "aviso-1.0", accepted: true }, { "idempotency-key": `plan-${email}-0001` });
  return t;
}
beforeEach(async () => { db = await createTestDb(); sent = {}; clock = new Date("2026-12-02T15:00:00Z"); const mailer: Mailer = { async sendLoginLink(e, t) { sent[e] = t; } }; app = buildApp({ db, mailer, allowDemo: true, reviewAnyDay: true, now: () => clock }); });

describe("«Se me complicó el día»", () => {
  it("cada chip devuelve una acción real y registra solo una enumeración", async () => {
    const t = await ready("l1@a.co");
    for (const type of ["tarde", "sin_gym", "calle", "social", "sin_ganas"]) {
      const r = await call(t, "POST", "/life-events", { type }); expect(r.statusCode, type).toBe(200); expect(r.json().action.type).toBe(type); expect(r.json().action.line.length).toBeGreaterThan(10);
    }
    expect((await call(t, "POST", "/life-events", { type: "me duele" })).statusCode).toBe(400);
    expect((await call(t, "POST", "/life-events", { type: "tarde", texto: "libre" })).statusCode).toBe(400);
    const evs = (await db.select().from(schema.events)).filter((e) => e.name === "life_event");
    expect(evs.map((e) => JSON.stringify(e.props)).sort()).toEqual(['{"type":"calle"}', '{"type":"sin_ganas"}', '{"type":"sin_gym"}', '{"type":"social"}', '{"type":"tarde"}']);
  });
  it("«No hay gimnasio»: la sesión se arma con el equipo de casa (sin máquinas)", async () => {
    const t = await ready("l2@a.co");
    const s = (await call(t, "POST", "/sessions", { home: true })).json();
    expect(s.snapshot.exercises.length).toBeGreaterThanOrEqual(3);
    for (const e of s.snapshot.exercises) expect(["AHU-E03", "AHU-E06", "AHU-E11", "AHU-E13", "AHU-E14", "AHU-E15"]).not.toContain(e.id); // prensa, jalón, polea, asistida: solo gimnasio
  });
  it("no hay rastro reductivo bajo D10: la acción es la misma y no habla de comida", async () => {
    const t = await ready("l3@a.co");
    await call(t, "POST", "/protection/check", { text: "me provoqué el vómito después de cenar" });
    const a = (await call(t, "POST", "/life-events", { type: "calle" })).json().action;
    expect(a.line).not.toMatch(/compens|ayun|recort|quemar/i);
  });
});

describe("«Tus regresos»", () => {
  it("cuenta las sesiones que llegan tras un hueco de 3 días o más; sin rachas", async () => {
    const t = await ready("l4@a.co");
    const start = async (d: string) => { clock = new Date(`${d}T15:00:00Z`); const s = (await call(t, "POST", "/sessions")).json(); await call(t, "PUT", `/sessions/${s.id}/sets`, { exerciseId: s.snapshot.exercises[0].id, setIndex: 0, reps: 12, effortMargin: true, controlOk: true }); await call(t, "POST", `/sessions/${s.id}/close`, { durationSeconds: 900, exercisesCompleted: 1 }); };
    await start("2026-12-01"); await start("2026-12-02"); expect((await call(t, "GET", "/returns")).json().returns).toBe(0);
    await start("2026-12-08"); expect((await call(t, "GET", "/returns")).json().returns).toBe(1);
    await start("2026-12-12"); expect((await call(t, "GET", "/returns")).json().returns).toBe(2);
  });
});

describe("encuesta de precio (Van Westendorp)", () => {
  async function afterFirstReview(email: string) {
    const t = await ready(email);
    // El reloj de la prueba está fijo; el alta usa la hora real. Se fecha el alta una semana antes del reloj para que la primera revisión pueda abrirse en cualquier día real.
    await db.update(schema.users).set({ createdAt: new Date(clock.getTime() - 7 * 86_400_000) }).where(eq(schema.users.email, email));
    const w = (await call(t, "GET", "/weekly/current")).json();
    await call(t, "POST", "/weekly/complete", { weekStart: w.window.weekStart, weekend: "same", next: "keep_all" }, { "idempotency-key": `rev-${email}-0001` });
    return t;
  }
  it("solo aparece después de cerrar la primera revisión, una vez, y no se puede responder antes", async () => {
    const t = await ready("p1@a.co");
    expect((await call(t, "GET", "/price-survey")).json().available).toBe(false);
    expect((await call(t, "POST", "/price-survey", { cheap: 8 })).statusCode).toBe(409);
    const t2 = await afterFirstReview("p2@a.co");
    expect((await call(t2, "GET", "/price-survey")).json().available).toBe(true);
    expect((await call(t2, "POST", "/price-survey", { tooCheap: 3, cheap: 7, expensive: 15, tooExpensive: 25 })).statusCode).toBe(200);
    expect((await call(t2, "GET", "/price-survey")).json().available).toBe(false);
    expect((await call(t2, "POST", "/price-survey", { cheap: 8 })).statusCode).toBe(409);
  });
  it("cuatro respuestas opcionales en USD, de menor a mayor, sin texto libre", async () => {
    const t = await afterFirstReview("p3@a.co");
    expect((await call(t, "POST", "/price-survey", { tooCheap: 20, cheap: 5 })).statusCode).toBe(400); // fuera de orden
    expect((await call(t, "POST", "/price-survey", { cheap: 5, comentario: "libre" })).statusCode).toBe(400);
    expect((await call(t, "POST", "/price-survey", { cheap: -1 })).statusCode).toBe(400);
    expect((await call(t, "POST", "/price-survey", { cheap: 7 })).statusCode).toBe(200); // basta con una
  });
  it("omitir cuenta como omitida; bajo D10 no hay encuesta", async () => {
    const t = await afterFirstReview("p4@a.co");
    expect((await call(t, "POST", "/price-survey", { skip: true })).statusCode).toBe(200);
    expect((await db.select().from(schema.priceSurvey))[0]!.skipped).toBe(true);
    const t2 = await afterFirstReview("p5@a.co");
    await call(t2, "POST", "/protection/check", { text: "me provoqué el vómito después de cenar" });
    expect((await call(t2, "GET", "/price-survey")).json().available).toBe(false);
  });
  it("price_survey entra a la descarga de datos y se borra con la cuenta", async () => {
    const t = await afterFirstReview("p6@a.co"); const o = await afterFirstReview("p7@a.co");
    await call(t, "POST", "/price-survey", { tooCheap: 3, cheap: 7, expensive: 15, tooExpensive: 25 }); await call(o, "POST", "/price-survey", { cheap: 9 });
    const ex = (await call(t, "GET", "/me/export")).json();
    expect(ex.data.price_survey).toHaveLength(1); expect(Number(ex.data.price_survey[0].cheap)).toBe(7);
    expect((await call(t, "DELETE", "/me", { confirm: "BORRAR" })).statusCode).toBe(200);
    const left = await db.select().from(schema.priceSurvey);
    expect(left).toHaveLength(1); expect(Number(left[0]!.cheap)).toBe(9); // solo queda lo de la otra persona
  });
  it("/admin muestra la encuesta agregada (medianas, sin texto libre)", async () => {
    const mk = buildApp({ db, mailer: { async sendLoginLink(e, t) { sent[e] = t; } }, allowDemo: true, reviewAnyDay: true, now: () => clock, adminKey: "clave-de-prueba-1234567890" });
    const t = await afterFirstReview("p8@a.co"); await call(t, "POST", "/price-survey", { tooCheap: 3, cheap: 7, expensive: 15, tooExpensive: 25 });
    const r = await mk.inject({ method: "GET", url: "/admin/alfa", headers: { "x-admin-key": "clave-de-prueba-1234567890" } });
    expect(r.statusCode).toBe(200); expect(r.json().priceSurvey).toMatchObject({ answered: 1, medians: { tooCheap: 3, cheap: 7, expensive: 15, tooExpensive: 25 } });
  });
});

describe("v6 · pantalla de regreso y sesión atrasada", () => {
  const closeOne = async (t: string) => { const s = (await call(t, "POST", "/sessions")).json(); await call(t, "POST", `/sessions/${s.id}/close`, { durationSeconds: 600, exercisesCompleted: 1 }); };
  it("tras 3 días o más sin registros es un regreso; «Hoy no, pero ya volví» lo cuenta una vez, con evento y piedra", async () => {
    const t = await ready("r1@a.co");
    clock = new Date("2026-12-07T17:00:00Z"); // lunes
    expect((await call(t, "GET", "/today/facts")).json().comeback).toBe(false); // una persona nueva no «regresa»
    await closeOne(t);
    clock = new Date("2026-12-09T17:00:00Z"); // 2 días después: todavía no
    expect((await call(t, "GET", "/today/facts")).json().comeback).toBe(false);
    expect((await call(t, "POST", "/return/ack")).statusCode).toBe(409);
    clock = new Date("2026-12-12T17:00:00Z"); // sábado: 4 días vacíos
    expect((await call(t, "GET", "/today/facts")).json().comeback).toBe(true);
    expect((await call(t, "POST", "/return/ack")).json()).toEqual({ ok: true });
    expect((await call(t, "POST", "/return/ack")).json()).toEqual({ ok: true }); // doble toque: no duplica
    expect((await db.select().from(schema.events)).filter((e) => e.name === "return_ack")).toHaveLength(1);
    expect((await call(t, "GET", "/today/facts")).json().comeback).toBe(false);
    expect((await call(t, "GET", "/returns")).json().returns).toBe(1);
    const stone = (await call(t, "GET", "/base")).json().stones.find((x: { id: string }) => x.id === "regreso");
    expect(stone.at).toBeTruthy();
  });
  it("el motor recorta la sesión corta y la línea dice «10 minutos» sin culpa ni resumen de lo que no hizo", async () => {
    const { todayState } = await import("../src/today.ts");
    const t = await ready("r2@a.co"); await closeOne(t);
    clock = new Date("2026-12-16T17:00:00Z");
    const uid = (await db.select().from(schema.users))[0]!.id;
    const st = await todayState(db, uid, clock);
    expect(st.primary.kind).toBe("comeback");
    expect(st.line).toMatch(/^Hoy, tu primer paso es este: (10|15) minutos del día de .+\. Nada más\.$/);
    expect(st.line).not.toMatch(/extra|días sin|no hiciste|comida/i);
  });
  it("sesión atrasada: un día libre con un entreno perdido esta semana ofrece «de todas formas»; con el entreno hecho, no", async () => {
    const t = await ready("r3@a.co");
    clock = new Date("2026-12-09T17:00:00Z"); // miércoles; plan de 3 días = lunes, miércoles y viernes... hoy sí entrena, así que miramos el jueves
    clock = new Date("2026-12-10T17:00:00Z"); // jueves: día libre; lunes y miércoles pasaron sin entreno
    expect((await call(t, "GET", "/today/facts")).json().overdue).toBe(true);
    clock = new Date("2026-12-07T17:00:00Z"); await closeOne(t);
    clock = new Date("2026-12-08T17:00:00Z"); // martes (libre): el lunes se cumplió
    expect((await call(t, "GET", "/today/facts")).json().overdue).toBe(false);
  });
});
