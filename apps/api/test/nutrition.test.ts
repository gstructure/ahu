import { beforeEach, describe, expect, it } from "vitest";
import { eq } from "drizzle-orm";
import { buildApp, type Mailer } from "../src/app.ts";
import { createTestDb, schema, type Db } from "../src/db.ts";
import { computePlate } from "@ahu/engine";
import { pendingNutritionReview } from "@ahu/content";
const PENDING = () => pendingNutritionReview().some((k) => k.startsWith("set:")); // el estado de revisión lo cambia el responsable: las pruebas no lo suponen

let db: Db; let sent: Record<string, string>; let app: ReturnType<typeof buildApp>;
const mk = (over: Record<string, unknown> = {}) => buildApp({ db, mailer: { async sendLoginLink(e, t) { sent[e] = t; } } as Mailer, allowDemo: true, adminKey: "clave-del-responsable", ...over });
type App = ReturnType<typeof mk>;

async function login(a: App, email: string) {
  await db.insert(schema.invitations).values({ email }).onConflictDoNothing();
  await a.inject({ method: "POST", url: "/auth/request-link", payload: { email } });
  const token = (await a.inject({ method: "POST", url: "/auth/verify", payload: { token: sent[email] } })).json().token as string;
  // v5: un perfil nuevo empieza en Mano (sin cifras); estas pruebas verifican el cálculo, así que piden cifras como lo haría quien las eligió.
  await a.inject({ method: "PUT", url: "/nutrition/prefs", payload: { numbersVisible: true }, headers: { authorization: `Bearer ${token}` } });
  return token;
}
const call = (a: App, t: string, method: "GET" | "POST" | "PUT" | "DELETE", url: string, payload?: unknown, headers: Record<string, string> = {}) =>
  a.inject({ method, url, payload: payload as object, headers: { authorization: `Bearer ${t}`, ...headers } });
const sel = (over: Record<string, unknown> = {}) => ({ dishId: "encebollado", size: "M", beverage: { status: "none" }, meal: null, ...over });
const compute = (a: App, t: string, selection: object, reveal?: boolean) => call(a, t, "POST", "/nutrition/compute", { selection, ...(reveal ? { reveal } : {}) });
const NUMBER_KEYS = /kcal|protein_g|carbs_g|fat_g|"est"|"total"/;

beforeEach(async () => { db = await createTestDb(); sent = {}; app = mk(); });

describe("catálogo", () => {
  it("34 platos (9 de almuerzo ejecutivo), 4 bebidas, 6 sopas; el catálogo NUNCA lleva cifras nutricionales", async () => {
    const t = await login(app, "a@a.co"); const r = (await call(app, t, "GET", "/nutrition/catalog")).json();
    expect(r.dishes).toHaveLength(34); expect(r.dishes.every((d: { sizes: unknown[] }) => d.sizes.length === 4)).toBe(true);
    expect(r.beverages.map((b: { id: string }) => b.id)).toEqual(["agua", "cola_zero", "jugo", "cola"]);
    expect(r.beverages.filter((b: { hasSweetener: boolean }) => b.hasSweetener).map((b: { id: string }) => b.id)).toEqual(["jugo"]); // stevia solo aplica al jugo
    expect(r.soups).toHaveLength(6); expect(r.demo).toBe(PENDING());
    expect(JSON.stringify(r)).not.toMatch(NUMBER_KEYS);
    expect(r.dishes.find((d: { id: string }) => d.id === "parrillada")).toMatchObject({ reviewPending: false });
    expect(r.dishes.filter((d: { soupCompatible: boolean }) => d.soupCompatible).map((d: { id: string }) => d.id).filter((id: string) => !id.startsWith("ej_")).sort()).toEqual(["guatita", "menestra", "seco_chivo", "seco_pollo"]);
    expect(r.allergenNote).toMatch(/no certifica/);
  });
  it("sin modo demostración y sin aprobación del revisor, no se sirve (igual que las fichas de entrenamiento)", async () => {
    const prod = mk({ allowDemo: false }); const t = await login(prod, "a@a.co");
    const c = (await call(prod, t, "GET", "/nutrition/catalog")).json();
    if (!PENDING()) { expect(c.servable).toBe(true); expect((await compute(prod, t, sel())).statusCode).toBe(200); return; } // todo aprobado: se sirve sin modo demostración
    expect(c).toMatchObject({ servable: false, dishes: [] });
    const r = await compute(prod, t, sel()); expect(r.statusCode).toBe(503); expect(r.json().error).toBe("NUTRITION_PENDING_REVIEW");
    expect((await call(prod, t, "POST", "/plates", { selection: sel() }, { "idempotency-key": "plate-key-0001" })).statusCode).toBe(503);
  });
  it("exige sesión", async () => expect((await app.inject({ method: "GET", url: "/nutrition/catalog" })).statusCode).toBe(401));
});

