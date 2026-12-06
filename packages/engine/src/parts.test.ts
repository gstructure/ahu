import { describe, expect, it } from "vitest";
import { analyzeParts, computeParts, handText, qtyOptions, questionsFor, norm } from "./parts";

describe("armar por partes: el analizador es determinista", () => {
  it("separa un plato en partes conocidas", () => {
    const p = analyzeParts("arroz con menestra y pollo apanado");
    expect(p.map((x) => x.componentId)).toEqual(["arroz", "menestra", "pollo_apanado"]);
  });
  it("una parte desconocida se conserva sin componente y normalizada", () => {
    const p = analyzeParts("Arroz, ensalada de chochos");
    expect(p[0]).toMatchObject({ componentId: "arroz" });
    expect(p[1]).toMatchObject({ componentId: "ensalada" });
    expect(p[2]).toMatchObject({ componentId: null, normalized: "chochos", status: "unknown" });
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

describe("v6: ninguna palabra se pierde en silencio", () => {
  const a = (t: string) => analyzeParts(t).map((x) => `${x.status}:${x.componentId ?? x.normalized}`);
  it("ensalada de atún y jugo de naranjilla sin azúcar → tres filas", () => {
    const p = analyzeParts("ensalada de atún y jugo de naranjilla sin azúcar");
    expect(p.map((x) => x.componentId)).toEqual(["ensalada", "albacora", null]);
    expect(p[2]).toMatchObject({ status: "unknown", normalized: "jugo naranjilla sin azucar" });
  });
  it("«en aceite» cambia el atún y «sin azúcar» queda anotado", () => {
    expect(a("atún en aceite")).toEqual(["known:albacora_aceite"]);
    expect(analyzeParts("jugo sin azúcar")[0]!.mods).toEqual(["sin azucar"]);
  });
  it("el sánduche de chancho no está: se guarda sin cifras y se sugiere armarlo con partes", () => {
    const p = analyzeParts("sánduche de chancho");
    expect(p).toHaveLength(1);
    expect(p[0]).toMatchObject({ status: "unknown", componentId: null, suggest: { parts: ["pan", "chancho", "curtido"] } });
  });
  it("un bolón mixto con cola: el bolón se separa en sus partes y la cola suma", () => {
    expect(a("un bolón mixto con cola")).toEqual(["known:verde_majado", "known:queso", "known:chicharron", "known:cola"]);
  });
  it("caldo de salchicha y encebollado con chifles", () => {
    expect(a("caldo de salchicha")).toEqual(["known:caldo_salchicha"]);
    expect(a("encebollado con chifles")).toEqual(["known:encebollado", "known:chifle"]);
  });
  it("una palabra mal escrita pregunta «¿qué quisiste decir?» con hasta tres partes parecidas", () => {
    const p = analyzeParts("arros")[0]!;
    expect(p.status).toBe("maybe");
    expect(p.options!.map((o) => o.id)).toContain("arroz");
    expect(p.options!.length).toBeLessThanOrEqual(3);
  });
  it("la preparación cambia la parte: pollo frito = pollo apanado", () => {
    expect(a("pollo frito")).toEqual(["known:pollo_apanado"]);
    expect(a("carne asada y arroz")).toEqual(["known:carne", "known:arroz"]);
  });
});

describe("v6: preguntas, totales y Mano", () => {
  it("como mucho dos preguntas, las que más mueven el plato, y no se repite lo que el texto ya dijo", () => {
    expect(questionsFor(["ensalada", "albacora"], "ensalada de atún").map((q) => q.id)).toEqual(["ensalada_alino", "atun_aceite"]);
    expect(questionsFor(["ensalada", "albacora"], "ensalada de atún en aceite sin aliño").map((q) => q.id)).toEqual([]);
    expect(questionsFor(["ensalada", "albacora", "pollo", "carne"], "x").length).toBe(2);
  });
  it("con una parte sin cifras no hay total engañoso: la frase dice cuál falta", () => {
    const r = computeParts([{ id: "ensalada", qty: 1 }], ["jugo naranjilla sin azucar"]);
    expect(r.complete).toBe(false);
    expect(r.missingNote).toContain("jugo naranjilla sin azucar");
    expect(computeParts([{ id: "arroz", qty: 1 }]).missingNote).toBeNull();
  });
  it("la Mano habla en palmas y puños, sin gramos", () => {
    expect(handText("albacora", 1)).toBe("Atún · 1 palma");
    expect(handText("arroz", 2)).toBe("Arroz · 2 puños");
    expect(handText("arroz", 0.5)).toBe("Arroz · ½ puño");
    expect(handText("cerveza", 1)).toBeNull();
    expect(handText("albacora", 1)).not.toMatch(/\d+ g\b/);
  });
});

describe("R-01 · el trago no se guarda solo", () => {
  it("sin mezclador se suma cola de 200 ml y se dice; con mezclador elegido se respeta; «agua o nada» no suma", () => {
    const solo = computeParts([{ id: "trago", qty: 1 }]);
    expect(solo.assumedNote).toMatch(/cola de 200 ml/); expect(solo.rows.map((r) => r.id)).toEqual(["trago", "cola_mezcla"]); expect(solo.total.est.kcal).toBeCloseTo(184, 0);
    const jugo = computeParts([{ id: "trago", qty: 1 }, { id: "mezcla_jugo", qty: 1 }]);
    expect(jugo.assumedNote).toBeNull(); expect(jugo.rows.map((r) => r.id)).toEqual(["trago", "mezcla_jugo"]);
    const nada = computeParts([{ id: "trago", qty: 1 }, { id: "sin_mezcla", qty: 1 }]);
    expect(nada.assumedNote).toBeNull(); expect(nada.total.est.kcal).toBe(100);
  });
  it("«ron» abre la pregunta «¿Con qué lo bajaste?» salvo que el texto ya lo diga", () => {
    expect(questionsFor(["trago"], "un ron").map((q) => q.id)).toContain("trago_mezcla");
    expect(questionsFor(["trago"], "un ron con cola").map((q) => q.id)).not.toContain("trago_mezcla");
  });
});
