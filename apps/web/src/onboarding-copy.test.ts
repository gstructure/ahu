import { describe, expect, it } from "vitest";
import { historiaCard } from "./onboarding-copy";

describe("«Tu historia»: un solo mensaje coherente", () => {
  it("con varios motivos: primero el reconocimiento, luego cada motivo una sola vez y sin saludos repetidos", () => {
    const t = historiaCard("many", ["bored", "no_time", "too_strict"])!;
    expect(t.startsWith("Eso le pasa a mucha gente.")).toBe(true);
    expect((t.match(/Gracias por/g) ?? []).length).toBe(0);
    expect((t.match(/Eso le pasa/g) ?? []).length).toBe(1);
    for (const frag of ["ninguna comida está vetada", "complemento", "tu semana"]) expect(t).toContain(frag);
  });
  it("la promesa de rotar un accesorio por semana solo se hace si el motor puede cumplirla", () => {
    expect(historiaCard("once", ["bored"], true)).toContain("Cada semana cambia un complemento");
    expect(historiaCard("once", ["bored"], false)).toContain("cuando haya opciones para tu equipo");
    expect(historiaCard("once", ["bored"], false)).not.toContain("Cada semana cambia");
  });
  it("sin motivos y primera vez no inventan nada", () => {
    expect(historiaCard("first_time", [])).toMatch(/Primera vez/);
    expect(historiaCard(undefined, [])).toBeNull();
  });
});