describe("cálculo", () => {
  it("el servidor calcula igual que el motor y redondea para mostrar (kcal a decenas)", async () => {
    const t = await login(app, "a@a.co"); const r = (await compute(app, t, sel())).json();
    const engine = computePlate(sel() as never);
    expect(r.view.total.est.kcal).toBeCloseTo(engine.total.est.kcal, 6);
    expect(r.view.display.est.kcal % 10).toBe(0); expect(r.view.numbersHidden).toBe(false);
    expect(r.referenceLabel).toBe("Estimación de referencia; cambia según preparación y porción");
    expect(r.view.demo).toBe(PENDING());
  });
  it("datos desconocidos: el servidor devuelve cobertura parcial, nunca un total completo inventado", async () => {
    const t = await login(app, "a@a.co");
    const r = (await compute(app, t, sel({ beverage: { status: "unknown" } }))).json();
    expect(r.view.coverage).toEqual({ complete: false, reasons: ["beverage_unknown"] });
  });
  it("los cambios inválidos se descartan con motivo; el plato desconocido es 404; el cuerpo es estricto", async () => {
    const t = await login(app, "a@a.co");
    expect((await compute(app, t, sel({ qty: { chifle: 9 } }))).json().view.dropped).toEqual([{ id: "chifle", reason: "out_of_range" }]);
    expect((await compute(app, t, sel({ dishId: "pizza" }))).statusCode).toBe(404);
    expect((await compute(app, t, { ...sel(), extraneo: 1 })).statusCode).toBe(400);
  });
  it("controles: sin/yapa solo donde la ficha separa el componente; el arroz del seco es solo yapa", async () => {
    const t = await login(app, "a@a.co");
    const enc = (await compute(app, t, sel({ size: "XG" }))).json().controls; expect(enc.find((c: { id: string }) => c.id === "pan").canRemove).toBe(true);
    const seco = (await compute(app, t, sel({ dishId: "seco_pollo" }))).json().controls;
    expect(seco.find((c: { id: string }) => c.id === "arroz")).toMatchObject({ canRemove: false, canAdd: true });
  });
});

