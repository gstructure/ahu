import { describe, expect, it } from "vitest";
import { decideLoadProgression, type Exposure, type ProgressionContext } from "./progression";

const ctx: ProgressionContext = {
  repRange: [10, 12],
  plannedSets: 2,
  availableLoads: [8, 10, 10.5, 12, 14],
};

const exp = (over: Partial<Exposure> = {}): Exposure => ({
  exerciseId: "AHU-E04",
  exerciseVersion: 1,
  stage: "A1",
  equipmentId: "mancuernas",
  load: 10,
  unit: "per_dumbbell",
  reps: [12, 12],
  hadMargin: true,
  controlReported: true,
  symptomsPending: false,
  ...over,
});

describe("P-CARGA (Doc 04 §8.2)", () => {
  it("T05: 12/11 con carga constante mantiene carga", () => {
    const d = decideLoadProgression([exp({ reps: [12, 11] })], ctx);
    expect(d.action).toBe("hold");
  });

  it("T06: dos exposiciones 12/12 con margen y paso de 5 % proponen incremento", () => {
    const d = decideLoadProgression([exp(), exp()], ctx);
    expect(d).toMatchObject({ code: "PROPOSE_INCREASE", from: 10, to: 10.5 });
  });

  it("T07/INT03: siguiente carga +20 % no se propone", () => {
    const d = decideLoadProgression([exp(), exp()], { ...ctx, availableLoads: [10, 12] });
    expect(d.code).toBe("NO_COMPATIBLE_INCREMENT");
  });

  it("una sola exposición al tope no basta", () => {
    expect(decideLoadProgression([exp()], ctx).action).toBe("hold");
  });

  it("T08/INT15: sin margen/control reportado no hay progresión inventada", () => {
    const d = decideLoadProgression([exp({ hadMargin: undefined }), exp({ hadMargin: undefined })], ctx);
    expect(d.code).toBe("INSUFFICIENT_DATA");
  });

  it("T19: cambio de variante/equipo/etapa reinicia comparación", () => {
    for (const change of [{ equipmentId: "otra" }, { stage: "A0" as const }, { exerciseVersion: 2 }]) {
      const d = decideLoadProgression([exp(), exp(change)], ctx);
      expect(d.action).toBe("hold");
    }
  });

  it("síntomas pendientes suspenden la regla", () => {
    const d = decideLoadProgression([exp(), exp({ symptomsPending: true })], ctx);
    expect(d.code).toBe("SYMPTOMS_SUSPEND");
  });

  it("sin cargas disponibles conocidas no propone", () => {
    const d = decideLoadProgression([exp(), exp()], { ...ctx, availableLoads: [] });
    expect(d.code).toBe("NO_COMPATIBLE_INCREMENT");
  });

  it("es determinista", () => {
    const h = [exp(), exp()];
    expect(decideLoadProgression(h, ctx)).toEqual(decideLoadProgression(h, ctx));
  });
});
