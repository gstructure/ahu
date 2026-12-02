import { describe, expect, it } from "vitest";
import { g, saludo } from "./voice";

describe("voz", () => {
  it("g() usa el género de la persona; sin dato, masculino", () => {
    expect(g({ sex: "female" }, "bienvenido", "bienvenida")).toBe("bienvenida");
    expect(g({ sex: "male" }, "bienvenido", "bienvenida")).toBe("bienvenido");
    expect(g(undefined, "listo", "lista")).toBe("listo");
  });
  it("el saludo sigue la hora de Guayaquil (UTC−5)", () => {
    expect(saludo(new Date("2026-12-02T13:00:00Z"), "Ana")).toBe("Buenos días, Ana."); // 08:00 local
    expect(saludo(new Date("2026-12-02T18:00:00Z"))).toBe("Buenas tardes.");          // 13:00 local
    expect(saludo(new Date("2026-12-02T01:30:00Z"), "Ana")).toBe("Buenas noches, Ana."); // 20:30 del día anterior
  });
});
