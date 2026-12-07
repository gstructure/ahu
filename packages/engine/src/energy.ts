import { GOAL } from "./goal";

/**
 * Conteo de calorías y macros (opcional, con guardas). Determinista: el MODELO NUNCA calcula ni inventa estas cifras
 * (no negociable 4); el coach solo puede repetir y explicar lo que devuelve este motor.
 * Todos los parámetros están en `ENERGY` y quedan pendientes de revisión profesional (docs/REVISION_CONTEO.md):
 * si `ENERGY.review` volviera a pendiente, el conteo no se ofrecería en ninguna pantalla. Hoy está aprobado (R-01, 2026-12-06).
 */
export const ENERGY_RULES_VERSION = "energy-1";
/**
 * Estado de la revisión profesional (R-01). Para aprobar: cambiar `status` a "approved" con revisor y fecha, igual que los demás registros.
 * Mientras esté pendiente, el conteo no se ofrece en ninguna pantalla.
 */
let reviewState: { status: "pending" | "approved"; reviewer: string | null; reviewedAt: string | null } = { status: "approved", reviewer: "Revisor externo R-01", reviewedAt: "2026-12-06" }; // revisión efectuada el 2026-12-06, sin cambios
/** Solo para pruebas: cambia el estado de la revisión en memoria. */
export const setEnergyReview = (r: typeof reviewState): void => { reviewState = r; };
export const ENERGY = {
  get review() { return reviewState; },
  /** Gasto en reposo: Mifflin-St Jeor (kcal/día). */
  mifflin: { weight: 10, height: 6.25, age: 5, male: 5, female: -161 },
  /** Factor de actividad = base por trabajo + aporte del entrenamiento semanal, con tope. */
  activity: {
    job: { sentado: 1.3, de_pie: 1.35, fisico: 1.45 } as Record<WorkType, number>,
    /** Minutos de entrenamiento por semana → aporte. */
    training: [{ minWeekly: 180, add: 0.15 }, { minWeekly: 120, add: 0.1 }, { minWeekly: 60, add: 0.05 }] as { minWeekly: number; add: number }[],
    min: 1.3, max: 1.6,
  },
  /** Ritmo de pérdida de GOAL (0,5–0,7 % del peso por semana) y aproximación de 7.700 kcal por kg de grasa. */
  paceFraction: GOAL.rateMid,
  /**
   * 7.700 kcal por kg de grasa es una APROXIMACIÓN que sobreestima la pérdida sostenida (Hall et al., 2011: el gasto baja al
   * perder peso, así que el mismo déficit rinde menos con las semanas). Por eso el plan no promete una fecha fija: la meta del día
   * y el ritmo se recalculan cada vez que se guarda un peso nuevo (`foodState` lee siempre el peso más reciente).
   */
  kcalPerKg: 7700,
  maxDeficitFraction: 0.2,
  /** Pisos: nunca por debajo del gasto en reposo estimado ni de estos valores. */
  floor: { female: 1200, male: 1500 },
  macros: { proteinPerKg: 1.6, proteinMinPerKg: 1.4, proteinMaxPerKg: 2.0, fatMinPerKg: 0.6, fatShareOfKcal: 0.27, bmiUseGoalWeight: 30, referenceBmi: 25, bmiFatAdjusted: 35, fatMaxShareOfKcal: 0.35, renalProteinPerKg: 0.8 },
  eligibility: { minAge: 18, minBmi: 20, d10WindowDays: 90 },
  round: { kcal: 10, macroG: 5 },
} as const;

export type WorkType = "sentado" | "de_pie" | "fisico";
export type EnergyReason =
  | "REVIEW_PENDING" | "D10" | "MINOR" | "PREGNANCY" | "BMI_LOW" | "SCREENING_HELD" | "MISSING_SEX" | "MISSING_HEIGHT" | "MISSING_WEIGHT" | "MISSING_AGE";

export interface EnergyInput {
  sex: "male" | "female" | null; ageYears: number | null; heightCm: number | null; weightKg: number | null;
  daysPerWeek: number | null; minutes: number | null; work: WorkType | null;
  pregnancyOrPostpartum: "yes" | "no" | "unknown" | "skipped" | null;
  /** D10 activo o resuelto en los últimos 90 días. */
  d10Recent: boolean;
  /** El cribado inicial quedó en espera (ruta distinta de E1). */
  screeningHeld: boolean;
  goalWeightKg?: number | null;
  /** «Tengo enfermedad de los riñones o uso insulina»: la proteína no pasa de 0,8 g/kg y se muestra la línea de cuidado. */
  renalOrInsulin?: boolean | undefined;
  /** Para pruebas: ignora el estado de revisión de ENERGY. En producción no se pasa. */
  reviewApproved?: boolean | undefined;
}

