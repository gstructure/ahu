import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { setEnergyReview } from "@ahu/engine";
import { buildApp, type Mailer } from "../src/app.ts";
import { createTestDb, schema, type Db } from "../src/db.ts";

const BASE = {
  ageYears: 35, sex: "male", heightCm: 175, weightKg: 90, workType: "sentado", pregnancyOrPostpartum: "no", concerningSymptoms: "no", knownConditionOrProfessionalRestriction: "no", currentPain: "no", pastInjuryStatus: "none",
  experience: "recent_continuous", experienceLevel: "active_lt6m", place: "gym", daysPerWeek: 3, minutes: 45,
  equipment: ["dumbbells", "adjustable_bench", "stable_support", "seat_with_back", "floor_space", "firm_chair", "cable_pulley", "leg_press"],
};
let db: Db; let sent: Record<string, string>; let app: ReturnType<typeof buildApp>;
const call = (t: string, method: "GET" | "POST" | "PUT", url: string, payload?: unknown, headers: Record<string, string> = {}) =>
  app.inject({ method, url, payload: payload as object, headers: { authorization: `Bearer ${t}`, ...headers } });
async function ready(email: string, over: object = {}) {
  await db.insert(schema.invitations).values({ email }).onConflictDoNothing();
  await app.inject({ method: "POST", url: "/auth/request-link", payload: { email } });
  const t = (await app.inject({ method: "POST", url: "/auth/verify", payload: { token: sent[email] } })).json().token as string;
  await call(t, "PUT", "/assessment", { ...BASE, ...over });
  const p = (await call(t, "POST", "/plan/propose")).json();
  await call(t, "POST", `/plan/${p.id}/accept`, { consentTextVersion: "aviso-1.0", accepted: true }, { "idempotency-key": `plan-${email}-0001` });
  return t;
}
const approve = () => setEnergyReview({ status: "approved", reviewer: "Revisor externo R-01", reviewedAt: "2026-12-10" });
beforeEach(async () => { setEnergyReview({ status: "pending", reviewer: null, reviewedAt: null }); db = await createTestDb(); sent = {}; const mailer: Mailer = { async sendLoginLink(e, t) { sent[e] = t; } }; app = buildApp({ db, mailer, allowDemo: true }); });
afterEach(() => setEnergyReview({ status: "approved", reviewer: "Revisor externo R-01", reviewedAt: "2026-12-06" }));

