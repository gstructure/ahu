import { describe, expect, it } from "vitest";
import { EXERCISES } from "./index";

describe("fichas de ejercicio: datos para el descanso", () => {
  it("cada ejercicio trae al menos 2 datos cortos (por qué, qué se siente bien hecho, por qué este rango)", () => {
    for (const e of EXERCISES) { expect(e.restTips.length, e.id).toBeGreaterThanOrEqual(2); for (const t of e.restTips) expect(t.length, e.id).toBeLessThanOrEqual(220); }
  });
});
