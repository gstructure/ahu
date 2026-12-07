import { describe, expect, it } from "vitest";
import { BEVERAGES, COMPONENTS, CORE_MIN_SHARE, MICROCOPY, NUTRITION_DISHES, NUTRITION_REVIEW, SIZES, SOUPS, dishById, pendingNutritionReview, type SizeCode } from "@ahu/content";
import { effectsOf } from "./protection";
import { computePlate, matchDish, normalizeSelection, pickMicrocopy, plateControls, plateParts, plateView, roundForDisplay, type PlateSelection } from "./plate";

const near = (a: number, b: number, eps = 1e-6) => Math.abs(a - b) < eps;
const sel = (dishId: string, size: SizeCode, over: Partial<PlateSelection> = {}): PlateSelection => ({ dishId, size, beverage: { status: "none" }, meal: null, ...over });
const kcal = (s: PlateSelection) => computePlate(s).total.est.kcal;
const ref = (id: string, size: SizeCode) => dishById(id)!.sizes[size].reference.kcal;

describe("catálogo: 34 platos × 4 tamaños", () => {
  it("hay 136 fichas (34 platos): 12 del Doc 01 + 3 de la base + 3 compuestos + 9 de almuerzo ejecutivo + 7 de la vida real de Ecuador; el churrasco conserva su nombre y la parrillada tiene ficha propia", () => {
    expect(NUTRITION_DISHES).toHaveLength(34);
    expect(NUTRITION_DISHES.filter((d) => d.ejecutivo)).toHaveLength(9);
    expect(NUTRITION_DISHES.flatMap((d) => SIZES.map((s) => d.sizes[s]))).toHaveLength(136);
    expect(NUTRITION_DISHES.find((d) => d.id === "churrasco")!.name).toBe("Churrasco");
    expect(NUTRITION_DISHES.find((d) => d.id === "parrillada")).toBeTruthy();
    for (const id of ["ej_pollo_apanado", "ej_carne_asada", "ej_chuleta_frita", "arroz_con_pollo", "pollo_asado", "parrillada"]) expect(dishById(id)!.review.status).toBe("approved");
  });
  it("los tamaños de un plato compuesto suman SUS componentes (sin multiplicador uniforme) y crecen", () => {
    const d = dishById("ej_pollo_apanado")!;
    const kc = SIZES.map((s) => d.sizes[s].reference.kcal);
    expect(kc).toEqual([...kc].sort((a, b) => a - b));
    expect(d.sizes.XG.carved.arroz).toBe(4); expect(d.sizes.P.carved.arroz).toBe(1);
  });
  it("en TODAS las fichas: resto del plato + componentes separados = la ficha de referencia, y el resto no es negativo", () => {
    for (const d of NUTRITION_DISHES) for (const s of SIZES) {
      const z = d.sizes[s]; let k = z.core.kcal, p = z.core.protein_g, c = z.core.carbs_g, f = z.core.fat_g;
      for (const [id, q] of Object.entries(z.carved)) { const u = COMPONENTS[id]!.perUnit; k += u.kcal * q; p += u.protein_g * q; c += u.carbs_g * q; f += u.fat_g * q; }
      const r = z.reference;
      expect(near(k, r.kcal, 0.01) && near(p, r.protein_g, 0.01) && near(c, r.carbs_g, 0.01) && near(f, r.fat_g, 0.01), `${d.id} ${s}`).toBe(true);
      expect(Math.min(z.core.kcal, z.core.protein_g, z.core.carbs_g, z.core.fat_g), `${d.id} ${s}`).toBeGreaterThanOrEqual(-1e-6);
      if (!d.provenance.file.startsWith("composed")) expect(z.core.kcal, `${d.id} ${s} resto`).toBeGreaterThanOrEqual(CORE_MIN_SHARE * r.kcal);
    }
  });
  it("Atwater cuadra (±1 kcal) en cada ficha (los compuestos suman sus componentes por tamaño)", () => {
    for (const d of NUTRITION_DISHES) for (const s of SIZES) {
      expect(Math.abs(d.sizes[s].flags.atwaterDiff), `${d.id} ${s}`).toBeLessThanOrEqual(d.provenance.file.startsWith("composed") ? 5 : 1);
    }
  });
  it("la marca de demostración sigue al estado de revisión (se apaga solo con todo aprobado)", () => {
    const sets = pendingNutritionReview().some((k) => k.startsWith("set:"));
    expect(computePlate(sel("encebollado", "M")).demo).toBe(sets || pendingNutritionReview().includes("encebollado"));
    expect(computePlate(sel("parrillada", "M")).demo).toBe(false); // R-01 aprobó todo → sin marca de demostración
  });
  it("sopa solo en secos, guatita, arroz con menestra y almuerzos ejecutivos", () => {
    expect(NUTRITION_DISHES.filter((d) => d.soupCompatible).map((d) => d.id).filter((id) => !id.startsWith("ej_")).sort()).toEqual(["guatita", "menestra", "seco_chivo", "seco_pollo"]);
    expect(NUTRITION_DISHES.filter((d) => d.ejecutivo).every((d) => d.soupCompatible)).toBe(true);
  });
});

