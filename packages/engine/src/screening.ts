import type { Assessment, ScreeningRoute } from "@ahu/shared";

/**
 * Rutas E1–E5 (Doc 03 §4). La correspondencia clínica fina (enfermedad × intensidad) NO está
 * aprobada (Doc 05 §2: "no añadir criterios clínicos"), así que cualquier condición/restricción
 * conocida RETIENE (E3). Nunca se asigna por defecto ante incertidumbre.
 */
export interface ScreeningResult {
  route: ScreeningRoute;
  /** Códigos de decisión estables; el texto visible los traduce (el LLM no decide). */
  codes: string[];
  /** Campos faltantes que dejan pendiente la función afectada (E2). */
  missing: string[];
}

export const RULES_VERSION = "screening-1";

export function screen(a: Assessment): ScreeningResult {
  const codes: string[] = [];

  // E4 — urgencia: prevalece sobre todo y no espera más formularios.
  if (a.acuteSymptomsNow === true) return { route: "E4", codes: ["ACUTE_SYMPTOMS"], missing: [] };

  // E5 — fuera del Alfa.
  if (a.ageYears !== undefined && a.ageYears < 18) return { route: "E5", codes: ["MINOR"], missing: [] };
  if (a.pregnancyOrPostpartum === "yes") return { route: "E5", codes: ["SPECIFIC_PROGRAMMING_NEEDED"], missing: [] };

  // E3 — valoración profesional: nunca se desbloquea por aceptar el aviso (INT14).
  if (a.concerningSymptoms === "yes") codes.push("SYMPTOMS_REPORTED");
  if (a.knownConditionOrProfessionalRestriction === "yes") codes.push("CONDITION_OR_RESTRICTION");
  // Dolor: solo una molestia muscular con zona conocida sigue adelante (el plan evita esa zona). Todo lo demás —punzante, articular, con
  // hinchazón, que empeora, o una lesión— retiene; sin el detalle, también (la incertidumbre nunca se asigna por defecto).
  const softPain = a.currentPain === "yes" && a.painKind === "soreness" && a.painArea !== undefined && a.painArea !== "other";
  if (a.currentPain === "yes" && !softPain) codes.push("CURRENT_PAIN");
  if (a.pastInjuryStatus === "active" && !softPain) codes.push("ACTIVE_INJURY");
  if (codes.length) return { route: "E3", codes, missing: [] };

  // E2 — información incompleta o "no sé": no equivale a "no".
  const missing: string[] = [];
  const need = (ok: boolean, name: string) => { if (!ok) missing.push(name); };
  const answered = (t: string | undefined) => t === "no" || t === "yes";
  need(a.ageYears !== undefined, "ageYears");
  need(answered(a.pregnancyOrPostpartum), "pregnancyOrPostpartum");
  need(answered(a.concerningSymptoms), "concerningSymptoms");
  need(answered(a.knownConditionOrProfessionalRestriction), "knownConditionOrProfessionalRestriction");
  need(answered(a.currentPain), "currentPain");
  need(a.pastInjuryStatus === "none" || a.pastInjuryStatus === "resolved" || softPain, "pastInjuryStatus");
  need(a.experience !== undefined, "experience");
  need(a.place !== undefined, "place");
  need(a.daysPerWeek !== undefined, "daysPerWeek");
  need(a.minutes !== undefined, "minutes");
  if (missing.length) return { route: "E2", codes: ["INFORMATION_INCOMPLETE"], missing };

  return { route: "E1", codes: softPain ? ["CATALOG_GENERAL", "PAIN_AREA_AVOIDED"] : ["CATALOG_GENERAL"], missing: [] };
}
