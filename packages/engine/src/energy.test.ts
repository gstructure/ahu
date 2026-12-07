import { afterEach, describe, expect, it } from "vitest";
import { ENERGY, setEnergyReview, activityFactor, dayLine, energyEligibility, energyPlan, remainingKcal, restingEnergy, type EnergyInput } from "./energy";

const base = (o: Partial<EnergyInput> = {}): EnergyInput => ({
  sex: "male", ageYears: 35, heightCm: 175, weightKg: 90, daysPerWeek: 3, minutes: 45, work: "sentado", pregnancyOrPostpartum: "no",
  d10Recent: false, screeningHeld: false, reviewApproved: true, ...o,
});
afterEach(() => setEnergyReview({ status: "pending", reviewer: null, reviewedAt: null }));

describe("conteo de calorías: motor determinista", () => {
  it("Mifflin-St Jeor documentado: hombre 90 kg, 175 cm, 35 años", () => {
    expect(restingEnergy({ sex: "male", weightKg: 90, heightCm: 175, ageYears: 35 })).toBe(10 * 90 + 6.25 * 175 - 5 * 35 + 5);
    expect(Math.round(restingEnergy({ sex: "female", weightKg: 70, heightCm: 165, ageYears: 30 }))).toBe(1420);
  });
  it("factor de actividad 1,3–1,6 según trabajo y minutos semanales de entrenamiento", () => {
    expect(activityFactor({ days: 0, minutes: 0, work: "sentado" })).toBe(1.3);
    expect(activityFactor({ days: 3, minutes: 45, work: "sentado" })).toBeCloseTo(1.4, 5); // 135 min/sem
    expect(activityFactor({ days: 4, minutes: 60, work: "fisico" })).toBeCloseTo(1.6, 5); // 1,45 + 0,15 = 1,6 (tope)
    expect(activityFactor({ days: 4, minutes: 60, work: "fisico" })).toBeLessThanOrEqual(1.6);
  });
  it("déficit del ritmo de GOAL (0,6 %/sem, 7.700 kcal/kg) con tope del 20 % del gasto", () => {
    const p = energyPlan(base())!;
    expect(p.maintenanceKcal).toBeGreaterThan(p.targetKcal);
    // 90 kg × 0,6 % × 7.700 / 7 ≈ 594 kcal/día pedirían; el tope del 20 % del gasto (≈ 2.550 kcal) lo deja en ≈ 510.
    expect(p.deficitKcal).toBeLessThanOrEqual(Math.round(p.maintenanceKcal * 0.2) + 10); expect(p.deficitKcal).toBeLessThan(594);
    const light = energyPlan(base({ weightKg: 70, heightCm: 175, daysPerWeek: 4, minutes: 60, work: "fisico" }))!; // pide ≈ 462, no topa
    expect(light.deficitKcal).toBeGreaterThanOrEqual(440); expect(light.deficitKcal).toBeLessThanOrEqual(480);
  });
  it("piso: nunca por debajo del gasto en reposo ni de 1.200 (mujeres) / 1.500 (hombres), y lo explica", () => {
    const f = energyPlan(base({ sex: "female", weightKg: 55, heightCm: 160, ageYears: 55, daysPerWeek: 2, minutes: 20 }))!; // reposo ≈ 1.110: el cálculo cae bajo 1.200
    expect(f.targetKcal).toBe(1200); expect(f.floorApplied).toMatchObject({ kind: "absolute", kcal: 1200 });
    const m = energyPlan(base({ weightKg: 62, heightCm: 175, ageYears: 65, daysPerWeek: 2, minutes: 20 }))!; // reposo ≈ 1.390: el cálculo cae bajo 1.500
    expect(m.targetKcal).toBe(1500); expect(m.floorApplied).not.toBeNull();
    const ok = energyPlan(base())!; expect(ok.floorApplied).toBeNull(); expect(ok.targetKcal).toBeGreaterThan(ok.restingKcal);
  });
  it("macros: proteína 1,6 g/kg (rango 1,4–2,0), grasa mínima 0,6 g/kg y carbohidratos el resto, redondeado", () => {
    const p = energyPlan(base())!;
    expect(p.macros.proteinG).toBe(Math.round((1.6 * 90) / 5) * 5); expect(p.macros.proteinRange).toEqual([Math.round((1.4 * 90) / 5) * 5, Math.round((2.0 * 90) / 5) * 5]);
    expect(p.macros.fatG).toBeGreaterThanOrEqual(0.6 * 90 - 3);
    expect(Math.abs(4 * p.macros.proteinG + 9 * p.macros.fatG + 4 * p.macros.carbsG - p.targetKcal)).toBeLessThan(60);
    expect(p.targetKcal % 10).toBe(0); expect(p.macros.carbsG % 5).toBe(0);
  });
  it("con IMC de 30 o más, la proteína sale del peso meta (o del de referencia), no del actual", () => {
    const heavy = energyPlan(base({ weightKg: 120, heightCm: 170, goalWeightKg: 90 }))!;
    expect(heavy.proteinBasisKg).toBe(90); expect(heavy.macros.proteinG).toBe(Math.round((1.6 * 90) / 5) * 5);
    expect(energyPlan(base({ weightKg: 120, heightCm: 170 }))!.proteinBasisKg).toBeCloseTo(25 * 1.7 * 1.7, 1);
  });
  it("es determinista", () => expect(energyPlan(base())).toEqual(energyPlan(base())));
});

