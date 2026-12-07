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

  it("T07/INT03: siguiente carga +20 % no se propone; se sugiere una serie extra", () => {
    const d = decideLoadProgression([exp(), exp()], { ...ctx, availableLoads: [10, 12] });
    expect(d).toMatchObject({ code: "ADD_VOLUME", action: "hold", option: "set", blockedTo: 12 });
  });

  it("P-CARGA v2: con la serie extra ya añadida, el salto grande alarga la bajada (las repeticiones ya están al tope)", () => {
    const d = decideLoadProgression([exp(), exp()], { ...ctx, availableLoads: [10, 12], baseSets: 1 });
    expect(d).toMatchObject({ code: "ADD_VOLUME", option: "slower" });
  });

  it("P-CARGA v2: mancuernas de hasta 10 kg aceptan hasta 10 %", () => {
    const light = decideLoadProgression([exp({ load: 9.5 }), exp({ load: 9.5 })], { ...ctx, availableLoads: [9.5, 10] });
    expect(light).toMatchObject({ code: "PROPOSE_INCREASE", to: 10 });
    const heavy = decideLoadProgression([exp({ load: 12 }), exp({ load: 12 })], { ...ctx, availableLoads: [12, 12.8] });
    expect(heavy.code).toBe("ADD_VOLUME");
  });

  it("v8.1: primero repeticiones; aunque el salto sea grande, antes del techo no se suma serie ni se sube peso", () => {
    const below = exp({ reps: [12, 11, 10] });
    const d = decideLoadProgression([below, below], { ...ctx, availableLoads: [10, 15] });
    expect(d).toMatchObject({ code: "HOLD_LOAD", action: "hold", suggestAddRep: true });
  });

  it("v8.1: en el techo con salto pequeño sube el peso, sin sumar serie", () => {
    expect(decideLoadProgression([exp(), exp()], ctx).code).toBe("PROPOSE_INCREASE");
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

describe("síntomas: la suspensión no se levanta sola (encargo v2 §5.1.8)", () => {
  const ctx = { repRange: [10, 12] as const, plannedSets: 2, availableLoads: [10, 12.5] };
  const clean = (n: number) => ({ at: new Date(2026, 0, n), exerciseId: "AHU-E01", exerciseVersion: 1, stage: "A1" as const, equipmentId: "default", load: 10, unit: "per_dumbbell" as const, reps: [12, 12], hadMargin: true, controlReported: true, symptomsPending: false });
  it("con una sesión limpia posterior, sigue suspendida mientras la persona no confirme", () => {
    expect(decideLoadProgression([clean(1), clean(2)], { ...ctx, symptomHold: true })).toMatchObject({ code: "SYMPTOMS_SUSPEND", action: "hold" });
  });
  it("al confirmar la persona (symptomHold=false), la progresión vuelve a evaluarse", () => {
    expect(decideLoadProgression([clean(1), clean(2)], { ...ctx, symptomHold: false }).code).not.toBe("SYMPTOMS_SUSPEND");
  });
});
