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
    expect((await call(t, "GET", "/nutrition/guide")).json()).toEqual({ status: "not_started", step: "elegir", deferredAt: null, plate: null });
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

describe("v5 · revisión: el plato se conserva y guardar el avance no activa cifras", () => {
  const sel = { dishId: "arroz_con_pollo", size: "M", beverage: { status: "none" }, meal: null };
  it("el plato elegido vive en el servidor: volver a Comer retoma el mismo paso con el mismo plato", async () => {
    const t = await login("a@a.co");
    const plate = { kind: "dish", dishId: "arroz_con_pollo", size: "M" };
    expect((await call(t, "PUT", "/nutrition/guide", { status: "in_progress", step: "aprende", plate })).json()).toMatchObject({ step: "aprende", plate });
    await call(t, "PUT", "/nutrition/guide", { status: "in_progress", step: "guarda" }); // cambiar de paso sin mandar plato lo conserva
    expect((await call(t, "GET", "/nutrition/guide")).json()).toMatchObject({ step: "guarda", plate });
    const g = { kind: "dish", dishId: "arroz_con_pollo", size: "G" };
    expect((await call(t, "PUT", "/nutrition/guide", { status: "in_progress", step: "guarda", plate: g })).json().plate).toEqual(g);
    // por partes
    const parts = { kind: "parts", parts: [{ id: "arroz", qty: 2 }], unknown: ["tilapia"], name: "Mi plato" };
    expect((await call(t, "PUT", "/nutrition/guide", { status: "in_progress", step: "aprende", plate: parts })).json().plate).toEqual(parts);
    // «Cambiar de plato» y completar lo limpian
    expect((await call(t, "PUT", "/nutrition/guide", { status: "in_progress", step: "elegir" })).json().plate).toBeNull();
    await call(t, "PUT", "/nutrition/guide", { status: "in_progress", step: "aprende", plate });
    expect((await call(t, "PUT", "/nutrition/guide", { status: "completed", step: "guarda" })).json().plate).toBeNull();
  });
  it("rechaza un plato inventado o con campos de más", async () => {
    const t = await login("a@a.co");
    expect((await call(t, "PUT", "/nutrition/guide", { status: "in_progress", step: "aprende", plate: { kind: "dish", dishId: "no_existe", size: "M" } })).statusCode).toBe(400);
    expect((await call(t, "PUT", "/nutrition/guide", { status: "in_progress", step: "aprende", plate: { kind: "parts", parts: [{ id: "nada", qty: 1 }], unknown: [], name: "x" } })).statusCode).toBe(400);
    expect((await call(t, "PUT", "/nutrition/guide", { status: "in_progress", plate: { kind: "dish", dishId: "arroz_con_pollo", size: "M", extra: 1 } })).statusCode).toBe(400);
  });
  it("practicar en Mano y guardar el avance (o «quién cocina») nunca crea una preferencia con cifras", async () => {
    const t = await login("a@a.co"); await call(t, "PUT", "/assessment", COMPLETE);
    await call(t, "PUT", "/nutrition/guide", { status: "in_progress", step: "aprende", plate: { kind: "dish", dishId: "arroz_con_pollo", size: "M" } });
    await call(t, "PUT", "/nutrition/prefs", { whoCooks: "buy_out" });
    await call(t, "PUT", "/nutrition/guide", { status: "completed", step: "guarda" }); // practicar
    expect((await call(t, "GET", "/nutrition/profile")).json()).toMatchObject({ foodMode: "mano", numbersVisible: false });
    const [row] = await db.select().from(schema.userPrefs).where(eq(schema.userPrefs.userId, (await db.select().from(schema.users))[0]!.id));
    expect(row!.numbersVisible).toBeNull(); // todavía no eligió
    const c = await call(t, "POST", "/nutrition/compute", { selection: sel });
    expect(c.json().view.numbersHidden).toBe(true); expect(JSON.stringify(c.json().view)).not.toMatch(NUMBERS);
    // elegir Calorías sí las activa
    await call(t, "PUT", "/nutrition/food-mode", { mode: "calorias" });
    expect((await call(t, "POST", "/nutrition/compute", { selection: sel })).json().view.numbersHidden).toBe(false);
  });
  it("el catálogo dice qué lleva el resto del plato: el arroz con pollo tiene su pollo en la palma", async () => {
    const t = await login("a@a.co");
    const d = (await call(t, "GET", "/nutrition/catalog")).json().dishes.find((x: { id: string }) => x.id === "arroz_con_pollo");
    expect(d.coreHands).toEqual(expect.arrayContaining([expect.objectContaining({ hand: "palma", label: "Pollo" })]));
  });
});

