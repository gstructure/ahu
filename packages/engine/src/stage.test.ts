import { describe, expect, it } from "vitest";
import { decideStageGate, type StageExposure } from "./stage";

const day = (n: number) => new Date(Date.UTC(2026, 0, 1 + n));
const ex = (n: number, over: Partial<StageExposure> = {}): StageExposure => ({
  exerciseId: "AHU-E01", exerciseVersion: 1, stage: "A0", at: day(n), reps: [12],
  hadMargin: true, controlReported: true, symptom: false, ...over,
});
const four = (over: Partial<StageExposure> = {}) => [ex(0, over), ex(5, over), ex(10, over), ex(15, over)];

describe("puerta A0→A1 (Doc 04 §5)", () => {
  it("T03: cumplir fecha sin datos suficientes no sube (INT02)", () => {
    expect(decideStageGate(four({ hadMargin: undefined }), "A0", 12).code).toBe("INSUFFICIENT_DATA");
  });
  it("menos de cuatro exposiciones", () => {
    expect(decideStageGate(four().slice(0, 3), "A0", 12)).toMatchObject({ code: "NOT_ENOUGH_EXPOSURES", have: 3 });
  });
  it("cuatro exposiciones en menos de dos semanas", () => {
    const h = [ex(0), ex(2), ex(4), ex(6)];
    expect(decideStageGate(h, "A0", 12).code).toBe("SPAN_TOO_SHORT");
  });
  it("T04: cumple todo => propone (no cambia nada por sí solo)", () => {
    expect(decideStageGate(four(), "A0", 12)).toMatchObject({ code: "PROPOSE_A1", action: "propose" });
  });
  it("síntoma suspende; fuera de rango o repeticiones sin registrar no avanzan", () => {
    expect(decideStageGate(four({ symptom: true }), "A0", 12).code).toBe("SYMPTOMS_SUSPEND");
    expect(decideStageGate(four({ reps: [9] }), "A0", 12).code).toBe("OUT_OF_RANGE");
    expect(decideStageGate(four({ reps: [null] }), "A0", 12).code).toBe("INSUFFICIENT_DATA");
  });
  it("en A1 sin exposiciones propias no propone I1", () => expect(decideStageGate(four(), "A1", 10).code).toBe("NOT_ENOUGH_EXPOSURES"));
  it("en I1 no hay etapa siguiente", () => expect(decideStageGate(four(), "I1", 10).code).toBe("ALREADY_TOP"));
  it("A1 → I1: cuatro exposiciones en A1 proponen la siguiente etapa", () => {
    const h = [0, 5, 10, 15].map((n) => ex(n, { stage: "A1", reps: [10] }));
    expect(decideStageGate(h, "A1", 10)).toMatchObject({ code: "PROPOSE_I1", to: "I1" });
  });
  it("quien vuelve de una pausa sube con 2 exposiciones en 7 días (A0 corto)", () => {
    const h = [ex(0), ex(8)];
    expect(decideStageGate(h, "A0", 12, { returning: true })).toMatchObject({ code: "PROPOSE_A1" });
    expect(decideStageGate(h, "A0", 12).code).toBe("NOT_ENOUGH_EXPOSURES");
  });
});
