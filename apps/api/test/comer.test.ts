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

describe("v5 · estado de la guía de comer (en el servidor)", () => {
  it("empieza sin iniciar, se retoma en el paso guardado y «Registrar directamente» la deja en pausa", async () => {
    const t = await login("a@a.co");
    expect((await call(t, "GET", "/nutrition/guide")).json()).toEqual({ status: "not_started", step: "elegir", deferredAt: null });
    expect((await call(t, "PUT", "/nutrition/guide", { status: "in_progress", step: "aprende" })).json()).toMatchObject({ status: "in_progress", step: "aprende" });
    expect((await call(t, "GET", "/nutrition/guide")).json()).toMatchObject({ status: "in_progress", step: "aprende" });
    const d = (await call(t, "PUT", "/nutrition/guide", { status: "in_progress", deferred: true })).json();
    expect(d.deferredAt).toBeTruthy(); expect(d.step).toBe("aprende");
    expect((await call(t, "PUT", "/nutrition/guide", { status: "completed" })).json()).toMatchObject({ status: "completed", deferredAt: null });
    expect((await call(t, "PUT", "/nutrition/guide", { status: "otra" })).statusCode).toBe(400);
  });
  it("practicar la guía no crea registros de comida", async () => {
    const t = await login("a@a.co");
    await call(t, "PUT", "/nutrition/guide", { status: "in_progress", step: "guarda" });
    expect(await db.select().from(schema.plateSelections)).toHaveLength(0);
    expect(await db.select().from(schema.customPlates)).toHaveLength(0);
  });
});

describe("v5 · una sola resolución de cómo se ve la comida", () => {
  it("un perfil nuevo empieza en Mano, sin cifras; «Elegir» cambia el modo y las cifras aparecen", async () => {
    const t = await login("a@a.co"); await call(t, "PUT", "/assessment", COMPLETE);
    expect((await call(t, "GET", "/nutrition/profile")).json()).toMatchObject({ foodMode: "mano", numbersVisible: false, protected: false, whoCooks: "me" });
    const sel = { dishId: "encebollado", size: "M", beverage: { status: "none" }, meal: null };
    expect((await call(t, "POST", "/nutrition/compute", { selection: sel })).json().view.numbersHidden).toBe(true);
    const r = (await call(t, "PUT", "/nutrition/food-mode", { mode: "calorias" })).json();
    expect(r.requested).toBe("calorias"); expect(r.foodMode).toBe("plato"); expect(r.pendingReview).toBe(true); // el conteo diario espera la revisión profesional
    expect((await call(t, "GET", "/nutrition/profile")).json()).toMatchObject({ foodMode: "plato", numbersVisible: true });
    expect((await call(t, "POST", "/nutrition/compute", { selection: sel })).json().view.numbersHidden).toBe(false);
    expect((await call(t, "PUT", "/nutrition/food-mode", { mode: "mano" })).json().foodMode).toBe("mano");
  });
  it("bajo D10: solo Mano; elegir Macros/Calorías se rechaza y ni reveal ni la URL restauran cifras", async () => {
    const t = await login("a@a.co"); await call(t, "PUT", "/assessment", COMPLETE);
    await call(t, "PUT", "/nutrition/prefs", { numbersVisible: true });
    await call(t, "POST", "/protection/check", { text: "No ceno para castigarme" });
    expect((await call(t, "GET", "/nutrition/profile")).json()).toMatchObject({ foodMode: "mano", numbersVisible: false, protected: true });
    expect((await call(t, "PUT", "/nutrition/food-mode", { mode: "macros" })).statusCode).toBe(403);
    expect((await call(t, "PUT", "/nutrition/food-mode", { mode: "calorias" })).statusCode).toBe(403);
    const sel = { dishId: "encebollado", size: "M", beverage: { status: "none" }, meal: null };
    const c = await call(t, "POST", "/nutrition/compute", { selection: sel, reveal: true });
    expect(c.json().view.numbersHidden).toBe(true); expect(JSON.stringify(c.json().view)).not.toMatch(NUMBERS);
    const p = await call(t, "POST", "/nutrition/parts/compute", { parts: [{ id: "arroz", qty: 1 }], reveal: true });
    expect(p.json().numbersHidden).toBe(true); expect(JSON.stringify(p.json())).not.toMatch(NUMBERS);
  });
});

