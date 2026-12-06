import { beforeEach, describe, expect, it } from "vitest";
import { eq } from "drizzle-orm";
import { buildApp, type Mailer } from "../src/app.ts";
import { createTestDb, schema, type Db } from "../src/db.ts";

const COMPLETE = {
  ageYears: 34, pregnancyOrPostpartum: "no", concerningSymptoms: "no", knownConditionOrProfessionalRestriction: "no",
  currentPain: "no", pastInjuryStatus: "none", experience: "none", place: "home_dumbbells", whoCooks: "me",
  equipment: ["dumbbells", "adjustable_bench", "stable_support", "seat_with_back", "floor_space"], daysPerWeek: 3, minutes: 30,
};
let db: Db; let sent: Record<string, string>; let clock: Date; let app: ReturnType<typeof mk>;
const mk = () => buildApp({ db, mailer: { async sendLoginLink(e, t) { sent[e] = t; } } as Mailer, allowDemo: true, now: () => clock, reviewAnyDay: true });
type App = ReturnType<typeof mk>;
const at = (day: string) => { clock = new Date(`${day}T12:00:00Z`); };
async function login(a: App, email: string) {
  await db.insert(schema.invitations).values({ email }).onConflictDoNothing();
  await a.inject({ method: "POST", url: "/auth/request-link", payload: { email } });
  return (await a.inject({ method: "POST", url: "/auth/verify", payload: { token: sent[email] } })).json().token as string;
}
const call = (t: string, method: "GET" | "POST" | "PUT" | "DELETE", url: string, payload?: unknown, headers: Record<string, string> = {}) =>
  app.inject({ method, url, payload: payload as object, headers: { authorization: `Bearer ${t}`, ...headers } });
const uid = async (email = "a@a.co") => (await db.select().from(schema.users).where(eq(schema.users.email, email)))[0]!.id;
const START = "2026-12-06"; // domingo

/** Usuario con línea base de 90 kg, primera revisión cerrada, estatura y sexo cargados. */
async function ready(over: { profile?: boolean; review?: boolean; assessment?: object } = {}) {
  at("2026-11-30"); const t = await login(app, "a@a.co");
  await db.update(schema.authSessions).set({ expiresAt: new Date("2030-01-01") }); // el reloj simulado avanza meses
  await db.update(schema.users).set({ createdAt: clock }).where(eq(schema.users.email, "a@a.co"));
  await call(t, "PUT", "/assessment", over.assessment ?? COMPLETE);
  const p = (await call(t, "POST", "/plan/propose")).json();
  await call(t, "POST", `/plan/${p.id}/accept`, { consentTextVersion: "aviso-1.0", accepted: true }, { "idempotency-key": "plan-a-0001" });
  if (over.profile !== false) await call(t, "PUT", "/body/profile", { sex: "male", heightCm: 175 });
  at(START);
  if (over.review !== false) await call(t, "POST", "/weekly/complete", { weekStart: "2026-11-30", weekend: "skip", next: "keep_all", measure: { kind: "baseline", values: { weightKg: 90, waistCm: 92 } } }, { "idempotency-key": "review-key-0001" });
  else await call(t, "PUT", "/body/baseline", { weightKg: 90, waistCm: 92 });
  return t;
}
const checkin = async (t: string, day: string, kg: number, waist?: number) => { at(day); return call(t, "POST", "/body/checkin", { weightKg: kg, ...(waist ? { waistCm: waist } : {}) }); };
const weekly = (n: number) => `2026-12-${String(6 + 7 * n).padStart(2, "0")}`.replace(/^2026-12-(\d\d)$/, (_m, d) => { const x = Number(d); return x > 31 ? `2027-01-${String(x - 31).padStart(2, "0")}` : `2026-12-${d}`; });

beforeEach(async () => { db = await createTestDb(); sent = {}; app = mk(); });