describe("los cuatro cambios del Doc 01 (Quitar chifle, Sin pan, Extra albacora, Stevia)", () => {
  it("T09: el encebollado regular con chifle cuenta el chifle UNA vez (no se suma al ya incluido)", () => {
    expect(near(kcal(sel("encebollado", "M")), ref("encebollado", "M"))).toBe(true);
    const r = computePlate(sel("encebollado", "M")); expect(r.rows.filter((x) => x.id === "chifle")).toHaveLength(1);
  });
  it("quitar chifle: resta exactamente un chifle; hacerlo dos veces es el mismo estado final", () => {
    const once = kcal(sel("encebollado", "M", { qty: { chifle: 0 } }));
    expect(near(once, ref("encebollado", "M") - COMPONENTS.chifle!.perUnit.kcal)).toBe(true);
    const twice = kcal(sel("encebollado", "M", { qty: { chifle: 0 } }));
    expect(twice).toBe(once);
    expect(near(computePlate(sel("encebollado", "M", { qty: { chifle: 0 } })).total.est.kcal, once)).toBe(true);
  });
  it("deshacer repone el chifle una sola vez; nunca queda negativo", () => {
    expect(near(kcal(sel("encebollado", "M", { qty: { chifle: 1 } })), ref("encebollado", "M"))).toBe(true);
    for (const s of SIZES) expect(kcal(sel("encebollado", s, { qty: { chifle: 0 } }))).toBeGreaterThan(0);
  });
  it("yapa de chifle: +1 porción como máximo", () => {
    expect(near(kcal(sel("encebollado", "M", { qty: { chifle: 2 } })), ref("encebollado", "M") + COMPONENTS.chifle!.perUnit.kcal)).toBe(true);
    expect(computePlate(sel("encebollado", "M", { qty: { chifle: 3 } })).dropped).toEqual([{ id: "chifle", reason: "out_of_range" }]);
  });
  it("sin pan: solo existe donde el plato lo incluye; si no, no se resta nada", () => {
    expect(near(kcal(sel("encebollado", "XG", { qty: { pan: 0 } })), ref("encebollado", "XG") - COMPONENTS.pan!.perUnit.kcal)).toBe(true);
    const m = computePlate(sel("encebollado", "M", { qty: { pan: 0 } }));
    expect(near(m.total.est.kcal, ref("encebollado", "M"))).toBe(true); // M no trae pan: igual a la ficha
    const bolon = computePlate(sel("bolon", "M", { qty: { pan: 0 } }));
    expect(bolon.dropped).toEqual([{ id: "pan", reason: "not_available" }]); expect(near(bolon.total.est.kcal, ref("bolon", "M"))).toBe(true);
  });
  it("extra albacora: suma exactamente una porción, no resta nada y respeta el máximo", () => {
    const base = computePlate(sel("encebollado", "M")); const plus = computePlate(sel("encebollado", "M", { extra: { albacora: 1 } }));
    expect(near(plus.total.est.kcal - base.total.est.kcal, COMPONENTS.albacora!.perUnit.kcal)).toBe(true);
    expect(plus.rows.length).toBe(base.rows.length + 1);
    for (const r of base.rows) expect(plus.rows.find((x) => x.id === r.id)!.est.kcal).toBe(r.est.kcal); // lo demás no cambia
    expect(computePlate(sel("encebollado", "M", { extra: { albacora: 3 } })).dropped[0]!.reason).toBe("out_of_range");
  });
  it("stevia: solo sustituye el azúcar añadido del jugo; en cola normal o agua no cambia nada", () => {
    const jugoAz = kcal(sel("bolon", "M", { beverage: { status: "selected", id: "jugo" } }));
    const jugoSt = kcal(sel("bolon", "M", { beverage: { status: "selected", id: "jugo", stevia: true } }));
    const j = BEVERAGES.find((b) => b.id === "jugo")!;
    expect(near(jugoAz - jugoSt, j.sweetener!.sugar.kcal - j.sweetener!.stevia.kcal)).toBe(true);
    expect(near(jugoAz - ref("bolon", "M"), 126)).toBe(true); // jugo completo = 126 kcal (auditado v2, ajuste del proveedor)
    const cola = computePlate(sel("bolon", "M", { beverage: { status: "selected", id: "cola", stevia: true } }));
    expect(cola.dropped).toEqual([{ id: "cola", reason: "stevia_not_applicable" }]);
    expect(near(cola.total.est.kcal, ref("bolon", "M") + 126)).toBe(true);
  });
});

