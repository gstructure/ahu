import { beforeEach, describe, expect, it } from "vitest";
import { buildApp, type Mailer } from "../src/app.ts";
import { createTestDb, schema, type Db } from "../src/db.ts";
import { behaviorContext, recordBehavior } from "../src/behavior.ts";
import type { LlmProvider, LlmRequest } from "../src/llm.ts";

const BASE = {
  ageYears: 35, sex: "male", pregnancyOrPostpartum: "no", concerningSymptoms: "no", knownConditionOrProfessionalRestriction: "no", currentPain: "no", pastInjuryStatus: "none",
  experience: "none", experienceLevel: "never", place: "gym", daysPerWeek: 3, minutes: 30,
  equipment: ["dumbbells", "adjustable_bench", "stable_support", "seat_with_back", "floor_space", "firm_chair", "cable_pulley", "leg_press"],
};
let db: Db; let sent: Record<string, string>; let clock: Date; let app: ReturnType<typeof buildApp>;
const fake = (outputs: unknown[]) => { const calls: LlmRequest[] = []; const p: LlmProvider = { kind: "bedrock", modelId: "m", async complete(req) { calls.push(req); return { output: outputs.shift(), usage: { inputTokens: 1, outputTokens: 1 }, modelId: "m" }; } }; return { p, calls }; };
const mk = (llm: LlmProvider | null = null) => buildApp({ db, mailer: { async sendLoginLink(e, t) { sent[e] = t; } } as Mailer, llm, allowDemo: true, adminKey: "clave-de-prueba-1234567890", now: () => clock, log: () => undefined });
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
const kinds = async () => (await db.select().from(schema.behaviorEvents)).map((r) => r.kind).sort();
const uidOf = async () => (await db.select().from(schema.users))[0]!.id;
beforeEach(async () => { db = await createTestDb(); sent = {}; clock = new Date("2026-12-07T17:00:00Z"); app = mk(); }); // lunes 12:00 Guayaquil