describe("v5 · una sola resolución de cómo se ve la comida", () => {
  it("un perfil nuevo empieza en Mano, sin cifras; «Elegir» cambia el modo y las cifras aparecen", async () => {
    const t = await login("a@a.co"); await call(t, "PUT", "/assessment", COMPLETE);
    expect((await call(t, "GET", "/nutrition/profile")).json()).toMatchObject({ foodMode: "mano", numbersVisible: false, protected: false, whoCooks: "me" });
    const sel = { dishId: "encebollado", size: "M", beverage: { status: "none" }, meal: null };
    expect((await call(t, "POST", "/nutrition/compute", { selection: sel })).json().view.numbersHidden).toBe(true);
    const r = (await call(t, "PUT", "/nutrition/food-mode", { mode: "calorias" })).json();
    expect(r.requested).toBe("calorias"); expect(r.foodMode).toBe("calorias"); expect(r.pendingReview).toBe(false); // R-01 aprobó el conteo diario
    expect((await call(t, "GET", "/nutrition/profile")).json()).toMatchObject({ foodMode: "calorias", numbersVisible: true });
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
  it("R-01: un trago pregunta «¿Con qué lo bajaste?»; sin elegir se suma cola de 200 ml y se dice (con cifras reveladas)", async () => {
    const t = await login("a@a.co");
    const r = (await call(t, "POST", "/nutrition/parts/analyze", { text: "un trago" })).json();
    expect(r.questions.map((q: { id: string }) => q.id)).toContain("trago_mezcla");
    const v = (await call(t, "POST", "/nutrition/parts/compute", { parts: [{ id: "trago", qty: 1 }], unknown: [], reveal: true })).json();
    expect(v.assumedNote).toMatch(/cola de 200 ml/); expect(v.total.est.kcal).toBeGreaterThanOrEqual(175); expect(v.total.est.kcal).toBeLessThanOrEqual(190);
    const nada = (await call(t, "POST", "/nutrition/parts/compute", { parts: [{ id: "trago", qty: 1 }, { id: "sin_mezcla", qty: 1 }], unknown: [], reveal: true })).json();
    expect(nada.assumedNote).toBeNull(); expect(nada.total.est.kcal).toBeGreaterThanOrEqual(95); expect(nada.total.est.kcal).toBeLessThanOrEqual(105);
  });
  it("una parte desconocida se guarda sin cifras, cuenta una vez por persona y sale en /admin", async () => {
    const t = await login("a@a.co"); const b = await login("b@b.co");
    const r = (await call(t, "POST", "/nutrition/parts/analyze", { text: "arroz, ensalada de chochos" })).json();
    expect(r.parts[2]).toMatchObject({ componentId: null, normalized: "chochos", status: "unknown", options: [] });
    await call(t, "POST", "/nutrition/parts/analyze", { text: "ensalada de chochos" }); // la misma persona no cuenta dos veces
    await call(b, "POST", "/nutrition/parts/analyze", { text: "Ensalada de Chochos" });
    const list = (await app.inject({ method: "GET", url: "/admin/missing-items", headers: { "x-admin-key": "clave-del-responsable" } })).json();
    expect(list).toEqual([expect.objectContaining({ name: "chochos", people: 2 })]);
    expect((await db.select().from(schema.events).where(eq(schema.events.name, "missing_item")))[0]!.props).toEqual({ name_normalized: "chochos" });
    await call(t, "PUT", "/nutrition/prefs", { numbersVisible: true });
    const c = (await call(t, "POST", "/nutrition/parts/compute", { parts: [{ id: "arroz", qty: 1 }], unknown: ["chochos"] })).json();
    expect(c.complete).toBe(false); expect(c.unknown).toEqual(["chochos"]);
    expect(c.total).toBeUndefined(); // nunca un total sin avisar qué falta
    expect(c.missingNote).toContain("chochos");
    expect(c.rows).toHaveLength(1);
    expect(c.rows[0].est.kcal).toBeGreaterThan(100); // cada parte con datos conserva su cifra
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


describe("v6 · Comer enseña algo verdadero", () => {
  const analyze = async (t: string, text: string) => (await call(t, "POST", "/nutrition/parts/analyze", { text })).json() as { parts: { componentId: string | null; status: string; normalized: string; suggest?: { parts: { id: string }[] } }[]; questions: { id: string }[] };
  it("cinco textos libres terminan sin fragmentos perdidos", async () => {
    const t = await login("a@a.co");
    const atun = await analyze(t, "ensalada de atún y jugo de naranjilla sin azúcar");
    expect(atun.parts.map((p) => p.componentId ?? p.normalized)).toEqual(["ensalada", "albacora", "jugo naranjilla sin azucar"]);
    expect(atun.questions.map((q) => q.id)).toEqual(["ensalada_alino", "atun_aceite"]);
    const sand = await analyze(t, "un sánduche de chancho");
    expect(sand.parts).toHaveLength(1); expect(sand.parts[0]).toMatchObject({ status: "unknown" });
    expect(sand.parts[0]!.suggest!.parts.map((x) => x.id)).toEqual(["pan", "chancho", "curtido"]);
    expect((await analyze(t, "un bolón mixto con cola")).parts.map((p) => p.componentId)).toEqual(["verde_majado", "queso", "chicharron", "cola"]);
    expect((await analyze(t, "caldo de salchicha")).parts.map((p) => p.componentId)).toEqual(["caldo_salchicha"]);
    expect((await analyze(t, "encebollado con chifles")).parts.map((p) => p.componentId)).toEqual(["encebollado", "chifle"]);
  });
  it("la Mano habla en palmas y puños, sin gramos", async () => {
    const t = await login("a@a.co");
    const c = (await call(t, "POST", "/nutrition/parts/compute", { parts: [{ id: "albacora", qty: 1 }, { id: "arroz", qty: 2 }] })).json();
    expect(c.rows.map((r: { handText: string }) => r.handText)).toEqual(["Atún · 1 palma", "Arroz · 2 puños"]);
    expect(JSON.stringify(c.rows.map((r: { handText: string }) => r.handText))).not.toMatch(/\d+ g\b/);
    expect(JSON.stringify(c)).not.toMatch(NUMBERS); // y sin cifras mientras no las haya elegido
  });
  it("el plato que no está: queda a nombre de la persona y se le avisa una sola vez cuando se agrega", async () => {
    const t = await login("a@a.co");
    await analyze(t, "sánduche de chancho");
    expect((await call(t, "GET", "/nutrition/requests/ready")).json()).toEqual({ ready: null });
    // el equipo agrega el plato: simulamos con un pedido que ya existe en el catálogo
    await db.insert(schema.dishRequests).values({ userId: (await db.select().from(schema.users).limit(1))[0]!.id, nameNormalized: "bolon mixto" });
    const r = (await call(t, "GET", "/nutrition/requests/ready")).json();
    expect(r.ready).toMatchObject({ dishId: "bolon_mixto", name: "Bolón mixto" });
    expect((await call(t, "POST", `/nutrition/requests/${r.ready.id}/ack`)).statusCode).toBe(204);
    expect((await call(t, "GET", "/nutrition/requests/ready")).json()).toEqual({ ready: null });
  });
  it("los platos nuevos de Ecuador están en el catálogo con sus manos", async () => {
    const t = await login("a@a.co");
    const cat = (await call(t, "GET", "/nutrition/catalog")).json() as { dishes: { id: string; coreHands: unknown[] }[] };
    for (const id of ["bolon_chicharron", "bolon_mixto", "caldo_salchicha", "pastel_carne", "empanada_verde", "empanada_viento", "tortilla_verde"]) {
      const d = cat.dishes.find((x) => x.id === id); expect(d, id).toBeTruthy(); expect(d!.coreHands.length, id).toBeGreaterThan(0);
    }
  });
});

describe("v7.2 · Registrar un plato: la mano del plato", () => {
  const sel = (size: string, extra: Record<string, unknown> = {}) => ({ dishId: "encebollado", size, beverage: { status: "none" }, meal: null, ...extra });
  it("Encebollado normal = 1 palma (la albacora) y 2 puños (la yuca y los chifles); crece con el tamaño y con la yapa", async () => {
    const t = await login("a@a.co");
    const m = (await call(t, "POST", "/nutrition/compute", { selection: sel("M") })).json();
    expect(m.hands).toEqual([{ hand: "palma", n: "1", title: "palma de proteína", from: "La albacora" }, { hand: "puño", n: "2", title: "puños de carbohidrato", from: "La yuca, los chifles" }]);
    const big = (await call(t, "POST", "/nutrition/compute", { selection: sel("XG", { extra: { albacora: 2 } }) })).json();
    expect(big.hands[0].n).toBe("3"); expect(Number(big.hands[1].n.replace("½", ".5"))).toBeGreaterThan(2);
  });
  it("la mano no lleva cifras y se entrega también bajo D10 y en modo Mano", async () => {
    const t = await login("a@a.co");
    await call(t, "PUT", "/nutrition/food-mode", { mode: "mano" });
    const r = (await call(t, "POST", "/nutrition/compute", { selection: sel("M") })).json();
    expect(r.hands.length).toBe(2); expect(JSON.stringify(r.hands)).not.toMatch(NUMBERS); expect(JSON.stringify(r.hands)).not.toMatch(/\d+\s*g\b/);
  });
  it("v8 · quitar partes: la mano y las cifras se recalculan, no se puede guardar sin ninguna y bajo D10 no se ofrece", async () => {
    const t = await login("a@a.co"); await call(t, "PUT", "/assessment", COMPLETE);
    await call(t, "PUT", "/nutrition/food-mode", { mode: "calorias" });
    const base = { dishId: "encebollado", size: "M", beverage: { status: "none" }, meal: null };
    const full = (await call(t, "POST", "/nutrition/compute", { selection: base })).json();
    expect(full.parts.map((x: { label: string }) => x.label)).toEqual(expect.arrayContaining(["Albacora", "Yuca"]));
    const sinAlbacora = (await call(t, "POST", "/nutrition/compute", { selection: { ...base, omit: [full.parts.find((x: { label: string }) => x.label === "Albacora").id] } })).json();
    expect(sinAlbacora.parts.find((x: { label: string }) => x.label === "Albacora").removed).toBe(true);
    expect(sinAlbacora.view.total.est.kcal).toBeLessThan(full.view.total.est.kcal);
    expect(sinAlbacora.hands.some((h: { from: string }) => /albacora/i.test(h.from))).toBe(false);
    expect(full.hands.some((h: { from: string }) => /albacora/i.test(h.from))).toBe(true);
    const all = { ...base, omit: full.parts.map((x: { id: string }) => x.id) };
    const r = await call(t, "POST", "/plates", { selection: all }, { "idempotency-key": "plato-vacio-0001" });
    expect(r.statusCode).toBe(400); expect(r.json().error).toBe("EMPTY_PLATE");
    expect((await call(t, "POST", "/plates", { selection: { ...base, omit: [full.parts[0].id] } }, { "idempotency-key": "plato-sin-0001" })).statusCode).toBe(201);
    await call(t, "POST", "/protection/check", { text: "No ceno para castigarme" });
    const d10 = (await call(t, "POST", "/nutrition/compute", { selection: { ...base, omit: [full.parts[0].id] } })).json();
    expect(d10.parts).toEqual([]); expect(d10.view.selection.omit).toBeUndefined();
  });
});