describe("elegibilidad: la meta la elige la persona, después de la línea base y la primera revisión", () => {
  it("sin línea base: no hay meta y se indica qué falta", async () => {
    at("2026-11-30"); const t = await login(app, "a@a.co"); await call(t, "PUT", "/assessment", COMPLETE);
    expect((await call(t, "GET", "/goal")).json()).toMatchObject({ available: true, goal: null, needs: expect.arrayContaining(["baseline", "height"]) });
    expect((await call(t, "POST", "/goal/preview", { targetKg: 80 })).json()).toMatchObject({ ok: false, reason: "need_weight" });
  });
  it("con línea base y sin primera revisión: ya se puede elegir y ver la meta (primera medida = punto de partida)", async () => {
    const t = await ready({ review: false });
    expect((await call(t, "POST", "/goal/preview", { targetKg: 80 })).statusCode).toBe(200);
    expect((await call(t, "GET", "/goal")).json().needs).toEqual([]);
  });
  it("«Tu meta · tú la eliges»: bajar arma el plan del motor; mantener y fuerza lo retiran; la elección se recuerda", async () => {
    const t = await ready({ review: false });
    const baja = (await call(t, "PUT", "/goal/choice", { kind: "baja" })).json();
    expect(baja).toMatchObject({ available: true, kind: "baja" }); expect(typeof baja.text).toBe("string");
    expect((await call(t, "GET", "/goal")).json().goal).not.toBeNull();
    const man = (await call(t, "PUT", "/goal/choice", { kind: "mantener" })).json();
    expect(man).toMatchObject({ kind: "mantener" }); expect((await call(t, "GET", "/goal")).json().goal).toBeNull();
    expect((await call(t, "GET", "/goal/choice")).json()).toMatchObject({ kind: "mantener" });
    const otra = (await call(t, "PUT", "/goal/choice", { kind: "baja" })).json(); // volver a «Bajar grasa» el mismo día arma el plan otra vez
    expect(otra.text).toMatch(/Primer hito|ritmo/); expect((await call(t, "GET", "/goal")).json().goal).not.toBeNull();
    expect((await call(t, "PUT", "/goal/choice", { kind: "otra" })).statusCode).toBeGreaterThanOrEqual(400);
  });
  it("punto de partida y check-in del mismo día son una sola medida", async () => {
    const t = await ready({ review: false });
    await call(t, "POST", "/body/checkin", { weightKg: 89, waistCm: 91 }); // mismo día que la línea base
    const rows = await db.select().from(schema.bodyMeasures);
    expect(rows).toHaveLength(1); expect(Number(rows[0]!.weightKg)).toBe(89);
  });
  it("sin estatura no se puede aplicar el piso de IMC", async () => {
    const t = await ready({ profile: false });
    expect((await call(t, "POST", "/goal/preview", { targetKg: 80 })).json()).toMatchObject({ ok: false, reason: "need_height" });
  });
  it("menores de 18, y embarazo/posparto (o sin responder): no existe la función", async () => {
    const t = await ready({ assessment: { ...COMPLETE, ageYears: 17 } });
    expect((await call(t, "GET", "/goal")).json()).toEqual({ available: false });
    expect((await call(t, "POST", "/goal", { targetKg: 80 }, { "idempotency-key": "goal-key-0001" })).statusCode).toBeLessThan(500);
    expect(await db.select().from(schema.goals)).toHaveLength(0);
  });
  it("embarazo/posparto sí: no hay meta", async () => {
    at("2026-11-30"); const t = await login(app, "p@p.co"); await call(t, "PUT", "/assessment", { ...COMPLETE, pregnancyOrPostpartum: "yes" });
    expect((await call(t, "GET", "/goal")).json()).toEqual({ available: false });
    expect((await call(t, "POST", "/goal", { targetKg: 70 }, { "idempotency-key": "goal-key-0001" })).statusCode).toBe(403);
  });
});

