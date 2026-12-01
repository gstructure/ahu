import { describe, expect, it } from "vitest";
import { ADJUSTED_ITEMS, AUDIT_SOURCE } from "./audit.generated";
import { BEVERAGES, SOUPS } from "./beverages";
import { NUTRITION_CATALOG_VERSION, NUTRITION_DISHES } from "./catalog";
import { COMPONENTS } from "./components";

describe("citas por valor del JSON auditado (insumo del proveedor, no aprobación)", () => {
  it("los 12 platos, 4 bebidas y 2 sopas traen cita; los componentes citados también (salvo el chifle derivado)", () => {
    expect(NUTRITION_DISHES.every((d) => d.citation.source && d.citation.detail)).toBe(true);
    expect([...BEVERAGES, ...SOUPS].every((x) => x.citation)).toBe(true);
    expect(Object.values(COMPONENTS).filter((c) => !c.citation).map((c) => c.id)).toEqual(["chifle"]);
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
    expect(NUTRITION_DISHES.every((d) => d.review.status === "pending" || d.review.reviewer === "Mgtr. Guillermo Suco")).toBe(true);
  });
});