describe("desconocido ≠ cero (NUT09) y la sopa (T10)", () => {
  it("bebida desconocida o sin elegir: total PARCIAL, sin asumir agua ni cero", () => {
    const u = computePlate(sel("ceviche", "M", { beverage: { status: "unknown" } }));
    expect(u.coverage).toEqual({ complete: false, reasons: ["beverage_unknown"] });
    expect(near(u.total.est.kcal, ref("ceviche", "M"))).toBe(true);
    expect(computePlate(sel("ceviche", "M", { beverage: { status: "unset" } })).coverage.reasons).toEqual(["beverage_unset"]);
    expect(computePlate(sel("ceviche", "M", { beverage: { status: "none" } })).coverage.complete).toBe(true);
  });
  it("la bebida no escala con el tamaño del plato", () => {
    const d = (s: SizeCode) => kcal(sel("seco_pollo", s, { meal: "second_only", beverage: { status: "selected", id: "cola" } })) - ref("seco_pollo", s);
    for (const s of SIZES) expect(near(d(s), 126)).toBe(true);
  });
  it("sopa desconocida: subtotal conocido y parcial; con sopa elegida suma la referencia", () => {
    const unk = computePlate(sel("seco_pollo", "M", { meal: "soup_and_second", soup: { status: "unknown" } }));
    expect(unk.coverage.reasons).toContain("soup_unknown"); expect(near(unk.total.est.kcal, ref("seco_pollo", "M"))).toBe(true);
    expect(near(kcal(sel("seco_pollo", "M", { meal: "soup_and_second", soup: { status: "selected", id: "sopa_almuerzo" } })) - ref("seco_pollo", "M"), SOUPS[0]!.n.kcal)).toBe(true);
  });
  it("pasar de almuerzo completo a solo segundo elimina ÚNICAMENTE la sopa", () => {
    const full = sel("guatita", "G", { meal: "soup_and_second", soup: { status: "selected", id: "consome" }, beverage: { status: "selected", id: "agua" }, extra: { arroz: 1 } });
    const only = { ...full, meal: "second_only" as const };
    const a = computePlate(full); const b = computePlate(only);
    expect(near(a.total.est.kcal - b.total.est.kcal, SOUPS[1]!.n.kcal)).toBe(true);
    expect(b.rows.some((r) => r.kind === "soup")).toBe(false); expect(b.rows.some((r) => r.id === "arroz")).toBe(true); // lo demás sigue
  });
  it("v7: cualquier segundo admite sopa; sin confirmar el formato, solo los secos lo preguntan", () => {
    const r = computePlate(sel("bolon", "M", { meal: "soup_and_second", soup: { status: "selected", id: "caldo_bolas" } }));
    expect(r.dropped).toEqual([]); expect(r.rows.some((x) => x.kind === "soup" && x.id === "caldo_bolas")).toBe(true);
    expect(computePlate(sel("seco_pollo", "M", { meal: null })).coverage.reasons).toContain("meal_unconfirmed");
    expect(computePlate(sel("bolon", "M", { meal: null })).coverage.reasons).not.toContain("meal_unconfirmed");
  });
});