describe("modo visual y D10 (T21, NUT01, INT07)", () => {
  it("modo visual: ninguna cifra en cálculo, historial ni micro-frases; persiste entre visitas", async () => {
    const t = await login(app, "a@a.co");
    expect((await call(app, t, "PUT", "/nutrition/prefs", { numbersVisible: false })).json().numbersVisible).toBe(false);
    const r = await compute(app, t, sel()); expect(r.json().view.numbersHidden).toBe(true); expect(JSON.stringify(r.json().view)).not.toMatch(NUMBER_KEYS);
    expect((await call(app, t, "GET", "/nutrition/catalog")).json().numbersVisible).toBe(false); // "recargar" conserva la preferencia
    const saved = await call(app, t, "POST", "/plates", { selection: sel() }, { "idempotency-key": "plate-key-0001" });
    expect(JSON.stringify(saved.json())).not.toMatch(NUMBER_KEYS); expect(saved.json().micro.text).not.toMatch(/\d/);
    expect(JSON.stringify((await call(app, t, "GET", "/plates")).json())).not.toMatch(NUMBER_KEYS);
  });
  it("pedir las cifras de UNA consulta no cambia la preferencia permanente", async () => {
    const t = await login(app, "a@a.co"); await call(app, t, "PUT", "/nutrition/prefs", { numbersVisible: false });
    expect((await compute(app, t, sel(), true)).json().view.total.est.kcal).toBeGreaterThan(0);
    expect((await compute(app, t, sel())).json().view.numbersHidden).toBe(true);
  });
  it("D10 vigente: sin cifras aunque la persona las tenga activadas, sin acciones de recorte y con frases neutrales", async () => {
    const t = await login(app, "a@a.co");
    await call(app, t, "POST", "/protection/check", { text: "No ceno para castigarme" });
    const c = (await call(app, t, "GET", "/nutrition/catalog")).json(); expect(c.mode).toBe("protected");
    const r = (await compute(app, t, sel({ size: "XG", beverage: { status: "selected", id: "jugo" } }))).json();
    expect(r.view.numbersHidden).toBe(true); expect(JSON.stringify(r.view)).not.toMatch(NUMBER_KEYS);
    expect(r.controls.every((x: { canRemove: boolean }) => !x.canRemove)).toBe(true); expect(r.stevia).toBe(false);
    const saved = (await call(app, t, "POST", "/plates", { selection: sel() }, { "idempotency-key": "plate-key-d10-1" })).json();
    expect(saved.view.numbersHidden).toBe(true); expect(["saved", "save_unmodified"]).toContain(saved.micro.key);
    expect((await compute(app, t, sel(), true)).json().view.numbersHidden).toBe(true); // reveal no levanta D10
  });
  it("la protección de A no afecta a B", async () => {
    const a = await login(app, "a@a.co"); const b = await login(app, "b@b.co");
    await call(app, a, "POST", "/protection/check", { text: "No ceno para castigarme" });
    expect((await compute(app, b, sel())).json().view.numbersHidden).toBe(false);
  });
});

