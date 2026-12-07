import { beforeEach, describe, expect, it } from "vitest";
import { buildApp, type Mailer } from "../src/app.ts";
import { createTestDb, schema, type Db } from "../src/db.ts";

let db: Db; let sent: Record<string, string>; let clock: Date; let app: ReturnType<typeof mk>;
const mk = () => buildApp({ db, mailer: { async sendLoginLink(e, t) { sent[e] = t; } } as Mailer, allowDemo: true, now: () => clock });
async function login(email: string) {
  await db.insert(schema.invitations).values({ email }).onConflictDoNothing();
  await app.inject({ method: "POST", url: "/auth/request-link", payload: { email } });
  return (await app.inject({ method: "POST", url: "/auth/verify", payload: { token: sent[email] } })).json().token as string;
}
const call = (t: string, method: "GET" | "POST" | "PUT" | "DELETE", url: string, payload?: unknown, headers: Record<string, string> = {}) =>
  app.inject({ method, url, payload: payload as object, headers: { authorization: `Bearer ${t}`, ...headers } });
const COMPLETE = { ageYears: 34, pregnancyOrPostpartum: "no", concerningSymptoms: "no", knownConditionOrProfessionalRestriction: "no", currentPain: "no", pastInjuryStatus: "none", experience: "none", place: "home_dumbbells", whoCooks: "me", equipment: ["dumbbells", "adjustable_bench", "stable_support", "seat_with_back", "floor_space"], daysPerWeek: 3, minutes: 30 };
const NUMBERS = /kcal|proteinG|carbsG|fatG|"target"/;
const sel = (dishId = "encebollado") => ({ dishId, size: "M", beverage: { status: "none" }, meal: null });
beforeEach(async () => { db = await createTestDb(); sent = {}; clock = new Date("2026-12-06T18:00:00Z"); app = mk(); }); // 13:00 en Guayaquil

async function user(mode: "calorias" | "mano" = "calorias") {
  const t = await login("a@a.co"); await call(t, "PUT", "/assessment", COMPLETE);
  await call(t, "PUT", "/body/profile", { sex: "male", heightCm: 175 });
  await call(t, "PUT", "/body/baseline", { weightKg: 90, waistCm: 92 });
  await call(t, "PUT", "/nutrition/food-mode", { mode });
  return t;
}
const save = async (t: string, s = sel(), moment?: string, eaten = true) => {
  const r = (await call(t, "POST", "/plates", { selection: s, ...(moment ? { moment } : {}) }, { "idempotency-key": `k-${Math.random().toString(36).slice(2)}-xxxx` })).json();
  if (eaten) await call(t, "POST", `/plates/${r.id}/eaten`);
  return r.id as string;
};