const roundTo = (x: number, step: number) => Math.round(x / step) * step;
export const bmiOf = (kg: number, cm: number) => kg / ((cm / 100) ** 2);

export function restingEnergy(i: { sex: "male" | "female"; weightKg: number; heightCm: number; ageYears: number }): number {
  const m = ENERGY.mifflin;
  return m.weight * i.weightKg + m.height * i.heightCm - m.age * i.ageYears + (i.sex === "male" ? m.male : m.female);
}
export function activityFactor(i: { days: number | null; minutes: number | null; work: WorkType | null }): number {
  const a = ENERGY.activity; const weekly = (i.days ?? 0) * (i.minutes ?? 0);
  const add = a.training.find((t) => weekly >= t.minWeekly)?.add ?? 0;
  return Math.min(a.max, Math.max(a.min, a.job[i.work ?? "sentado"] + add));
}

/** ¿Se puede ofrecer el conteo a esta persona? Devuelve TODAS las razones (la primera manda en el mensaje). */
export function energyEligibility(i: EnergyInput): { eligible: boolean; reasons: EnergyReason[] } {
  const r: EnergyReason[] = [];
  const approved = i.reviewApproved ?? ENERGY.review.status === "approved";
  if (!approved) r.push("REVIEW_PENDING");
  if (i.d10Recent) r.push("D10");
  if (i.ageYears === null) r.push("MISSING_AGE"); else if (i.ageYears < ENERGY.eligibility.minAge) r.push("MINOR");
  if (i.pregnancyOrPostpartum !== "no" && !(i.sex === "male" && i.pregnancyOrPostpartum === null)) r.push("PREGNANCY"); // «sin responder» no es «no»
  if (i.screeningHeld) r.push("SCREENING_HELD");
  if (i.sex === null) r.push("MISSING_SEX");
  if (i.heightCm === null) r.push("MISSING_HEIGHT");
  if (i.weightKg === null) r.push("MISSING_WEIGHT");
  else if (i.heightCm !== null && bmiOf(i.weightKg, i.heightCm) < ENERGY.eligibility.minBmi) r.push("BMI_LOW");
  return { eligible: r.length === 0, reasons: r };
}

export interface EnergyPlan {
  rulesVersion: string;
  restingKcal: number; maintenanceKcal: number;
  /** Referencia diaria que se muestra (≈, redondeada). */
  targetKcal: number;
  /** Cuando el cálculo bajaba del piso, se muestra el piso y se explica. */
  floorApplied: { kind: "rmr" | "absolute"; kcal: number } | null;
  deficitKcal: number;
  macros: { proteinG: number; proteinRange: [number, number]; fatG: number; carbsG: number };
  /** Peso usado para la proteína (el de la persona, o el de referencia si el IMC es 30 o más). */
  proteinBasisKg: number;
}