describe("v6 · eventos de conducta", () => {
  it("guarda tipo, día, día de la semana, franja y un motivo de lista cerrada; una vez por tipo y día; sin texto libre", async () => {
    await ready("b1@a.co"); const uid = await uidOf();
    expect(await recordBehavior(db, uid, "rest", clock)).toBe(true);
    expect(await recordBehavior(db, uid, "rest", clock)).toBe(false);
    const [r] = await db.select().from(schema.behaviorEvents);
    expect(r).toMatchObject({ kind: "rest", day: "2026-12-07", weekday: 0, daypart: "tarde", reason: null, topic: null });
    expect(Object.keys(r!).sort()).toEqual(["createdAt", "day", "daypart", "dedupeKey", "id", "kind", "reason", "topic", "userId", "weekday"]);
  });
  it("sesión: versión corta, de casa y parcial; el regreso", async () => {
    const t = await ready("b2@a.co");
    const s1 = (await call(t, "POST", "/sessions", { minimal: true })).json(); expect(await kinds()).toEqual(["short_or_home"]);
    await call(t, "POST", `/sessions/${s1.id}/close`, { durationSeconds: 300, exercisesCompleted: 1 });
    expect(await kinds()).toEqual(["partial_session", "short_or_home"]);
    clock = new Date("2026-12-14T17:00:00Z"); // 7 días después
    await call(t, "POST", "/sessions", { home: true });
    expect(await kinds()).toEqual(["partial_session", "return", "short_or_home", "short_or_home"]);
    const reasons = (await db.select().from(schema.behaviorEvents)).filter((r) => r.kind === "short_or_home").map((r) => r.reason).sort();
    expect(reasons).toEqual(["casa", "corta"]);
  });
  it("descansar, comer en la calle y «Hoy no, pero ya volví»", async () => {
    const t = await ready("b3@a.co");
    await call(t, "POST", "/life-events", { type: "descanso" }); await call(t, "POST", "/life-events", { type: "calle" });
    expect(await kinds()).toEqual(["off_plan_plate", "rest"]);
    const s = (await call(t, "POST", "/sessions")).json(); await call(t, "POST", `/sessions/${s.id}/close`, { durationSeconds: 600, exercisesCompleted: 1 });
    clock = new Date("2026-12-14T17:00:00Z"); await call(t, "POST", "/return/ack");
    expect(await kinds()).toContain("return");
  });
  it("un plato en fin de semana y borrar un plato", async () => {
    const t = await ready("b4@a.co");
    const sel = { dishId: "encebollado", size: "M", beverage: { status: "none" }, meal: null };
    clock = new Date("2026-12-09T17:00:00Z"); // miércoles: no es fin de semana
    const r1 = await call(t, "POST", "/plates", { selection: sel }, { "idempotency-key": "plate-key-0001" }); expect(r1.statusCode).toBe(201);
    expect(await kinds()).toEqual([]);
    clock = new Date("2026-12-12T17:00:00Z"); // sábado
    const r2 = await call(t, "POST", "/plates", { selection: sel }, { "idempotency-key": "plate-key-0002" }); expect(r2.statusCode).toBe(201);
    expect(await kinds()).toEqual(["off_plan_plate"]);
    expect((await call(t, "DELETE", `/plates/${r1.json().id}`)).statusCode).toBe(200);
    expect(await kinds()).toEqual(["off_plan_plate", "plate_edit"]);
  });
  it("más días de los que cumplió la semana anterior (solo con un plan de la semana pasada)", async () => {
    const t = await ready("b5@a.co");
    expect((await call(t, "PUT", "/training/days", { days: [0, 2, 4] })).statusCode).toBe(200);
    expect(await kinds()).toEqual([]); // el plan es de esta semana: no hay semana anterior
    clock = new Date("2026-12-14T17:00:00Z"); // lunes siguiente: el plan ya existía y no se entrenó nada
    await call(t, "PUT", "/training/days", { days: [0, 2, 4] });
    expect(await kinds()).toEqual(["over_commit"]);
  });
  it("la misma pregunta tres veces o más la detecta el servidor por tema y solo guarda el tema", async () => {
    const reply = (text: string) => ({ route: "scenario", scenario: "K", intervention: "EDU", user_intent: "entender", visible_text: text, evidence_from_message: "arroz", proposed_action: null, memory_candidates: [], source_ids: [] });
    const f = fake([reply("Veamos."), reply("Veamos otra vez."), reply("Veamos la tercera.")]); app = mk(f.p);
    const t = await ready("b6@a.co"); await call(t, "POST", "/coach/consent", { kind: "coach_ai", accepted: true });
    for (let i = 0; i < 2; i++) { expect((await call(t, "POST", "/coach/message", { text: "¿El arroz engorda?" })).statusCode).toBe(200); clock = new Date(clock.getTime() + 60_000); }
    expect(await kinds()).toEqual([]); // dos veces todavía no
    expect((await call(t, "POST", "/coach/message", { text: "¿El arroz engorda?" })).statusCode).toBe(200);
    const r = (await db.select().from(schema.behaviorEvents)).filter((x) => x.kind === "repeat_question");
    expect(r).toHaveLength(1); expect(r[0]!.topic).toMatch(/^myth_/); expect(r[0]!.reason).toBeNull();
  });
  it("bajo D10 no se registran los eventos de comida (plato fuera de plan, plato editado)", async () => {
    const t = await ready("b7@a.co"); const uid = await uidOf();
    await call(t, "POST", "/protection/check", { text: "me provoqué el vómito después de cenar" });
    expect(await recordBehavior(db, uid, "off_plan_plate", clock)).toBe(false);
    expect(await recordBehavior(db, uid, "plate_edit", clock)).toBe(false);
    await call(t, "POST", "/life-events", { type: "calle" });
    expect(await kinds()).toEqual([]);
    expect(await recordBehavior(db, uid, "rest", clock)).toBe(true); // lo que no es comida sí
  });
  it("entran en la descarga y se borran con la cuenta; /admin ve solo conteos por tipo", async () => {
    const t = await ready("b8@a.co"); const u2 = await ready("b9@a.co"); void u2;
    const uid = await uidOf(); await recordBehavior(db, uid, "rest", clock);
    const ex = (await call(t, "GET", "/me/export")).json();
    expect(ex.data.behavior_events).toHaveLength(1); expect(ex.data.weekly_experiments).toEqual([]);
    const a = (await app.inject({ method: "GET", url: "/admin/alfa", headers: { "x-admin-key": "clave-de-prueba-1234567890" } })).json();
    expect(a.behavior.rest).toEqual({ events: 1, people: 1 }); expect(a.behavior.return).toEqual({ events: 0, people: 0 });
    expect(JSON.stringify(a.behavior)).not.toMatch(/reason|topic|day|weekday/);
    expect((await call(t, "DELETE", "/me", { confirm: "BORRAR" })).statusCode).toBe(200);
    expect(await kinds()).toEqual([]);
  });
  it("el coach recibe lo mínimo: la conducta más reciente, el experimento y el antecedente; nunca el historial", async () => {
    const t = await ready("b10@a.co"); const uid = await uidOf();
    await recordBehavior(db, uid, "partial_session", clock); await recordBehavior(db, uid, "rest", clock);
    clock = new Date("2026-12-08T17:00:00Z"); await recordBehavior(db, uid, "return", clock);
    await call(t, "PUT", "/assessment", { ...BASE, planBreaksWhen: "salgo_tarde" });
    await db.insert(schema.weeklyExperiments).values({ userId: uid, weekStart: "2026-12-07", experiment: "version_corta" });
    const c = await behaviorContext(db, uid, clock);
    expect(c.latest).toEqual({ kind: "return", text: "Volvió hoy después de unos días.", improvement: true });
    expect(c.experiment).toBe("Si salgo tarde, hago la versión corta"); expect(c.antecedent).toBe("Salgo tarde del trabajo");
    expect(Object.keys(c).sort()).toEqual(["antecedent", "experiment", "latest"]);
  });
  it("domingo funcional: el experimento elegido rige la semana siguiente, se cierra con su resultado y el coach lo ve", async () => {
    const t = await ready("b9@a.co");
    expect((await call(t, "PUT", "/experiment", { experiment: "texto libre" })).statusCode).toBe(400);
    expect((await call(t, "PUT", "/experiment/result", { result: "si" })).statusCode).toBe(404);
    expect((await call(t, "PUT", "/experiment", { experiment: "dejar_listo" })).statusCode).toBe(200);
    let g = (await call(t, "GET", "/experiment")).json();
    expect(g.current).toBeNull(); expect(g.next).toMatchObject({ id: "dejar_listo" }); expect(g.options).toHaveLength(5);
    clock = new Date("2026-12-14T17:00:00Z"); // la semana siguiente
    g = (await call(t, "GET", "/experiment")).json();
    expect(g.current).toMatchObject({ id: "dejar_listo", result: null });
    expect((await call(t, "PUT", "/experiment/result", { result: "a_medias" })).statusCode).toBe(200);
    expect((await call(t, "GET", "/experiment")).json().current).toMatchObject({ result: "a_medias" });
    expect((await call(t, "PUT", "/experiment/result", { result: "genial" })).statusCode).toBe(400);
  });
});
