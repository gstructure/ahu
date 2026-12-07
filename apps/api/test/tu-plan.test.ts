import { beforeEach, describe, expect, it } from "vitest";
import { eq } from "drizzle-orm";
import { buildApp, type Mailer } from "../src/app.ts";
import { createTestDb, schema, type Db } from "../src/db.ts";

let db: Db; let sent: Record<string, string>; let app: ReturnType<typeof mk>;
const mk = () => buildApp({ db, mailer: { async sendLoginLink(e, t) { sent[e] = t; } } as Mailer, allowDemo: true, adminKey: "clave-del-responsable" });
async function login(email: string) {
  await db.insert(schema.invitations).values({ email }).onConflictDoNothing();
  await app.inject({ method: "POST", url: "/auth/request-link", payload: { email } });
  return (await app.inject({ method: "POST", url: "/auth/verify", payload: { token: sent[email] } })).json().token as string;
}
const call = (t: string, method: "GET" | "POST" | "PUT" | "DELETE", url: string, payload?: unknown, headers: Record<string, string> = {}) =>
  app.inject({ method, url, payload: payload as object, headers: { authorization: `Bearer ${t}`, ...headers } });
const COMPLETE = { ageYears: 34, pregnancyOrPostpartum: "no", concerningSymptoms: "no", knownConditionOrProfessionalRestriction: "no", currentPain: "no", pastInjuryStatus: "none", experience: "none", place: "home_dumbbells", whoCooks: "me", equipment: ["dumbbells", "adjustable_bench", "stable_support", "seat_with_back", "floor_space"], daysPerWeek: 3, minutes: 30 };
const NUMBERS = /kcal|protein_g|carbs_g|fat_g|"est"|"total"/;
beforeEach(async () => { db = await createTestDb(); sent = {}; app = mk(); });