describe("vista previa y creación", () => {
  it("la vista previa no guarda nada y muestra hitos con fechas; el último es la meta", async () => {
    const t = await ready();
    const r = (await call(t, "POST", "/goal/preview", { targetKg: 80 })).json();
    expect(r).toMatchObject({ ok: true, targetKg: 80, clamped: null });
    expect(r.milestones.length).toBeGreaterThanOrEqual(2); expect(r.milestones.at(-1)).toMatchObject({ isFinal: true, targetKg: 80 });
    expect(await db.select().from(schema.goals)).toHaveLength(0);
  });
  it("las guardas recortan: mujer/hombre bajo el piso de grasa, con el motivo", async () => {
    const t = await ready();
    const r = (await call(t, "POST", "/goal/preview", { targetBodyFatPct: 8, bodyFatPct0: 23 })).json();
    expect(r.clamped).toMatchObject({ reason: "bf_floor" });
    expect(r.milestones.at(-1).bodyFatPct).toBe(12);
  });
  it("crear es idempotente; solo una meta activa; retirar permite crear otra", async () => {
    const t = await ready();
    const a = await call(t, "POST", "/goal", { targetKg: 80 }, { "idempotency-key": "goal-key-0001" }); expect(a.statusCode).toBe(201);
    const b = await call(t, "POST", "/goal", { targetKg: 80 }, { "idempotency-key": "goal-key-0001" }); expect(b.statusCode).toBe(200); expect(b.json().replayed).toBe(true);
    expect((await call(t, "POST", "/goal", { targetKg: 82 }, { "idempotency-key": "goal-key-0002" })).statusCode).toBe(409);
    expect((await call(t, "DELETE", "/goal")).json()).toEqual({ retired: true });
    expect((await call(t, "POST", "/goal", { targetKg: 82 }, { "idempotency-key": "goal-key-0003" })).statusCode).toBe(201);
    expect(await db.select().from(schema.goals)).toHaveLength(2);
  });
  it("una meta que no baja de peso se rechaza (422)", async () => {
    const t = await ready();
    expect((await call(t, "POST", "/goal", { targetKg: 95 }, { "idempotency-key": "goal-key-0001" })).statusCode).toBe(422);
  });
  it("exige una sola meta: peso o % de grasa", async () => {
    const t = await ready();
    expect((await call(t, "POST", "/goal/preview", {})).statusCode).toBe(400);
    expect((await call(t, "POST", "/goal/preview", { targetKg: 80, targetBodyFatPct: 15 })).statusCode).toBe(400);
  });
});