describe("márgenes de variación (regla del archivo delta; no son intervalos estadísticos)", () => {
  it("0 ≤ mínimo ≤ estimado ≤ máximo en cada fila y en el total, para todo el catálogo", () => {
    for (const d of NUTRITION_DISHES) for (const s of SIZES) {
      const r = computePlate(sel(d.id, s, { beverage: { status: "selected", id: "jugo" } }));
      for (const row of [...r.rows, { est: r.total.est, min: r.total.min, max: r.total.max, id: "total" }]) for (const k of ["kcal", "protein_g", "carbs_g", "fat_g"] as const)
        expect(0 <= row.min[k] && row.min[k] <= row.est[k] + 1e-9 && row.est[k] <= row.max[k] + 1e-9, `${d.id} ${s} ${row.id} ${k}`).toBe(true);
    }
  });
  it("bebidas sin calorías no tienen margen; el hornado usa 15 %, el resto 12 %", () => {
    const a = computePlate(sel("bolon", "M", { beverage: { status: "selected", id: "agua" } })).rows.find((x) => x.id === "agua")!;
    expect(a.min.kcal).toBe(a.est.kcal);
    expect(dishById("hornado")!.tier.marginPct).toBe(15); expect(dishById("seco_pollo")!.tier.marginPct).toBe(12);
  });
  it("el rango del total suma los extremos de cada componente (el escenario más amplio)", () => {
    const r = computePlate(sel("encebollado", "M"));
    expect(near(r.total.min.kcal, r.rows.reduce((a, x) => a + x.min.kcal, 0))).toBe(true);
    expect(roundForDisplay(r.total.est).kcal % 10).toBe(0);
  });
});

describe("propiedades con generador de semilla fija", () => {
  const rng = (seed: number) => () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const random = (r: () => number): PlateSelection => {
    const d = NUTRITION_DISHES[Math.floor(r() * NUTRITION_DISHES.length)]!; const s = SIZES[Math.floor(r() * 4)]!;
    const qty: Record<string, number> = {}; const extra: Record<string, number> = {};
    for (const c of d.carvable) if (r() < 0.5) qty[c] = Math.floor(r() * (Math.ceil(d.sizes[s].carved[c] ?? 0) + COMPONENTS[c]!.yapaMax + 1));
    for (const c of [...d.yapaOnly, ...d.extras.map((e) => e.component)]) if (r() < 0.4) extra[c] = Math.floor(r() * 3);
    const bev = BEVERAGES[Math.floor(r() * 4)]!.id;
    return { dishId: d.id, size: s, qty, extra, beverage: r() < 0.3 ? { status: "unknown" } : { status: "selected", id: bev, stevia: r() < 0.5, qty: 1 + Math.floor(r() * 3) },
      meal: r() < 0.5 ? "soup_and_second" : "second_only", soup: r() < 0.5 ? { status: "selected", id: SOUPS[Math.floor(r() * 2)]!.id } : { status: "unknown" } };
  };
  it("500 selecciones: totales nunca negativos, las filas suman el total, es idempotente y determinista", () => {
    const r = rng(20261130);
    for (let i = 0; i < 500; i++) {
      const s = random(r); const a = computePlate(s); const b = computePlate(s);
      expect(a).toEqual(b);
      for (const k of ["kcal", "protein_g", "carbs_g", "fat_g"] as const) {
        expect(a.total.est[k]).toBeGreaterThanOrEqual(0);
        expect(near(a.total.est[k], a.rows.reduce((x, row) => x + row.est[k], 0), 1e-6)).toBe(true);
      }
      const n1 = normalizeSelection(s).selection; expect(normalizeSelection(n1).selection).toEqual(n1); // normalizar dos veces = una
      expect(computePlate(n1).total).toEqual(a.total);
    }
  });
  it("el total no depende del orden en que se aplicaron los cambios (el estado final es lo único que cuenta)", () => {
    const r = rng(7);
    for (let i = 0; i < 100; i++) {
      const s = random(r);
      const rev: PlateSelection = { ...s, qty: Object.fromEntries(Object.entries(s.qty ?? {}).reverse()), extra: Object.fromEntries(Object.entries(s.extra ?? {}).reverse()) };
      // Mismo estado final = mismos totales; solo puede variar el último decimal por el orden de la suma en punto flotante.
      const a = computePlate(rev).total; const b = computePlate(s).total;
      for (const k of ["est", "min", "max"] as const) for (const m of ["kcal", "protein_g", "carbs_g", "fat_g"] as const) expect(a[k][m]).toBeCloseTo(b[k][m], 6);
    }
  });
  it("cambiar de tamaño recalcula desde la ficha del nuevo tamaño", () => {
    for (const d of NUTRITION_DISHES) { const k = SIZES.map((z) => kcal(sel(d.id, z))); expect(k).toEqual(SIZES.map((z) => d.sizes[z].reference.kcal)); }
  });
});

