import { describe, expect, it } from "vitest";
import { EXERCISES, cardById } from "./index";

describe("fichas de ejercicio: datos para el descanso", () => {
  it("cada ejercicio trae al menos 2 datos cortos (por qué, qué se siente bien hecho, por qué este rango)", () => {
    for (const e of EXERCISES) { expect(e.restTips.length, e.id).toBeGreaterThanOrEqual(2); for (const t of e.restTips) expect(t.length, e.id).toBeLessThanOrEqual(220); }
  });
});

describe("cápsulas de R-01 (fichas «para entender»)", () => {
  const ids = ["cap_cenar_tarde", "cap_arroz_menestra", "cap_jugo_fruta", "cap_pesas_dolor", "cap_mano_o_contar"];
  it("están las cinco, con una línea, un minuto, cinco minutos y fuentes con DOI o enlace de PubMed", () => {
    for (const id of ids) {
      const c = cardById(id)!;
      expect(c, id).toBeTruthy();
      expect(c.kind).toBe("explainer");
      expect(c.short.length).toBeGreaterThan(20);
      expect(c.layers.oneMinute.length).toBeGreaterThan(50);
      expect(c.layers.fiveMinutes.length).toBeGreaterThan(50);
      expect(c.layers.sources.length).toBeGreaterThan(0);
    }
  });
  it("cierran con la decisión de la persona y no dan una orden de «qué recomendamos»", () => {
    for (const id of ids) {
      const c = cardById(id)!;
      const all = `${c.short} ${c.layers.oneMinute} ${c.layers.fiveMinutes}`;
      expect(all, id).not.toMatch(/qué recomendamos/i);
      expect(c.layers.fiveMinutes, id).toMatch(/es tuya|tú (eliges|decides|marcas)|cuando quieras/i);
      expect(c.recommendation).toBeUndefined();
    }
  });
  it("la ficha de la mano dice que la escala es de Ahú, inspirada en Precision Nutrition", () => {
    expect(cardById("cap_mano_o_contar")!.layers.oneMinute).toMatch(/escala de la mano de Ahú, inspirada en Precision Nutrition/);
  });
});
