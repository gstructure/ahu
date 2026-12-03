import { describe, expect, it } from "vitest";
import { analyzeParts, computeParts, qtyOptions, norm } from "./parts";

describe("armar por partes: el analizador es determinista", () => {
  it("separa un plato en partes conocidas", () => {
    const p = analyzeParts("arroz con menestra y pollo apanado");
    expect(p.map((x) => x.componentId)).toEqual(["arroz", "menestra", "pollo_apanado"]);
  });
  it("una parte desconocida se conserva sin componente y normalizada", () => {
    const p = analyzeParts("Arroz, ensalada de chochos");
    expect(p[0]).toMatchObject({ componentId: "arroz" });
    expect(p[1]).toMatchObject({ componentId: null, normalized: "ensalada chochos" });
  });
  it("«sin X» no cuenta X y no repite partes", () => {
    expect(analyzeParts("arroz sin aguacate").map((x) => x.componentId)).toEqual(["arroz"]);
    expect(analyzeParts("arroz y arroz").length).toBe(1);
  });
  it("normaliza sin tildes ni signos", () => {
    expect(norm(" Patacón!! ")).toBe("patacon");
    expect(analyzeParts("patacones")[0]?.componentId).toBe("patacon");
  });
  it("la menestra no se confunde con el arroz ni se cuenta dos veces", () => {
    const p = analyzeParts("arroz con lentejas");
    expect(p.map((x) => x.componentId)).toEqual(["arroz", "menestra"]);
  });
});

describe("armar por partes: el cálculo", () => {
  it("suma componentes reales × cantidad y la cantidad cambia el resultado", () => {
    const one = computeParts([{ id: "arroz", qty: 1 }]);
    const two = computeParts([{ id: "arroz", qty: 2 }]);
    expect(one.total.est.kcal).toBeCloseTo(127, 0);
    expect(two.total.est.kcal).toBeCloseTo(254, 0);
    expect(qtyOptions("arroz").map((o) => o.qty)).toEqual([0.5, 1, 2, 3]);
  });
  it("una parte desconocida no suma cifras y deja el registro parcial", () => {
    const r = computeParts([{ id: "arroz", qty: 1 }], ["ensalada chochos"]);
    expect(r.total.est.kcal).toBeCloseTo(127, 0);
    expect(r.unknown).toEqual(["ensalada chochos"]);
    expect(r.complete).toBe(false);
  });
  it("ignora ids inventados y cantidades absurdas", () => {
    const r = computeParts([{ id: "inventado", qty: 1 }, { id: "arroz", qty: 99 }, { id: "arroz", qty: -1 }]);
    expect(r.rows).toHaveLength(0);
    expect(r.complete).toBe(false);
  });
});