/** Referencia diaria y macros. Devuelve `null` si la persona no es elegible (el llamador muestra la razón). */
export function energyPlan(i: EnergyInput): EnergyPlan | null {
  if (!energyEligibility(i).eligible) return null;
  const sex = i.sex!, w = i.weightKg!, h = i.heightCm!, age = i.ageYears!;
  const rmr = restingEnergy({ sex, weightKg: w, heightCm: h, ageYears: age });
  const tdee = rmr * activityFactor({ days: i.daysPerWeek, minutes: i.minutes, work: i.work });
  // Déficit: ritmo de GOAL → kg/semana → kcal/día, con tope del 20 % del gasto total.
  const wantedDeficit = (w * ENERGY.paceFraction * ENERGY.kcalPerKg) / 7;
  const deficit = Math.min(wantedDeficit, tdee * ENERGY.maxDeficitFraction);
  let target = tdee - deficit;
  const absFloor = ENERGY.floor[sex];
  let floorApplied: EnergyPlan["floorApplied"] = null;
  if (target < rmr && rmr >= absFloor) { target = rmr; floorApplied = { kind: "rmr", kcal: roundTo(rmr, ENERGY.round.kcal) }; }
  else if (target < absFloor) { target = Math.max(absFloor, rmr); floorApplied = { kind: "absolute", kcal: roundTo(target, ENERGY.round.kcal) }; }
  const targetKcal = roundTo(target, ENERGY.round.kcal);
  // Macros: proteína por kg (del peso meta o de referencia si el IMC es 30 o más), grasa mínima y carbohidratos el resto.
  const m = ENERGY.macros;
  const basis = bmiOf(w, h) >= m.bmiUseGoalWeight ? (i.goalWeightKg ?? m.referenceBmi * (h / 100) ** 2) : w;
  const perKg = i.renalOrInsulin ? Math.min(m.proteinPerKg, m.renalProteinPerKg) : m.proteinPerKg;
  const proteinG = roundTo(perKg * basis, ENERGY.round.macroG);
  // Con IMC de 35 o más, el piso de grasa usa el mismo peso ajustado que la proteína, con un tope práctico del 35 % de las kcal.
  const adjusted = bmiOf(w, h) >= m.bmiFatAdjusted;
  const fatFloorG = adjusted ? Math.min(m.fatMinPerKg * basis, (m.fatMaxShareOfKcal * targetKcal) / 9) : m.fatMinPerKg * w;
  const fatG = roundTo(Math.max(fatFloorG, (m.fatShareOfKcal * targetKcal) / 9), ENERGY.round.macroG);
  const carbsG = Math.max(0, roundTo((targetKcal - 4 * proteinG - 9 * fatG) / 4, ENERGY.round.macroG));
  return {
    rulesVersion: ENERGY_RULES_VERSION, restingKcal: roundTo(rmr, ENERGY.round.kcal), maintenanceKcal: roundTo(tdee, ENERGY.round.kcal), targetKcal, floorApplied,
    deficitKcal: Math.max(0, roundTo(tdee - targetKcal, ENERGY.round.kcal)),
    macros: { proteinG, proteinRange: i.renalOrInsulin ? [roundTo(Math.min(m.proteinMinPerKg, perKg) * basis, ENERGY.round.macroG), proteinG] : [roundTo(m.proteinMinPerKg * basis, ENERGY.round.macroG), roundTo(m.proteinMaxPerKg * basis, ENERGY.round.macroG)], fatG, carbsG },
    proteinBasisKg: Math.round(basis * 10) / 10,
  };
}

/** Texto para la persona cuando no se ofrece (nunca menciona un diagnóstico ni «no eres apto»). */
export function energyReasonText(r: EnergyReason): string {
  return ({
    REVIEW_PENDING: "Próximamente, en revisión profesional.",
    D10: "Por ahora no está disponible; tu acompañamiento sigue con la guía de la mano.",
    MINOR: "Disponible para personas adultas.",
    PREGNANCY: "Por ahora no está disponible durante el embarazo, el posparto o la lactancia; la guía de la mano sigue contigo.",
    BMI_LOW: "No está disponible con tus datos actuales; la guía de la mano o la referencia por plato te sirven más.",
    SCREENING_HELD: "Se activa cuando termines tus preguntas de cuidado.",
    MISSING_SEX: "Falta tu sexo para el cálculo (se pide en tu perfil).",
    MISSING_HEIGHT: "Falta tu estatura para el cálculo: agrégala en Progreso.",
    MISSING_WEIGHT: "Falta tu peso para el cálculo: agrégalo en Progreso.",
    MISSING_AGE: "Falta tu edad para el cálculo.",
  } as Record<EnergyReason, string>)[r];
}

/** Líneas de Hoy y del Constructor, sin juicio: nunca «te pasaste», nunca rojo, nunca compensar. */
export function dayLine(i: { eatenKcal: number; targetKcal: number; partial: boolean }): { text: string; over: boolean } {
  const over = i.eatenKcal > i.targetKcal;
  const base = `Hoy llevas ≈ ${roundTo(i.eatenKcal, 10)} de tu referencia de ${i.targetKcal}${i.partial ? " (registro parcial)" : ""}.`;
  return { text: over ? `${base} Hoy fue un día más alto. Mañana sigue tu plan normal.` : base, over };
}
export const remainingKcal = (eaten: number, target: number): number => Math.max(0, roundTo(target - eaten, 10));