describe("elegibilidad (regla del bloque 5.2): una prueba por caso", () => {
  const why = (o: Partial<EnergyInput>) => energyEligibility(base(o)).reasons;
  it("D10 activo o resuelto en los últimos 90 días", () => { expect(why({ d10Recent: true })).toContain("D10"); expect(energyPlan(base({ d10Recent: true }))).toBeNull(); });
  it("menores de 18", () => { expect(why({ ageYears: 17 })).toContain("MINOR"); expect(why({ ageYears: 18 })).not.toContain("MINOR"); });
  it("embarazo o posparto (y sin responder no cuenta como «no»)", () => {
    expect(why({ sex: "female", pregnancyOrPostpartum: "yes" })).toContain("PREGNANCY");
    expect(why({ sex: "female", pregnancyOrPostpartum: "unknown" })).toContain("PREGNANCY");
    expect(why({ sex: "female", pregnancyOrPostpartum: null })).toContain("PREGNANCY");
    expect(why({ sex: "female", pregnancyOrPostpartum: "no" })).not.toContain("PREGNANCY");
  });
  it("IMC menor de 20", () => { expect(why({ weightKg: 58, heightCm: 175 })).toContain("BMI_LOW"); expect(why({ weightKg: 62, heightCm: 175 })).not.toContain("BMI_LOW"); });
  it("cribado inicial en espera", () => expect(why({ screeningHeld: true })).toContain("SCREENING_HELD"));
  it("falta estatura (se pide opcional) o sexo: no se ofrece y se dice qué dato falta", () => {
    expect(why({ heightCm: null })).toContain("MISSING_HEIGHT"); expect(why({ sex: null })).toContain("MISSING_SEX"); expect(why({ weightKg: null })).toContain("MISSING_WEIGHT");
    expect(energyPlan(base({ heightCm: null }))).toBeNull();
  });
  it("mientras la revisión profesional no esté aprobada, no se ofrece a nadie (aunque cumpla todo lo demás)", () => {
    const i = base({ reviewApproved: undefined });
    expect(ENERGY.review.status).toBe("pending");
    expect(energyEligibility(i)).toMatchObject({ eligible: false, reasons: ["REVIEW_PENDING"] }); expect(energyPlan(i)).toBeNull();
    setEnergyReview({ status: "approved", reviewer: "Revisor externo R-01", reviewedAt: "2026-12-10" });
    expect(energyEligibility(i).eligible).toBe(true);
  });
});

describe("cómo se ve: sin juicio, sin rojo, sin compensar", () => {
  it("«Hoy llevas ≈ X de tu referencia de Y»; con registro parcial lo dice", () => {
    expect(dayLine({ eatenKcal: 1200, targetKcal: 2000, partial: false }).text).toBe("Hoy llevas ≈ 1200 de tu referencia de 2000.");
    expect(dayLine({ eatenKcal: 800, targetKcal: 2000, partial: true }).text).toContain("registro parcial");
  });
  it("si supera la referencia: «Hoy fue un día más alto. Mañana sigue tu plan normal.» y nunca «te pasaste»", () => {
    const l = dayLine({ eatenKcal: 2300, targetKcal: 2000, partial: false });
    expect(l.over).toBe(true); expect(l.text).toContain("Hoy fue un día más alto. Mañana sigue tu plan normal."); expect(l.text).not.toMatch(/te pasaste|compens|exceso/i);
  });
  it("lo que queda nunca es negativo", () => { expect(remainingKcal(2300, 2000)).toBe(0); expect(remainingKcal(1200, 2000)).toBe(800); });
});

describe("v8.1 · conteo: riñón o insulina, IMC alto, lactancia", () => {
  it("«Tengo enfermedad de los riñones o uso insulina»: proteína a lo más 0,8 g/kg del peso base", () => {
    const normal = energyPlan(base())!, cuidado = energyPlan(base({ renalOrInsulin: true }))!;
    expect(normal.macros.proteinG).toBe(Math.round((1.6 * 90) / 5) * 5);
    expect(cuidado.macros.proteinG).toBeLessThanOrEqual(0.8 * cuidado.proteinBasisKg + 2.5);
    expect(cuidado.macros.proteinRange[1]).toBe(cuidado.macros.proteinG);
    expect(cuidado.macros.proteinG).toBeLessThan(normal.macros.proteinG);
  });
  it.each([110, 125, 135])("IMC de 35 o más (%i kg, 175 cm): piso de grasa sobre el peso ajustado y tope de 35 % de las kcal", (kg) => {
    const p = energyPlan(base({ weightKg: kg, heightCm: 175 }))!;
    expect(kg / 1.75 ** 2).toBeGreaterThanOrEqual(35);
    expect(p.macros.fatG).toBeGreaterThanOrEqual(Math.floor((ENERGY.macros.fatMinPerKg * p.proteinBasisKg) / 5) * 5);
    expect(p.macros.fatG).toBeLessThanOrEqual(Math.round((ENERGY.macros.fatMinPerKg * kg) / 5) * 5 + 5); // el peso real ya no manda
    expect((p.macros.fatG * 9) / p.targetKcal).toBeLessThanOrEqual(0.35 + 0.02);
  });
  it("con IMC menor de 35 el piso de grasa sigue sobre el peso real", () => {
    const p = energyPlan(base({ weightKg: 90, heightCm: 175 }))!; // IMC 29
    expect(p.macros.fatG).toBeGreaterThanOrEqual(Math.round((0.6 * 90) / 5) * 5 - 5);
  });
  it("lactancia: «sí» (embarazo, posparto o lactancia) apaga el conteo igual que el embarazo", () => {
    expect(energyEligibility(base({ pregnancyOrPostpartum: "yes" })).reasons).toContain("PREGNANCY");
  });
});