describe("conteo de calorías (API)", () => {
  it("mientras la revisión profesional esté pendiente no se ofrece en ninguna pantalla", async () => {
    const t = await ready("e1@a.co");
    const r = await call(t, "POST", "/knowledge/dec_comida/decide", { option: "calorias" });
    expect(r.statusCode).toBe(409); expect(r.json().message).toMatch(/revisión profesional/);
    expect((await call(t, "GET", "/energy")).json()).toMatchObject({ counting: false });
    expect((await call(t, "GET", "/energy/today")).json()).toEqual({ active: false });
    const opts = (await call(t, "GET", "/knowledge")).json().cards.find((c: { id: string }) => c.id === "dec_comida").options;
    expect(opts.find((o: { id: string }) => o.id === "calorias")).toMatchObject({ eligible: false });
  });
  it("aprobado y elegible: la referencia la calcula el motor, con piso y macros si elige macros", async () => {
    approve(); const t = await ready("e2@a.co");
    expect((await call(t, "POST", "/knowledge/dec_comida/decide", { option: "calorias" })).statusCode).toBe(200);
    const e = (await call(t, "GET", "/energy")).json();
    expect(e.counting).toBe(true); expect(e.plan.targetKcal % 10).toBe(0); expect(e.plan.targetKcal).toBeGreaterThanOrEqual(1500); expect(e.plan.macros).toBeNull();
    await call(t, "POST", "/knowledge/dec_comida/decide", { option: "macros" });
    expect((await call(t, "GET", "/energy")).json().plan.macros.proteinG).toBeGreaterThan(100);
  });
  it("falta la estatura: no se ofrece y se dice qué dato falta", async () => {
    approve(); const t = await ready("e3@a.co", { heightCm: undefined });
    const r = await call(t, "POST", "/knowledge/dec_comida/decide", { option: "calorias" });
    expect(r.statusCode).toBe(409);
    const opts = (await call(t, "GET", "/knowledge")).json().cards.find((c: { id: string }) => c.id === "dec_comida").options;
    expect(opts.find((o: { id: string }) => o.id === "calorias").unavailable).toBeTruthy();
  });
  it("IMC menor de 20, embarazo/posparto y cribado en espera: no disponible", async () => {
    approve();
    const light = await ready("e4@a.co", { weightKg: 58 }); expect((await call(light, "POST", "/knowledge/dec_comida/decide", { option: "calorias" })).statusCode).toBe(409);
    const preg = await ready("e5@a.co", { sex: "female", pregnancyOrPostpartum: "yes" }); expect((await call(preg, "POST", "/knowledge/dec_comida/decide", { option: "calorias" })).statusCode).toBe(409);
    const held = await ready("e6@a.co", { currentPain: "yes" }); expect((await call(held, "POST", "/knowledge/dec_comida/decide", { option: "calorias" })).statusCode).toBe(409);
  });
  it("menor de 18: el cribado lo deja fuera y el conteo no se ofrece", async () => {
    approve(); const t = await ready("e7@a.co", { ageYears: 17 });
    expect((await call(t, "POST", "/knowledge/dec_comida/decide", { option: "calorias" })).statusCode).toBe(409);
  });
  it("D10: la meta desaparece de todas las pantallas sin rastro, el modo pasa a «sin números» y los datos se conservan", async () => {
    approve(); const t = await ready("e8@a.co");
    await call(t, "POST", "/knowledge/dec_comida/decide", { option: "calorias" });
    expect((await call(t, "GET", "/energy")).json().counting).toBe(true);
    await call(t, "POST", "/protection/check", { text: "me provoqué el vómito después de cenar" });
    const e = (await call(t, "GET", "/energy")).json();
    expect(e).toEqual({ counting: false, mode: "mano", needsWork: false }); // sin plan, sin motivo, sin rastro
    expect((await call(t, "GET", "/energy/today")).json()).toEqual({ active: false });
    const [a] = (await db.select().from(schema.assessments)).sort((x, y) => y.version - x.version);
    expect((a!.data as { foodMode: string; weightKg: number; heightCm: number }).foodMode).toBe("mano");
    expect((a!.data as { weightKg: number }).weightKg).toBe(90); // los datos se conservan
    const bm = (await db.select().from(schema.beliefMap)).find((r) => r.cardId === "dec_comida");
    expect(bm?.decisionOption).toBe("calorias");
    const opts = (await call(t, "GET", "/knowledge")).json().cards.find((c: { id: string }) => c.id === "dec_comida").options.map((o: { id: string }) => o.id);
    expect(opts).toEqual(["mano", "plato"]);
  });
  it("cambio de modo: volver a «sin números» apaga la referencia", async () => {
    approve(); const t = await ready("e9@a.co");
    await call(t, "POST", "/knowledge/dec_comida/decide", { option: "calorias" });
    await call(t, "POST", "/knowledge/dec_comida/decide", { option: "mano" });
    expect((await call(t, "GET", "/energy/today")).json()).toEqual({ active: false });
  });
  it("«Hoy llevas…»: cuenta solo lo comido, avisa registro parcial y nunca juzga; un día alto lo dice con calma", async () => {
    approve(); const t = await ready("e10@a.co");
    await call(t, "POST", "/knowledge/dec_comida/decide", { option: "calorias" });
    const t0 = (await call(t, "GET", "/energy/today")).json();
    expect(t0).toMatchObject({ active: true, eatenKcal: 0, partial: false }); expect(t0.line).toMatch(/^Hoy llevas ≈ 0 de tu referencia de \d+\.$/);
    const save = async (sel: object, key: string) => (await call(t, "POST", "/plates", { selection: sel }, { "idempotency-key": key })).json();
    const sel = (size: string) => ({ dishId: "churrasco", size, beverage: { status: "none" }, meal: null });
    const p1 = await save(sel("XG"), "plate-e10-0001");
    expect((await call(t, "GET", "/energy/today")).json().eatenKcal).toBe(0); // guardar no es comer
    expect((await call(t, "GET", "/energy/today")).json().partial).toBe(true);
    await call(t, "POST", `/plates/${p1.id}/eaten`);
    const big = (await call(t, "GET", "/energy/today")).json();
    expect(big.eatenKcal).toBeGreaterThan(700); expect(big.line).not.toMatch(/te pasaste|compens/i);
    const p2 = await save(sel("XG"), "plate-e10-0002"); await call(t, "POST", `/plates/${p2.id}/eaten`);
    const p3 = await save(sel("XG"), "plate-e10-0003"); await call(t, "POST", `/plates/${p3.id}/eaten`);
    const hi = (await call(t, "GET", "/energy/today")).json();
    expect(hi.over).toBe(true); expect(hi.line).toContain("Hoy fue un día más alto. Mañana sigue tu plan normal."); expect(hi.remaining).toBe(0);
  });
  it("una persona que ya no es elegible (D10 en los últimos 90 días) no ve el conteo aunque el estado ya sea estándar", async () => {
    approve(); const t = await ready("e11@a.co");
    await db.insert(schema.protectionLog).values({ userId: (await db.select().from(schema.users)).find((u) => u.email === "e11@a.co")!.id, fromMode: "standard", toMode: "support_only", reasonCode: "PURGE_REPORTED", actor: "system", rulesVersion: "d10-3", at: new Date(Date.now() - 30 * 86_400_000) });
    expect((await call(t, "POST", "/knowledge/dec_comida/decide", { option: "calorias" })).statusCode).toBe(409);
    await db.update(schema.protectionLog).set({ at: new Date(Date.now() - 100 * 86_400_000) });
    expect((await call(t, "POST", "/knowledge/dec_comida/decide", { option: "calorias" })).statusCode).toBe(200); // pasaron más de 90 días
  });
});