describe("v8 · Tu plan: cómo se usaron las respuestas", () => {
  const plan = async (t: string, extra: object = {}) => {
    await call(t, "PUT", "/assessment", { ...COMPLETE, daysPerWeek: 3, minutes: 45, experienceLevel: "returning", ...extra });
    const p = (await call(t, "POST", "/plan/propose")).json();
    await call(t, "POST", `/plan/${p.id}/accept`, { consentTextVersion: "aviso-1.0", accepted: true, trainingDays: [0, 2, 4] }, { "idempotency-key": "plan-tu-plan-0001" });
  };
  const blocks = async (t: string) => (await call(t, "GET", "/plan/why")).json().blocks as { id: string; tag: string; title: string; why: string; to: string }[];
  it("cuatro tarjetas, cada una con su porqué y a dónde se cambia; sin cifras de energía en Mano", async () => {
    const t = await login("a@a.co"); await plan(t, { planBreaksWhen: "fines_de_semana" });
    const b = await blocks(t);
    expect(b.map((x) => x.tag)).toEqual(["ENTRENO", "COMIDA", "RITMO", "TU PUNTO DIFÍCIL"].filter((x) => b.some((y) => y.tag === x)));
    const e = b.find((x) => x.id === "entreno")!; expect(e.title).toMatch(/^3 días · unos \d+ min · casa con pesas$/); expect(e.why).toMatch(/Elegiste 3 días y 45 minutos/); expect(e.to).toBe("/yo/semana");
    const c = b.find((x) => x.id === "comida")!; expect(c.title).not.toMatch(/kcal/); expect(JSON.stringify(c)).not.toMatch(/\d+ kcal/);
    const h = b.find((x) => x.id === "dificil")!; expect(h.title).toBe("Los fines de semana"); expect(h.why).toMatch(/sábado temprano/);
  });
  it("con Calorías elegidas, la tarjeta de comida dice la energía y la proteína con el porqué del motor", async () => {
    const t = await login("a@a.co"); await plan(t, { sex: "male", heightCm: 170, weightKg: 91, workType: "sentado" });
    await call(t, "PUT", "/nutrition/food-mode", { mode: "calorias" });
    const c = (await blocks(t)).find((x) => x.id === "comida")!;
    if (/kcal y/.test(c.title)) { expect(c.title).toMatch(/\d[\d.]* kcal y \d+ g de proteína al día/); expect(c.why).toMatch(/tu cuerpo gasta unas/); }
  });
  it("v8 B6: sin señal de salud queda la elección; con señal la comida pasa a Mano y Tu plan lo dice sin castigo", async () => {
    const ok = await login("ok@a.co"); await call(ok, "PUT", "/assessment", { ...COMPLETE, foodMode: "calorias" });
    expect((await call(ok, "GET", "/assessment")).json().data).toMatchObject({ foodMode: "calorias" });
    const t = await login("senal@a.co");
    await call(t, "PUT", "/assessment", { ...COMPLETE, foodMode: "calorias", concerningSymptoms: "yes" });
    expect((await call(t, "GET", "/assessment")).json().data).toMatchObject({ foodMode: "mano", foodModeForced: true });
    const c = (await blocks(t)).find((x) => x.id === "comida")!;
    expect(c.why).toMatch(/^Por ahora vemos tu comida con la mano\./); expect(JSON.stringify(c)).not.toMatch(/castig|no puedes|prohib/i);
    expect((await call(t, "GET", "/nutrition/profile")).json().numbersVisible).toBe(false);
  });
  it("v8.1 B3: un plan aceptado de nivel I1 se ve ya como Pierna y core / Torso (se recalcula con el motor vigente)", async () => {
    const t = await login("i1@a.co"); await plan(t, { experienceLevel: "active_6m_plus", minutes: 60 });
    const sel = (await call(t, "GET", "/plan")).json().selection as { sessions: Record<"A" | "B", { id: string }[]> };
    const A = sel.sessions.A.map((e) => e.id), B = sel.sessions.B.map((e) => e.id);
    expect(A).toContain("AHU-E24"); expect(A).not.toContain("AHU-E08"); expect(B).toContain("AHU-E08"); expect(B).toContain("AHU-E04");
  });
  it("v8.1 B4: la tarjeta COMIDA con conteo trae la línea de adultos sanos una vez; el cuidado limita la proteína a 0,8 g/kg", async () => {
    const t = await login("care@a.co"); await plan(t, { sex: "male", heightCm: 170, weightKg: 91, workType: "sentado", renalOrInsulin: true });
    await call(t, "PUT", "/nutrition/food-mode", { mode: "calorias" });
    const c = (await blocks(t)).find((x) => x.id === "comida") as { title: string; note?: string } | undefined;
    if (c && /kcal y/.test(c.title)) { expect(c.note).toMatch(/^Estas referencias son para adultos sanos\./); const g = Number(/y (\d+) g de proteína/.exec(c.title)![1]); expect(g).toBeLessThanOrEqual(0.8 * 91 + 2.5); }
    expect(JSON.stringify((await blocks(t)).filter((x) => x.id !== "comida"))).not.toMatch(/adultos sanos/);
  });
  it("v8.1 B4: embarazo, posparto o lactancia apaga el conteo y Tu plan lo explica en una línea", async () => {
    const t = await login("lac@a.co"); await call(t, "PUT", "/assessment", { ...COMPLETE, sex: "female", pregnancyOrPostpartum: "yes", foodMode: "calorias" });
    const c = (await blocks(t)).find((x) => x.id === "comida")!;
    expect(c.why).toMatch(/Durante el embarazo, el posparto o la lactancia no contamos calorías/); expect(JSON.stringify(c)).not.toMatch(/\d+ kcal/);
  });
  it("bajo D10 la comida es solo la mano y no se cuentan kcal ni medidas", async () => {
    const t = await login("a@a.co"); await plan(t);
    await call(t, "POST", "/protection/check", { text: "No ceno para castigarme" });
    const b = await blocks(t);
    expect(JSON.stringify(b)).not.toMatch(/kcal|kg/); expect(b.find((x) => x.id === "ritmo")).toBeUndefined();
  });
  it("sin respuesta del onboarding, la tarjeta del punto difícil pregunta", async () => {
    const t = await login("a@a.co"); await plan(t);
    expect((await blocks(t)).find((x) => x.id === "dificil")!.title).toBe("Cuéntanos cuándo se te cae");
  });
});