describe("v8 · el registro del día", () => {
  it("sin comidas: la meta del día sale del motor y no hay nada anotado", async () => {
    const t = await user(); const d = (await call(t, "GET", "/day")).json();
    expect(d.mode).toBe("numeros"); expect(d.target.kcal).toBeGreaterThan(1200); expect(d.target.proteinG).toBeGreaterThan(80);
    expect(d.entries).toEqual([]); expect(d.eaten.kcal).toBe(0); expect(d.suggestedMoment).toBe("almuerzo");
  });
  it("guardar suma al día con su momento y su hora; «Lo voy a comer» no suma hasta que se come", async () => {
    const t = await user();
    const id = await save(t, sel("encebollado"), "desayuno");
    await save(t, sel("seco_pollo"), "almuerzo", false);
    const d = (await call(t, "GET", "/day")).json();
    expect(d.entries.map((e: { moment: string }) => e.moment)).toEqual(["desayuno", "almuerzo"]);
    expect(d.entries[0].at).toMatch(/^\d\d:\d\d$/); expect(d.entries[0].kcal).toBeGreaterThan(300);
    expect(d.entries[1].eaten).toBe(false);
    expect(d.eaten.kcal).toBe(d.entries[0].kcal); // solo lo comido
    expect(d.remaining.kcal).toBe(Math.max(0, Math.round((d.target.kcal - d.eaten.kcal) / 10) * 10));
    expect(d.line).toMatch(/^Desayuno anotado\. Te quedan unas [\d.]+ kcal y \d+ g de proteína para lo que resta del día\.$/);
    await call(t, "POST", `/plates/${d.entries[1].id}/eaten`);
    expect((await call(t, "GET", "/day")).json().line).toMatch(/^Desayuno y almuerzo anotados\./);
    // borrar una comida la saca del día
    expect((await call(t, "DELETE", `/plates/${id}`)).statusCode).toBe(200);
    expect((await call(t, "GET", "/day")).json().entries).toHaveLength(1);
  });
  it("sin momento se deduce de la hora de Guayaquil", async () => {
    const t = await user(); clock = new Date("2026-12-06T13:30:00Z"); // 08:30
    await save(t); expect((await call(t, "GET", "/day")).json().entries[0].moment).toBe("desayuno");
  });
  it("las comidas armadas por partes también suman, con su momento", async () => {
    const t = await user();
    await call(t, "POST", "/plates/custom", { parts: [{ id: "arroz", qty: 2 }, { id: "menestra", qty: 1 }], unknown: [], ate: true, moment: "merienda" });
    const d = (await call(t, "GET", "/day")).json();
    expect(d.entries[0]).toMatchObject({ kind: "custom", moment: "merienda", eaten: true }); expect(d.eaten.kcal).toBeGreaterThan(300);
  });
  it("si el día pasa la meta, la línea es neutra, sin culpa ni «compensar»", async () => {
    const t = await user();
    for (let i = 0; i < 6; i++) await save(t, sel("churrasco"), "almuerzo");
    const d = (await call(t, "GET", "/day")).json();
    expect(d.over).toBe(true); expect(d.line).toMatch(/^Hoy llevas [\d.]+ de [\d.]+ kcal\. Mañana sigue el plan normal\.$/);
    expect(d.line).not.toMatch(/compens|te pasaste|culpa/i);
  });
  it("en modo mano la respuesta no trae ninguna cifra, solo palmas y puños", async () => {
    const t = await user("mano"); await save(t, sel("churrasco"), "almuerzo");
    const d = (await call(t, "GET", "/day")).json();
    expect(d.mode).toBe("mano"); expect(d.goal.palmas).toBeGreaterThan(0); expect(d.entries[0].hands.palmas).toBeGreaterThan(0);
    expect(JSON.stringify(d)).not.toMatch(NUMBERS);
  });
  it("bajo protección D10 nunca hay cifras aunque haya elegido calorías", async () => {
    const t = await user("calorias"); await save(t, sel("churrasco"), "almuerzo");
    await call(t, "POST", "/protection/check", { text: "No ceno para castigarme" });
    const d = (await call(t, "GET", "/day")).json();
    expect(d.mode).toBe("mano"); expect(JSON.stringify(d)).not.toMatch(NUMBERS);
    expect(d.line).not.toMatch(/kcal/);
  });
  it("el momento se valida", async () => {
    const t = await user(); expect((await call(t, "POST", "/plates", { selection: sel(), moment: "cena" }, { "idempotency-key": "k-1234567-xxxx" })).statusCode).toBe(400);
  });
  it("falta un dato: lo dice una vez para pedirlo en Medidas y meta", async () => {
    const t = await login("b@b.co"); await call(t, "PUT", "/assessment", COMPLETE); await call(t, "PUT", "/nutrition/food-mode", { mode: "calorias" });
    const d = (await call(t, "GET", "/day")).json();
    expect(d.mode).toBe("mano"); expect(d.needs.length).toBeGreaterThan(0);
  });
  it("v8 · armar un desayuno con algo que todavía no tenemos: se guarda sin cifras, nunca como cero, y suma lo que sí tiene", async () => {
    const t = await user();
    const r = await call(t, "POST", "/plates/custom", { parts: [{ id: "pan", qty: 1 }, { id: "queso", qty: 1 }], unknown: ["tigrillo", "cafe con leche"], name: "Tigrillo + Café con leche", ate: true, moment: "desayuno" });
    expect(r.statusCode).toBe(201);
    const d = (await call(t, "GET", "/day")).json();
    const e = d.entries.find((x: { id: string }) => x.id === r.json().id);
    expect(e.moment).toBe("desayuno"); expect(e.complete).toBe(false); expect(e.kcal).toBeGreaterThan(0);
    expect(d.partial).toBe(true); expect(d.moments).toEqual(["desayuno"]);
  });
});