describe("modo visual y D10: ninguna cifra sale del servidor (T21, NUT01, NUT15)", () => {
  const full = computePlate(sel("encebollado", "M", { beverage: { status: "selected", id: "cola" }, extra: { albacora: 1 } }));
  it("modo visual: la vista no contiene ningún valor nutricional", () => {
    const v = plateView(full, { numbersVisible: false });
    const json = JSON.stringify(v);
    expect(v.numbersHidden).toBe(true); expect(v.total).toBeUndefined();
    for (const key of ["kcal", "protein_g", "carbs_g", "fat_g", '"est"', '"min"', '"max"', '"total"']) expect(json).not.toContain(key);
    expect(v.rows.length).toBeGreaterThan(0); // la guía visual (qué incluye) sigue
  });
  it("D10 oculta las cifras aunque la persona las tuviera activadas, y quita las acciones de recorte", () => {
    const v = plateView(full, { numbersVisible: true, effects: effectsOf("support_only") });
    expect(v.numbersHidden).toBe(true); expect(JSON.stringify(v)).not.toContain("kcal");
    const c = plateControls(sel("encebollado", "XG", { beverage: { status: "selected", id: "jugo" } }), { effects: effectsOf("support_only") });
    expect(c.controls.every((x) => !x.canRemove)).toBe(true); expect(c.stevia).toBe(false);
    const ok = plateControls(sel("encebollado", "XG", { beverage: { status: "selected", id: "jugo" } }), { effects: effectsOf("standard") });
    expect(ok.controls.some((x) => x.canRemove)).toBe(true); expect(ok.stevia).toBe(true);
  });
  it("con cifras visibles y sin D10 sí se entregan", () => {
    const v = plateView(full, { numbersVisible: true, effects: effectsOf("standard") });
    expect(v.numbersHidden).toBe(false); expect(v.total!.est.kcal).toBeGreaterThan(0);
  });
  it("T21: ninguna micro-frase del banco contiene cifras; bajo D10 solo salen las neutrales", () => {
    for (const m of Object.values(MICROCOPY)) expect(m.text, m.key).not.toMatch(/\d/);
    for (const e of [{ type: "remove", component: "chifle" }, { type: "stevia" }, { type: "extra", component: "albacora" }] as const) {
      const p = pickMicrocopy(e, { effects: effectsOf("clarify_safety") });
      expect(MICROCOPY[p.key]!.neutral).toBe(true);
    }
    expect(pickMicrocopy({ type: "remove", component: "chifle" }).text).toBe("Estás ajustando este plato a lo que prefieres hoy.");
    expect(pickMicrocopy({ type: "saved" }, { effects: effectsOf("support_only") }).key).toBe("saved");
  });
});

