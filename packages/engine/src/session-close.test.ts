import { describe, expect, it } from "vitest";
import { describeSession } from "./session-close";

const f = { exercisesDone: 3, exercisesPlanned: 4, minutes: 28, setsSkipped: 0, swaps: 0, removedForPain: 0, difficulty: null, first: false } as const;
describe("cierre de la sesión (DES: describe, no elogia)", () => {
  it("dice lo que pasó con datos de la sesión", () => {
    expect(describeSession(f)).toBe("Hiciste 3 de 4 ejercicios en 28 min.");
    expect(describeSession({ ...f, swaps: 1, setsSkipped: 2, removedForPain: 1, difficulty: "hard", first: true }))
      .toBe("Hiciste 3 de 4 ejercicios en 28 min. Cambiaste 1 ejercicio por otro equivalente. Saltaste 2 series. Dejaste 1 ejercicio fuera por una molestia; queda anotada. La sentiste difícil. Es tu primer entreno en Ahú.");
  });
  it("sin ejercicios no finge nada", () => expect(describeSession({ ...f, exercisesDone: 0 })).toMatch(/ningún ejercicio/));
  it("ninguna variante elogia, califica ni compara", () => {
    for (const d of [null, "easy", "adequate", "hard"] as const) for (const first of [false, true]) {
      const t = describeSession({ ...f, swaps: 1, setsSkipped: 1, removedForPain: 1, difficulty: d, first });
      expect(t).not.toMatch(/bien hecho|excelente|genial|increíble|orgull|felicit|buen trabajo|lo lograste|campe|crack|mejor que|racha|¡/i);
    }
  });
});