describe("v5 · armar por partes", () => {
  it("separa las partes con reglas del servidor y ofrece cantidades reales", async () => {
    const t = await login("a@a.co");
    const r = (await call(t, "POST", "/nutrition/parts/analyze", { text: "arroz con menestra y pollo apanado" })).json();
    expect(r.parts.map((p: { componentId: string }) => p.componentId)).toEqual(["arroz", "menestra", "pollo_apanado"]);
    expect(r.parts[0].options.map((o: { qty: number }) => o.qty)).toContain(2);
  });
  it("una parte desconocida se guarda sin cifras, cuenta una vez por persona y sale en /admin", async () => {
    const t = await login("a@a.co"); const b = await login("b@b.co");
    const r = (await call(t, "POST", "/nutrition/parts/analyze", { text: "arroz, ensalada de chochos" })).json();
    expect(r.parts[1]).toMatchObject({ componentId: null, normalized: "ensalada chochos", options: [] });
    await call(t, "POST", "/nutrition/parts/analyze", { text: "ensalada de chochos" }); // la misma persona no cuenta dos veces
    await call(b, "POST", "/nutrition/parts/analyze", { text: "Ensalada de Chochos" });
    const list = (await app.inject({ method: "GET", url: "/admin/missing-items", headers: { "x-admin-key": "clave-del-responsable" } })).json();
    expect(list).toEqual([expect.objectContaining({ name: "ensalada chochos", people: 2 })]);
    expect((await db.select().from(schema.events).where(eq(schema.events.name, "missing_item")))[0]!.props).toEqual({ name_normalized: "ensalada chochos" });
    await call(t, "PUT", "/nutrition/prefs", { numbersVisible: true });
    const c = (await call(t, "POST", "/nutrition/parts/compute", { parts: [{ id: "arroz", qty: 1 }], unknown: ["ensalada chochos"] })).json();
    expect(c.complete).toBe(false); expect(c.unknown).toEqual(["ensalada chochos"]);
    expect(c.total.est.kcal).toBeGreaterThan(100); // solo suma lo que sí tiene datos
    expect(c.rows).toHaveLength(1);
  });
  it("la cantidad cambia el cálculo y se guarda, se repite y se borra; entra en la exportación", async () => {
    const t = await login("a@a.co"); await call(t, "PUT", "/nutrition/prefs", { numbersVisible: true });
    const one = (await call(t, "POST", "/nutrition/parts/compute", { parts: [{ id: "arroz", qty: 1 }] })).json().total.est.kcal;
    const two = (await call(t, "POST", "/nutrition/parts/compute", { parts: [{ id: "arroz", qty: 2 }] })).json().total.est.kcal;
    expect(two).toBeGreaterThan(one);
    const saved = (await call(t, "POST", "/plates/custom", { parts: [{ id: "arroz", qty: 2 }, { id: "pollo", qty: 1 }], unknown: ["encurtido"], ate: true })).json();
    expect(saved.name).toBe("arroz + pollo (pechuga asada) + encurtido"); expect(saved.eaten).toBe(true); expect(saved.view.complete).toBe(false);
    expect((await call(t, "GET", "/plates/custom")).json()).toHaveLength(1);
    expect((await call(t, "GET", "/me/export")).json().data.custom_plates).toHaveLength(1);
    expect((await call(t, "POST", "/plates/custom", { parts: [], unknown: [] })).statusCode).toBe(400);
    expect((await call(t, "DELETE", `/plates/custom/${saved.id}`)).statusCode).toBe(200);
    expect((await call(t, "GET", "/plates/custom")).json()).toHaveLength(0);
  });
  it("ids inventados y nombres con símbolos se rechazan", async () => {
    const t = await login("a@a.co");
    expect((await call(t, "POST", "/nutrition/parts/compute", { parts: [], unknown: ["<script>"] })).statusCode).toBe(400);
    const r = (await call(t, "POST", "/nutrition/parts/compute", { parts: [{ id: "inventado", qty: 1 }] })).json();
    expect(r.rows).toHaveLength(0);
  });
});
