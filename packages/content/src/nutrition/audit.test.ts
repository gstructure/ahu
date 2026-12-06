import { describe, expect, it } from "vitest";
import { ADJUSTED_ITEMS, AUDIT_SOURCE } from "./audit.generated";
import { BEVERAGES, SOUPS } from "./beverages";
import { NUTRITION_CATALOG_VERSION, NUTRITION_DISHES } from "./catalog";
import { COMPONENTS } from "./components";

describe("citas por valor del JSON auditado (insumo del proveedor, no aprobación)", () => {
  it("los 12 platos, 4 bebidas y 2 sopas traen cita; los componentes citados también (salvo el chifle derivado)", () => {
    expect(NUTRITION_DISHES.every((d) => d.citation.source && d.citation.detail)).toBe(true);
    expect([...BEVERAGES, ...SOUPS].every((x) => x.citation)).toBe(true);
    // Sin cita del proveedor: el chifle (derivado de la base) y los componentes derivados de la v3, todos `pending` en review.ts (clave comp:v3).
    expect(Object.values(COMPONENTS).filter((c) => !c.citation && c.source !== "derived-v3").map((c) => c.id)).toEqual(["chifle"]);
    expect(Object.values(COMPONENTS).filter((c) => c.source === "derived-v3").map((c) => c.id).sort()).toEqual(["agua_tonica", "chinchulin", "chorizo", "morcilla", "chicharron_lado", "cola_355", "cola_500", "albacora_aceite", "alino", "cola_mezcla", "mezcla_jugo", "sin_mezcla", "carne_frita", "carne_seca", "chancho", "chicharron", "chuleta_frita", "chuleta_plancha", "cerveza", "cola", "cola_zero", "caldo_salchicha", "curtido", "empanada_verde", "empanada_viento", "encebollado", "ensalada", "pastel_carne", "pollo_apanado", "pollo_asado", "pollo_seco", "tortilla_verde", "trago", "verde_majado"].sort());
  });
  it("ajustes adoptados: encocado 696 y cazuela 512 kcal (Regular), jugo 126 kcal con 24 g de azúcar", () => {
    const d = (id: string) => NUTRITION_DISHES.find((x) => x.id === id)!;
    expect(d("encocado").sizes.M.reference.kcal).toBe(696);
    expect(d("encocado").adjustedFromKcalM).toBe(592);
    expect(d("cazuela").sizes.M.reference.kcal).toBe(512);
    const j = BEVERAGES.find((b) => b.id === "jugo")!;
    expect(j.n.kcal + j.sweetener!.sugar.kcal).toBe(126);
    expect(j.sweetener!.sugar.carbs_g).toBe(24);
  });
  it("la versión del catálogo incluye el hash del JSON auditado; el estado de revisión lo fija el responsable, no el proveedor", () => {
    expect(NUTRITION_CATALOG_VERSION).toContain(AUDIT_SOURCE.sha256.slice(0, 8));
    expect(ADJUSTED_ITEMS.length).toBe(8);
    expect(NUTRITION_DISHES.every((d) => d.review.status === "pending" || d.review.reviewer === "Revisor externo R-01")).toBe(true);
  });
});

import { CORE_HANDS } from "./hands";
const ALL_DISHES = NUTRITION_DISHES;
describe("manos del resto del plato", () => {
  it("todo plato del catálogo dice qué lleva su ficha (nunca se omite la proteína) y solo hay platos que existen", () => {
    for (const d of ALL_DISHES) expect(CORE_HANDS[d.id]?.length, d.id).toBeGreaterThan(0);
    for (const id of Object.keys(CORE_HANDS)) expect(ALL_DISHES.some((d) => d.id === id), id).toBe(true);
    expect(CORE_HANDS["arroz_con_pollo"]!.some((h) => h.hand === "palma" && /pollo/i.test(h.label))).toBe(true);
  });
});

import { componentIssues, atwaterKcal } from "./components";
describe("gobernanza de datos de los componentes (R-01)", () => {
  it("cada componente declara peso o volumen, estado, fuente y marca de provisional; nada que se come vale 0 kcal", () => {
    const bad = Object.values(COMPONENTS).map((c) => [c.id, componentIssues(c)] as const).filter(([, i]) => i.length);
    expect(bad).toEqual([]);
  });
  it("el alcohol cuenta 7 kcal/g: cerveza y trago cuadran", () => {
    expect(atwaterKcal({ protein_g: 0, carbs_g: 0, fat_g: 0 }, 10)).toBe(70);
    for (const id of ["cerveza", "trago"]) { const c = COMPONENTS[id]!; expect(Math.abs(atwaterKcal(c.perUnit, c.alcoholG) - c.perUnit.kcal), id).toBeLessThanOrEqual(2.5); }
  });
  it("un componente sin metadatos o con 0 kcal sin motivo se detecta", () => {
    const base = COMPONENTS.arroz!;
    expect(componentIssues((({ weightG: _w, ...rest }) => rest)(base) as typeof base)).toContain("falta peso_g o volumen_ml (uno solo)");
    expect(componentIssues({ ...base, perUnit: { ...base.perUnit, kcal: 0, protein_g: 0, carbs_g: 0, fat_g: 0 } })).toContain("0 kcal en algo que se come");
  });
});

