import type { Assessment, Equipment } from "@ahu/shared";

/**
 * Del onboarding conversacional (encargo v2 §5.2) a los campos que usan el cribado y la selección.
 * Solo RELLENA lo que falta: lo que la persona respondió de forma explícita nunca se pisa. Determinista y sin modelo.
 */
export const GYM_EQUIPMENT: readonly Equipment[] = ["dumbbells", "adjustable_bench", "stable_support", "firm_chair", "cable_pulley", "leg_press", "trap_bar", "seat_with_back", "calf_step", "floor_space", "pullup_bar", "dip_bars", "assisted_pullup"];
export const HOME_DUMBBELLS_EQUIPMENT: readonly Equipment[] = ["dumbbells", "stable_support", "firm_chair", "floor_space"];
export const HOME_NONE_EQUIPMENT: readonly Equipment[] = ["stable_support", "firm_chair", "floor_space"];

export const equipmentFor = (place: Assessment["place"]): Equipment[] =>
  [...(place === "gym" ? GYM_EQUIPMENT : place === "home_dumbbells" ? HOME_DUMBBELLS_EQUIPMENT : place === "home_none" ? HOME_NONE_EQUIPMENT : [])];

const EXPERIENCE: Record<NonNullable<Assessment["experienceLevel"]>, NonNullable<Assessment["experience"]>> = {
  never: "none", returning: "returning_unverified", active_lt6m: "recent_continuous", active_6m_plus: "recent_continuous",
};

/** `patch` = lo que llegó en esta petición; si cambia `place` sin traer `equipment`, el equipo se recalcula para el lugar nuevo. */
export function deriveFromOnboarding(merged: Partial<Assessment>, patch: Partial<Assessment> = {}): Partial<Assessment> {
  const out: Partial<Assessment> = {};
  if (merged.experience === undefined && merged.experienceLevel) out.experience = EXPERIENCE[merged.experienceLevel];
  if (merged.place && (!merged.equipment?.length || (patch.place !== undefined && patch.equipment === undefined))) out.equipment = equipmentFor(merged.place);
  if (merged.currentPain === "yes" && merged.painKind === "soreness" && merged.painArea && merged.pastInjuryStatus === "active") out.pastInjuryStatus = "none"; // molestia muscular: no es lesión
  else if (merged.pastInjuryStatus === undefined) {
    if (merged.currentPain === "yes") out.pastInjuryStatus = merged.painKind === "soreness" && merged.painArea ? "none" : "active";
    else if (merged.currentPain === "no") out.pastInjuryStatus = "none";
  }
  if (merged.pregnancyOrPostpartum === undefined && merged.sex === "male") out.pregnancyOrPostpartum = "no"; // la pregunta solo se hace a mujeres
  return out;
}

/** Pantalla «Antes de entrenar»: ¿ya respondió lo de salud (y lo de embarazo, solo si es mujer)? */
export function safetyAnswered(a: Partial<Assessment>): boolean {
  const ok = (t: string | undefined) => t === "yes" || t === "no";
  return ok(a.concerningSymptoms) && ok(a.knownConditionOrProfessionalRestriction) && ok(a.currentPain) && (a.currentPain !== "yes" || (a.painKind !== undefined && (a.painKind !== "soreness" || a.painArea !== undefined))) && (a.sex === "male" || ok(a.pregnancyOrPostpartum));
}

/** Datos mínimos del onboarding completos (antes de armar el plan). */
export function onboardingComplete(a: Partial<Assessment>): boolean {
  return !!(a.name && a.sex && a.ageYears && a.experienceLevel && a.place && a.whoCooks && a.daysPerWeek && a.minutes && a.priorAttempts && safetyAnswered(a));
}
