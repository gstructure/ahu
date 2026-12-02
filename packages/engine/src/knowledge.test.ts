import { describe, expect, it } from "vitest";
import { KNOWLEDGE_CARDS, DECISIONS, MYTHS, cardById } from "@ahu/content";
import { cardVisible, detectsBelief, matchCards, optionsFor, recommend, type KnowledgeProfile } from "./knowledge";

const P = (o: Partial<KnowledgeProfile> = {}): KnowledgeProfile => ({ days: 3, stage: "A0", d10: false, cleared: true, energyEligible: false, triedBefore: [], ...o });
const get = (id: string) => cardById(id)!;

describe("fichas de conocimiento (contenido)", () => {
  it("hay 5 decisiones (4 + reforzar) y 15 mitos, todas pendientes de revisión", () => {
    expect(DECISIONS).toHaveLength(5); expect(MYTHS).toHaveLength(15);
    expect(KNOWLEDGE_CARDS.every((c) => c.review.status === "pending")).toBe(true);
  });
  it("cada ficha trae pregunta de identificar, respuesta corta de máx. 2 líneas, capas, ejemplo de Ecuador y fuentes con URL", () => {
    for (const c of KNOWLEDGE_CARDS) {
      expect(c.question.length, c.id).toBeGreaterThan(10); expect(c.identifyOptions.length, c.id).toBeGreaterThanOrEqual(2);
      expect(c.short.length, c.id).toBeLessThanOrEqual(220); expect(c.layers.oneMinute.length, c.id).toBeGreaterThan(80);
      expect(c.layers.fiveMinutes.length, c.id).toBeGreaterThan(c.layers.oneMinute.length - 200); expect(c.ecuadorExample.length, c.id).toBeGreaterThan(20);
      expect(c.layers.sources.length, c.id).toBeGreaterThan(0); for (const s of c.layers.sources) expect(s.url, c.id).toMatch(/^https:\/\//);
      expect(c.triggers.length, c.id).toBeGreaterThan(0);
    }
    for (const m of MYTHS) expect(m.verdict, m.id).not.toBeNull();
    for (const d of DECISIONS) { expect(d.verdict).toBeNull(); expect(d.options!.length).toBeGreaterThanOrEqual(3); expect(d.recommendation).toBeTruthy(); }
  });
  it("las fichas sensibles (suplementos, dietas restrictivas) existen pero no se muestran mientras estén pendientes", () => {
    const sens = KNOWLEDGE_CARDS.filter((c) => c.sensitive).map((c) => c.id).sort();
    expect(sens).toEqual(["dec_estilo", "myth_detox", "myth_suplementos"]);
    for (const id of sens) expect(cardVisible(get(id), { d10: false })).toBe(false);
    expect(cardVisible(get("myth_arroz"), { d10: false })).toBe(true); // contenido no sensible pendiente: se muestra con etiqueta
  });
});

describe("D10 filtra la educación (no negociable 16)", () => {
  it("bajo D10 desaparecen las fichas restrictivas y las opciones de conteo; sigue el contenido que no sirve para restringir", () => {
    expect(cardVisible({ ...get("dec_estilo"), review: { status: "approved", reviewer: "R", reviewedAt: "2026-01-01" } }, { d10: true })).toBe(false);
    const ids = optionsFor(get("dec_comida"), P({ d10: true, energyEligible: true })).map((v) => v.option.id);
    expect(ids).toEqual(["mano", "plato"]);
    expect(cardVisible(get("myth_arroz"), { d10: true })).toBe(true);
  });
});

describe("decisiones: elegibilidad y recomendación determinista", () => {
  it("contar calorías/macros no se puede elegir mientras no estén aprobadas y sea elegible: «en revisión profesional»", () => {
    const v = optionsFor(get("dec_comida"), P({ energyEligible: false }));
    for (const id of ["calorias", "macros"]) { const o = v.find((x) => x.option.id === id)!; expect(o.eligible).toBe(false); expect(o.unavailable).toMatch(/revisión profesional/); }
    expect(optionsFor(get("dec_comida"), P({ energyEligible: true })).find((x) => x.option.id === "calorias")!.eligible).toBe(true);
  });
  it("un principiante de 2 días solo ve cuerpo completo, con la explicación de por qué", () => {
    const v = optionsFor(get("dec_entrenar"), P({ days: 2, stage: "A0" }));
    expect(v.filter((x) => x.eligible).map((x) => x.option.id)).toEqual(["full_body"]);
    expect(v.find((x) => x.option.id === "split")!.unavailable).toMatch(/al menos 3 días/);
    expect(recommend(get("dec_entrenar"), P({ days: 2 }))!.optionId).toBe("full_body");
  });
  it("con base y 3+ días: A1 → torso y pierna; I1 → split", () => {
    expect(recommend(get("dec_entrenar"), P({ days: 3, stage: "A1" }))!.optionId).toBe("upper_lower");
    expect(recommend(get("dec_entrenar"), P({ days: 4, stage: "I1" }))!.optionId).toBe("split");
  });
  it("intervalos solo con base y cribado sin señales", () => {
    const iv = (p: KnowledgeProfile) => optionsFor(get("dec_cardio"), p).find((x) => x.option.id === "intervals")!.eligible;
    expect(iv(P({ stage: "A0" }))).toBe(false); expect(iv(P({ stage: "A1", cleared: false }))).toBe(false); expect(iv(P({ stage: "A1", cleared: true }))).toBe(true);
  });
  it("la recomendación de comida respeta lo que probó antes y es determinista", () => {
    expect(recommend(get("dec_comida"), P({ triedBefore: ["calorias"] }))!.optionId).toBe("mano");
    expect(recommend(get("dec_comida"), P())!.optionId).toBe("plato");
    expect(recommend(get("dec_comida"), P())).toEqual(recommend(get("dec_comida"), P()));
  });
});

describe("el coach reconoce creencias y elige fichas (máx. 3)", () => {
  it("detecta «dicen que…», «¿engorda…?», «¿es malo…?»", () => {
    for (const t of ["dicen que el arroz engorda", "¿el pan engorda?", "¿es malo comer papa de noche?", "escuché que la fruta tiene mucha azúcar"]) expect(detectsBelief(t), t).toBe(true);
    expect(detectsBelief("hoy entrené piernas")).toBe(false);
  });
  it("relaciona el mensaje con su ficha", () => {
    expect(matchCards("dicen que el arroz engorda", { d10: false }).map((c) => c.id)).toContain("myth_arroz");
    expect(matchCards("¿la papa es mala?", { d10: false }).map((c) => c.id)).toContain("myth_papa");
    expect(matchCards("hola", { d10: false })).toEqual([]);
    expect(matchCards("arroz papa pan fruta jugo noche", { d10: false }).length).toBeLessThanOrEqual(3);
  });
  it("las fichas sensibles pendientes nunca llegan al coach", () => {
    expect(matchCards("¿sirve la creatina como suplemento?", { d10: false }).map((c) => c.id)).not.toContain("myth_suplementos");
  });
});

import { dailyMoment, CURRICULUM, type MomentInput } from "./knowledge";
describe("«Un minuto con tu coach»: uno al día, determinista, con prioridad", () => {
  const M = (o: Partial<MomentInput> = {}): MomentInput => ({ today: "2026-12-03", week: 0, profile: P(), state: {}, yesterday: { dishIds: [], hadJuice: false, hadSymptom: false }, ...o });
  it("1) una creencia del onboarding sin resolver va primero", () => {
    expect(dailyMoment(M({ state: { myth_papa: { initialAnswer: "Sí, lo he escuchado" } }, yesterday: { dishIds: ["seco_pollo"], hadJuice: false, hadSymptom: false } }))).toEqual({ cardId: "myth_papa", reason: "belief" });
  });
  it("2) algo ligado a lo que registró ayer: plato con arroz, jugo o una molestia", () => {
    expect(dailyMoment(M({ yesterday: { dishIds: ["seco_pollo"], hadJuice: false, hadSymptom: false } }))).toEqual({ cardId: "myth_arroz", reason: "yesterday" });
    expect(dailyMoment(M({ yesterday: { dishIds: [], hadJuice: true, hadSymptom: false } }))!.cardId).toBe("myth_jugo");
    expect(dailyMoment(M({ yesterday: { dishIds: [], hadJuice: false, hadSymptom: true } }))!.cardId).toBe("myth_dolor");
  });
  it("3) sin nada de lo anterior, la siguiente decisión del currículo según la semana de Base", () => {
    expect(dailyMoment(M())).toEqual({ cardId: "dec_comida", reason: "curriculum" });
    expect(dailyMoment(M({ state: { dec_comida: { decision: "plato" }, dec_reforzar: { decision: "none" } } }))!.reason).not.toBe("curriculum"); // semana 0: dos decisiones; siguen mitos
    expect(dailyMoment(M({ week: 1, state: { dec_comida: { decision: "plato" }, dec_reforzar: { decision: "none" } } }))).toEqual({ cardId: "dec_entrenar", reason: "curriculum" });
    expect(CURRICULUM).toHaveLength(4);
  });
  it("4) un mito al azar, estable en el día y distinto otro día", () => {
    const st = { dec_comida: { decision: "plato" }, dec_reforzar: { decision: "none" } };
    const a = dailyMoment(M({ state: st })), b = dailyMoment(M({ state: st }));
    expect(a).toEqual(b); expect(a!.reason).toBe("myth");
    const ids = new Set(["2026-12-03", "2026-12-04", "2026-12-05", "2026-12-06", "2026-12-07", "2026-12-08"].map((d) => dailyMoment(M({ today: d, state: st }))!.cardId));
    expect(ids.size).toBeGreaterThan(1);
  });
  it("nunca más de uno al día: si hoy se resolvió, decidió o saltó algo, no hay otro", () => {
    expect(dailyMoment(M({ state: { myth_arroz: { resolvedDay: "2026-12-03" } } }))).toBeNull();
    expect(dailyMoment(M({ state: { dec_comida: { decidedDay: "2026-12-03", decision: "plato" } } }))).toBeNull();
    expect(dailyMoment(M({ state: { myth_papa: { skippedDay: "2026-12-03" } } }))).toBeNull();
    expect(dailyMoment(M({ today: "2026-12-04", state: { myth_arroz: { resolvedDay: "2026-12-03" } } }))).not.toBeNull();
  });
  it("respeta D10: no ofrece fichas restrictivas ni sensibles pendientes", () => {
    const m = dailyMoment(M({ profile: P({ d10: true }), state: { dec_comida: { decision: "plato" }, dec_reforzar: { decision: "none" }, dec_entrenar: { decision: "full_body" }, dec_cardio: { decision: "walk" } } }));
    for (const id of ["myth_suplementos", "myth_detox", "dec_estilo"]) expect(m?.cardId).not.toBe(id);
  });
});