describe("reconocimiento de plato por texto (el servidor, no el modelo)", () => {
  it("T09: «encebollado regular con chifle» → encebollado, regular", () => expect(matchDish("Quiero encebollado regular con chifle")).toEqual({ status: "matched", dishId: "encebollado", size: "M" }));
  it("tamaños: «extra grande» no se confunde con «grande»", () => {
    expect(matchDish("seco de chivo grande")).toMatchObject({ dishId: "seco_chivo", size: "G" });
    expect(matchDish("un ceviche extra grande")).toMatchObject({ dishId: "ceviche", size: "XG" });
    expect(matchDish("hornado pequeño")).toMatchObject({ dishId: "hornado", size: "P" });
  });
  it("sin tildes ni mayúsculas", () => expect(matchDish("¡ENCEBOLLADO!")).toMatchObject({ dishId: "encebollado" }));
  it("«seco» sin más es ambiguo: se pregunta, no se elige", () => expect(matchDish("comí seco")).toEqual({ status: "ambiguous", candidates: ["seco_pollo", "seco_chivo"], size: null }));
  it("variantes sin ficha propia no se improvisan (bolón mixto, encocado de camarón)", () => {
    expect(matchDish("un bolón mixto")).toMatchObject({ status: "matched", dishId: "bolon_mixto" }); // v6: ya tiene ficha propia
    expect(matchDish("encocado de camarón")).toMatchObject({ status: "variant_unsupported", dishId: "encocado" });
  });
  it("«bolón» sin más: se reconoce el de queso y se declara el supuesto", () => expect(matchDish("bolón")).toMatchObject({ status: "matched", dishId: "bolon", assumption: expect.stringContaining("De queso") }));
  it("un plato sin ficha no se inventa; la parrillada y el pollo apanado sí se reconocen con su ficha o variante", () => {
    expect(matchDish("pizza")).toEqual({ status: "none" });
    expect(matchDish("parrillada")).toMatchObject({ status: "matched", dishId: "parrillada" });
    expect(matchDish("un pollo broaster")).toMatchObject({ status: "variant_unsupported" });
  });
  it("v3: «un ejecutivo de pollo/carne/chuleta» se reconoce; «almuerzo ejecutivo» sin segundo pregunta cuál", () => {
    expect(matchDish("comí un ejecutivo de pollo")).toMatchObject({ status: "matched", dishId: "ej_pollo_apanado" });
    expect(matchDish("un ejecutivo de carne")).toMatchObject({ status: "matched", dishId: "ej_carne_asada" });
    expect(matchDish("almuerzo ejecutivo de chuleta")).toMatchObject({ status: "matched", dishId: "ej_chuleta_frita" });
    expect(matchDish("ejecutivo de pollo en seco")).toMatchObject({ status: "matched", dishId: "ej_pollo_seco" });
    expect(matchDish("ejecutivo de pollo a la plancha")).toMatchObject({ status: "matched", dishId: "ej_pollo_plancha" });
    const amb = matchDish("hoy almorcé un almuerzo ejecutivo");
    expect(amb.status).toBe("ambiguous"); // no asume pollo
    if (amb.status === "ambiguous") expect(amb.candidates.length).toBeGreaterThanOrEqual(3);
    expect(matchDish("ejecutivo de pescado")).toMatchObject({ status: "variant_unsupported" });
  });
  it("v3: platos comunes sin ficha → «variant_unsupported» con el más parecido (nunca inventados)", () => {
    for (const t of ["una salchipapa", "comí corviche", "la bandera", "fanesca", "caldo de bola", "una humita", "tonga manabita", "una empanada", "un sánduche de chancho"]) {
      const m = matchDish(t); expect(m.status, t).toBe("variant_unsupported");
    }
  });
});

describe("v8 · quitar partes de un plato", () => {
  it("un componente separado quitado deja de sumar y de contar en la mano", () => {
    const full = computePlate({ dishId: "encebollado", size: "M", beverage: { status: "none" } });
    const parts = plateParts({ dishId: "encebollado", size: "M" });
    expect(parts.length).toBeGreaterThan(0);
    const carved = parts.find((p) => !p.id.startsWith("core:"));
    if (carved) {
      const r = computePlate({ dishId: "encebollado", size: "M", beverage: { status: "none" }, omit: [carved.id] });
      expect(r.total.est.kcal).toBeLessThan(full.total.est.kcal);
    }
  });
  it("quitar una parte del resto del plato baja la cifra y la marca como rango", () => {
    const full = computePlate({ dishId: "encebollado", size: "M", beverage: { status: "none" } });
    const r = computePlate({ dishId: "encebollado", size: "M", beverage: { status: "none" }, omit: ["core:0"] });
    expect(r.total.est.kcal).toBeLessThan(full.total.est.kcal);
    expect(r.total.min.kcal).toBeLessThan(r.total.est.kcal);
    expect(r.coverage.reasons).toContain("core_part_removed");
  });
  it("un id de parte que no existe se descarta, nunca se aplica a medias", () => {
    const r = computePlate({ dishId: "encebollado", size: "M", omit: ["nada"] });
    expect(r.dropped).toContainEqual({ id: "nada", reason: "unknown_part" });
    expect(r.selection.omit).toBeUndefined();
  });
});