describe("GPS semanal", () => {
  it("siguiendo el plan: logra el hito 1 con dos check-ins seguidos, y la telemetría lleva solo el índice", async () => {
    const t = await ready(); await call(t, "POST", "/goal", { targetKg: 80 }, { "idempotency-key": "goal-key-0001" });
    const kgs = [89, 88, 87, 86.5, 86.4];
    for (const [i, kg] of kgs.entries()) await checkin(t, weekly(i + 1), kg);
    const g = (await call(t, "GET", "/goal")).json().goal;
    expect(g.milestones[0].achievedOn).toBe(weekly(5)); expect(g.next.index).toBe(2); expect(g.reached).toBe(false);
    const ev = (await db.select().from(schema.events)).filter((e) => e.name === "milestone_reached");
    expect(ev.map((e) => e.props)).toEqual([{ index: 1 }]);
    await checkin(t, weekly(6), 86.3); // otro check-in no duplica el evento
    expect((await db.select().from(schema.events)).filter((e) => e.name === "milestone_reached")).toHaveLength(1);
    expect((await db.select().from(schema.goals))[0]!.reachedCount).toBe(1);
  });
  it("telemetría sin valores corporales", async () => {
    const t = await ready(); await call(t, "POST", "/goal", { targetKg: 80 }, { "idempotency-key": "goal-key-0001" });
    for (const [i, kg] of [89, 88, 87, 86.5, 86.4].entries()) await checkin(t, weekly(i + 1), kg);
    const dump = JSON.stringify((await db.select().from(schema.events)).map((e) => [e.name, e.props]));
    expect(dump).toMatch(/goal_created/); expect(dump.replace('"metric":"weight"', "").match(/weight|kg|waist|"target|\d\d\.\d/i)).toBeNull(); // «weight» solo como enumeración de la métrica
  });
  it("semanas lentas: el estado es neutral, la fecha proyectada se mueve y se ofrece ajustar (no se aplica solo)", async () => {
    const t = await ready(); await call(t, "POST", "/goal", { targetKg: 80 }, { "idempotency-key": "goal-key-0001" });
    const initial = (await call(t, "GET", "/goal")).json().goal.projection;
    for (const [i, kg] of [89.9, 89.8, 89.8, 89.7, 89.7, 89.7].entries()) await checkin(t, weekly(i + 1), kg);
    const g = (await call(t, "GET", "/goal")).json().goal;
    expect(g.next.status).toBe("slower"); expect(g.offerAdjust).toBe(true);
    expect(g.projection.latest > initial.latest).toBe(true);
    expect(await db.select().from(schema.goalRevisions)).toHaveLength(0); // nada cambió sin aceptación
    expect(JSON.stringify(g)).not.toMatch(/fail|fracaso|retras|delay/i);
  });
  it("ajustar: solo si el servidor lo ofreció; queda registrada la aceptación explícita; es idempotente y respeta el enfriamiento", async () => {
    const t = await ready(); await call(t, "POST", "/goal", { targetKg: 80 }, { "idempotency-key": "goal-key-0001" });
    expect((await call(t, "POST", "/goal/adjust", { kind: "maintenance" }, { "idempotency-key": "adj-key-0001" })).statusCode).toBe(409);
    for (const [i, kg] of [89.9, 89.8, 89.8, 89.7, 89.7, 89.7].entries()) await checkin(t, weekly(i + 1), kg);
    const before = (await call(t, "GET", "/goal")).json().goal.milestones[0].plannedDate;
    const r = await call(t, "POST", "/goal/adjust", { kind: "maintenance" }, { "idempotency-key": "adj-key-0002" });
    expect(r.statusCode).toBe(200);
    const after = r.json().goal;
    expect(after.milestones[0].plannedDate > before).toBe(true); expect(after.offerAdjust).toBe(false);
    const again = await call(t, "POST", "/goal/adjust", { kind: "maintenance" }, { "idempotency-key": "adj-key-0002" }); expect(again.json().replayed).toBe(true);
    expect(await db.select().from(schema.goalRevisions)).toHaveLength(1);
    expect((await call(t, "POST", "/goal/adjust", { kind: "replan" }, { "idempotency-key": "adj-key-0003" })).statusCode).toBe(409); // enfriamiento
  });
  it("re-planificar: regenera los hitos pendientes desde el peso suavizado", async () => {
    const t = await ready(); await call(t, "POST", "/goal", { targetKg: 80 }, { "idempotency-key": "goal-key-0001" });
    for (const [i, kg] of [89.9, 89.8, 89.8, 89.7, 89.7, 89.7].entries()) await checkin(t, weekly(i + 1), kg);
    const r = (await call(t, "POST", "/goal/adjust", { kind: "replan" }, { "idempotency-key": "adj-key-0001" })).json().goal;
    expect(r.milestones.at(-1)).toMatchObject({ isFinal: true, targetKg: 80 });
    expect(r.milestones[0].plannedDate > weekly(6)).toBe(true);
    const rev = (await db.select().from(schema.goalRevisions))[0]!; expect(rev.kind).toBe("replan"); expect(Number(rev.fromKg)).toBeGreaterThan(85);
  });
});

describe("D10 y modo visual", () => {
  it("D10: la función desaparece sin rastro, no se registran hitos, y el estado se conserva para cuando termine", async () => {
    const t = await ready(); await call(t, "POST", "/goal", { targetKg: 80 }, { "idempotency-key": "goal-key-0001" });
    await db.insert(schema.protectionState).values({ userId: await uid(), mode: "support_only", reasonCode: "x", reasonLevel: "confirmed" });
    expect((await call(t, "GET", "/goal")).json()).toEqual({ available: false });
    expect((await call(t, "POST", "/goal/adjust", { kind: "maintenance" }, { "idempotency-key": "adj-key-0001" })).statusCode).toBe(403);
    expect((await call(t, "POST", "/goal/preview", { targetKg: 78 })).statusCode).toBe(403);
    expect((await db.select().from(schema.goals))).toHaveLength(1); // no se borra nada
    await db.update(schema.protectionState).set({ mode: "standard" }).where(eq(schema.protectionState.userId, await uid()));
    expect((await call(t, "GET", "/goal")).json()).toMatchObject({ available: true, goal: expect.objectContaining({ targetKg: 80 }) });
  });
  it("modo visual: ni kg ni % de grasa salen del servidor; la barra, los estados y las fechas sí", async () => {
    const t = await ready(); await call(t, "POST", "/goal", { targetKg: 80 }, { "idempotency-key": "goal-key-0001" });
    await call(t, "PUT", "/nutrition/prefs", { numbersVisible: false });
    const g = (await call(t, "GET", "/goal")).json().goal;
    expect(g).toMatchObject({ startKg: null, targetKg: null, smoothedKg: null });
    expect(g.milestones.every((m: { targetKg: unknown; bodyFatPct: unknown; plannedDate: string }) => m.targetKg === null && m.bodyFatPct === null && /^\d{4}-/.test(m.plannedDate))).toBe(true);
    expect(g.next.progress).toBe(0);
    const p = (await call(t, "POST", "/goal/preview", { targetKg: 80 })).json();
    expect(p.targetKg).toBeNull(); expect(p.milestones.every((m: { targetKg: unknown }) => m.targetKg === null)).toBe(true);
  });
});
