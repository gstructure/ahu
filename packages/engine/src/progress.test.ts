import { describe, expect, it } from "vitest";
import { chooseScenario, deltaBetween, progressView, type Consistency } from "./progress";

const m = (takenOn: string, weightKg: number | null, waistCm: number | null) => ({ takenOn, weightKg, waistCm });
const c = (sessionsDone: number, sessionsPlanned: number | null = 3): Consistency => ({ sessionsDone, sessionsPlanned, platesSaved: 0 });

describe("delta y vista", () => {
  it("delta desde el inicio con un decimal; el ejemplo del producto: 92,8 → 90,4 = −2,4 kg y cintura −3", () => {
    expect(deltaBetween(m("d", 90.4, 87), m("d", 92.8, 90))).toEqual({ weightKg: -2.4, waistCm: -3 });
  });
  it("un dato ausente da delta desconocido (null), nunca 0", () => {
    expect(deltaBetween(m("d", 90, null), m("d", 92, 90))).toEqual({ weightKg: -2, waistCm: null });
  });
  it("sin check-ins no hay escenario; con línea base y un check-in se compara con la línea base", () => {
    const base = m("2026-12-01", 92.8, 90);
    expect(progressView({ baseline: base, checkins: [], consistency: c(0) })).toMatchObject({ latest: null, scenario: null, sinceStart: null });
    const v = progressView({ baseline: base, checkins: [m("2026-12-08", 92.0, 89)], consistency: c(0) });
    expect(v.sinceStart).toEqual({ weightKg: -0.8, waistCm: -1 }); expect(v.sinceLast).toEqual(v.sinceStart); expect(v.weekNumber).toBe(2);
  });
  it("el check-in anterior es el penúltimo cuando hay varios", () => {
    const v = progressView({ baseline: m("2026-12-01", 92, 90), checkins: [m("2026-12-15", 91, 89), m("2026-12-08", 91.5, 89.5)], consistency: c(0) });
    expect(v.previous?.takenOn).toBe("2026-12-08"); expect(v.sinceLast).toEqual({ weightKg: -0.5, waistCm: -0.5 });
  });
});

describe("escenario del coach (hechos, no modelo)", () => {
  it("sin comparación previa: «start»", () => expect(chooseScenario(null, c(1))).toBe("start"));
  it("A: bajó peso (aunque la cintura no cambie) o bajó la cintura sin peso medido", () => {
    expect(chooseScenario({ weightKg: -0.6, waistCm: 0 }, c(0))).toBe("A");
    expect(chooseScenario({ weightKg: null, waistCm: -1 }, c(0))).toBe("A");
  });
  it("B: peso estable pero bajó la cintura, o peso estable y cumplió los entrenamientos", () => {
    expect(chooseScenario({ weightKg: 0.1, waistCm: -1 }, c(0))).toBe("B");
    expect(chooseScenario({ weightKg: 0, waistCm: 0 }, c(3, 3))).toBe("B");
    expect(chooseScenario({ weightKg: 0.9, waistCm: -1 }, c(0))).toBe("B"); // subió, pero la cintura bajó: reencuadre
  });
  it("C: subió ligeramente sin otra señal, o no hubo cambios y no se cumplió lo previsto", () => {
    expect(chooseScenario({ weightKg: 0.6, waistCm: 0 }, c(3, 3))).toBe("C");
    expect(chooseScenario({ weightKg: 0, waistCm: 0 }, c(1, 3))).toBe("C");
    expect(chooseScenario({ weightKg: null, waistCm: null }, c(0))).toBe("C");
  });
  it("la tolerancia absorbe el ruido: ±0,2 kg es estable", () => {
    expect(chooseScenario({ weightKg: -0.2, waistCm: 0 }, c(0))).toBe("C");
    expect(chooseScenario({ weightKg: 0.2, waistCm: 0 }, c(0))).toBe("C");
  });
  it("bajada muy rápida (≥ 1,5 kg entre check-ins): NO se refuerza; escenario de ritmo", () => {
    expect(chooseScenario({ weightKg: -1.5, waistCm: -2 }, c(3, 3))).toBe("pace");
    expect(chooseScenario({ weightKg: -1.4, waistCm: 0 }, c(0))).toBe("A");
  });
  it("sin previstas conocidas, una sesión realizada cuenta como constancia", () => {
    expect(chooseScenario({ weightKg: 0, waistCm: 0 }, c(1, null))).toBe("B");
  });
});