describe("guardar ≠ comer (T27) y el historial", () => {
  it("guardar es idempotente (reintento = un solo registro) y NO marca el plato como comido", async () => {
    const t = await login(app, "a@a.co"); const h = { "idempotency-key": "plate-key-0001" };
    const s1 = await call(app, t, "POST", "/plates", { selection: sel() }, h); const s2 = await call(app, t, "POST", "/plates", { selection: sel() }, h);
    expect(s1.statusCode).toBe(201); expect(s2.statusCode).toBe(200); expect(s2.json().replayed).toBe(true); expect(s2.json().id).toBe(s1.json().id);
    expect(await db.select().from(schema.plateSelections)).toHaveLength(1);
    const list = (await call(app, t, "GET", "/plates")).json(); expect(list[0].eaten).toBe(false);
    expect((await call(app, t, "POST", "/plates", { selection: sel() })).statusCode).toBe(400); // exige clave de idempotencia
  });
  it("«Lo comí» es una confirmación aparte; la micro-frase cambia con y sin ajustes", async () => {
    const t = await login(app, "a@a.co");
    const plain = (await call(app, t, "POST", "/plates", { selection: sel() }, { "idempotency-key": "plate-key-0001" })).json();
    const tweaked = (await call(app, t, "POST", "/plates", { selection: sel({ qty: { chifle: 0 } }) }, { "idempotency-key": "plate-key-0002" })).json();
    expect(plain.micro.key).toBe("save_unmodified"); expect(tweaked.micro.key).toBe("saved");
    const e = (await call(app, t, "POST", `/plates/${plain.id}/eaten`)).json(); expect(e.micro.key).toBe("eaten");
    const list = (await call(app, t, "GET", "/plates")).json();
    expect(list.find((p: { id: string }) => p.id === plain.id).eaten).toBe(true); expect(list.find((p: { id: string }) => p.id === tweaked.id).eaten).toBe(false);
  });
  it("INT11: el historial muestra el cálculo original guardado (con su versión), no un recálculo con el catálogo vigente", async () => {
    const t = await login(app, "a@a.co");
    const s = (await call(app, t, "POST", "/plates", { selection: sel() }, { "idempotency-key": "plate-key-0001" })).json();
    const [row] = await db.select().from(schema.plateSelections).where(eq(schema.plateSelections.id, s.id));
    // Simula un cálculo hecho con un catálogo anterior: el historial debe respetarlo.
    await db.update(schema.plateSelections).set({ catalogVersion: "nut-0-anterior", result: { ...(row!.result as object), total: { est: { kcal: 1234, protein_g: 1, carbs_g: 1, fat_g: 1 }, min: { kcal: 1, protein_g: 1, carbs_g: 1, fat_g: 1 }, max: { kcal: 2000, protein_g: 1, carbs_g: 1, fat_g: 1 } } } }).where(eq(schema.plateSelections.id, s.id));
    const h = (await call(app, t, "GET", "/plates")).json()[0]; expect(h.view.total.est.kcal).toBe(1234); expect(h.catalogVersion).toBe("nut-0-anterior");
  });
  it("INT10: otra persona no ve, marca ni borra mis platos", async () => {
    const a = await login(app, "a@a.co"); const b = await login(app, "b@b.co");
    const s = (await call(app, a, "POST", "/plates", { selection: sel() }, { "idempotency-key": "plate-key-0001" })).json();
    expect((await call(app, b, "GET", "/plates")).json()).toEqual([]);
    expect((await call(app, b, "POST", `/plates/${s.id}/eaten`)).statusCode).toBe(404);
    expect((await call(app, b, "DELETE", `/plates/${s.id}`)).statusCode).toBe(404);
    expect((await call(app, a, "DELETE", `/plates/${s.id}`)).json().deleted).toBe(true);
  });
  it("el plato guardado con bebida desconocida queda como registro parcial (no se completa solo)", async () => {
    const t = await login(app, "a@a.co");
    const s = (await call(app, t, "POST", "/plates", { selection: sel({ beverage: { status: "unknown" } }) }, { "idempotency-key": "plate-key-0001" })).json();
    expect(s.view.coverage.complete).toBe(false);
  });
});

describe("telemetría", () => {
  it("plate_saved y micro_reframe_viewed: una vez, sin nombres de platos ni texto; ninguno bajo D10", async () => {
    const t = await login(app, "a@a.co");
    await call(app, t, "POST", "/plates", { selection: sel({ dishId: "seco_chivo" }) }, { "idempotency-key": "plate-key-0001" });
    await call(app, t, "POST", "/plates", { selection: sel() }, { "idempotency-key": "plate-key-0002" });
    await call(app, t, "POST", "/nutrition/microcopy-viewed", { key: "saved" }); await call(app, t, "POST", "/nutrition/microcopy-viewed", { key: "saved" });
    const ev = await db.select().from(schema.events);
    expect(ev.filter((e) => e.name === "plate_saved")).toHaveLength(1); expect(ev.filter((e) => e.name === "micro_reframe_viewed")).toHaveLength(1);
    expect(JSON.stringify(ev.map((e) => e.props))).not.toMatch(/chivo|encebollado|seco/i);
    const b = await login(app, "b@b.co"); await call(app, b, "POST", "/protection/check", { text: "No ceno para castigarme" });
    await call(app, b, "POST", "/plates", { selection: sel() }, { "idempotency-key": "plate-key-b-001" });
    await call(app, b, "POST", "/nutrition/microcopy-viewed", { key: "saved" });
    const me = (await call(app, b, "GET", "/me")).json().id;
    expect((await db.select().from(schema.events)).filter((e) => e.userId === me)).toHaveLength(0);
  });
});