import { COMPOSED_DEFS } from "./composed";
import { MD_DISHES } from "./data.generated";
describe("identificadores de las fichas", () => {
  it("ningún plato compuesto comparte mdId con otro ni con una fila de la base (si no, un plato muestra los datos de otro)", () => {
    const ids = COMPOSED_DEFS.map((d) => d.mdId);
    expect(new Set(ids).size).toBe(ids.length);
    for (const id of ids) expect(id in MD_DISHES, `mdId ${id}`).toBe(false);
  });
});

import { SIZES } from "./types";
describe("gobernanza de datos de los platos (R-01)", () => {
  it("cada tamaño de cada plato declara su peso o volumen y su estado", () => {
    const missing = NUTRITION_DISHES.flatMap((d) => SIZES.filter((s) => !(d.sizes[s].weightG! > 0)).map((s) => `${d.id} ${s}`));
    expect(missing).toEqual([]);
    expect(NUTRITION_DISHES.every((d) => SIZES.every((s) => d.sizes[s].weightState === "listo_para_consumir"))).toBe(true);
  });
});

import { HAND_REFERENCE } from "./hands";
describe("correcciones de cifras de la auditoría de R-01 (v7.3, bloque 2)", () => {
  it("la sopa de «Armar mi almuerzo» es una taza de entrada de ≈ 250 ml, menor que el plato completo", () => {
    for (const s of SOUPS) { expect(s.volumeMl, s.id).toBe(250); expect(s.n.kcal, s.id).toBeLessThan(s.fullPlate.n.kcal); expect(Math.abs(atwaterKcal(s.n) - s.n.kcal), s.id).toBeLessThanOrEqual(2.5); }
    for (const id of ["caldo_bolas", "caldo_patas", "locro"] as const) { const k = SOUPS.find((s) => s.id === id)!.n.kcal; expect(k, id).toBeGreaterThanOrEqual(180); expect(k, id).toBeLessThanOrEqual(240); }
  });
  it("la palma es de ≈ 25 g y ≈ 150 kcal; el puño y el pulgar no cambian", () => {
    expect(HAND_REFERENCE.palma).toEqual({ g: 25, kcal: 150 }); expect(HAND_REFERENCE.puño).toEqual({ g: 40, kcal: 180 }); expect(HAND_REFERENCE.pulgar).toEqual({ g: 10, kcal: 90 });
  });
  it("embutidos de la parrillada y ensalada del ejecutivo ya no valen 0; la parrillada trae chorizo, morcilla y chinchulín", () => {
    for (const id of ["chorizo", "morcilla", "chinchulin", "chicharron_lado"]) expect(COMPONENTS[id]!.perUnit.kcal, id).toBeGreaterThan(0);
    const par = NUTRITION_DISHES.find((d) => d.id === "parrillada")!;
    expect(par.sizes.M.visual).toMatch(/chorizo/); 
    const ej = NUTRITION_DISHES.find((d) => d.id === "ej_pollo_apanado")!;
    expect(ej.sizes.M.reference.kcal).toBeGreaterThan(0);
  });
  it("el chicharrón de lado es de 70 g, el relleno de 30 g; el encebollado base no incluye chifles; el caldo de salchicha es un rango de 350 a 500 kcal", () => {
    expect(COMPONENTS.chicharron_lado!.weightG).toBe(70); expect(COMPONENTS.chicharron!.weightG).toBe(30);
    const base = COMPONENTS.encebollado!; const chifle = COMPONENTS.chifle!;
    expect(Math.round(base.perUnit.kcal + chifle.perUnit.kcal)).toBe(464);
    const cs = COMPONENTS.caldo_salchicha!; const lo = cs.perUnit.kcal * (1 - cs.marginPct / 100); const hi = cs.perUnit.kcal * (1 + cs.marginPct / 100);
    expect(lo).toBeGreaterThanOrEqual(345); expect(hi).toBeLessThanOrEqual(505);
    expect(COMPONENTS.cola_355!.perUnit.kcal).toBe(149); expect(COMPONENTS.cola_500!.perUnit.kcal).toBe(210);
  });
});
