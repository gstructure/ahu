import { describe, expect, it } from "vitest";
import { equipmentFor, deriveFromOnboarding, onboardingComplete, safetyAnswered } from "./onboarding";
import { screen } from "./screening";
import { AssessmentSchema } from "@ahu/shared";

const base = { name: "Ana", sex: "female" as const, ageYears: 34, priorAttempts: "many" as const, experienceLevel: "never" as const, place: "gym" as const, whoCooks: "me" as const, daysPerWeek: 3 as const, minutes: 45 as const,
  concerningSymptoms: "no" as const, knownConditionOrProfessionalRestriction: "no" as const, currentPain: "no" as const, pregnancyOrPostpartum: "no" as const };

describe("onboarding → campos del cribado y la selección", () => {
  it("rellena experiencia, equipo y lesión previa; el cribado llega a E1 sin la pantalla de evaluación", () => {
    const filled = { ...base, ...deriveFromOnboarding(base) };
    expect(filled.experience).toBe("none"); expect(filled.equipment).toEqual(equipmentFor("gym")); expect(filled.pastInjuryStatus).toBe("none");
    expect(screen(AssessmentSchema.parse(filled)).route).toBe("E1");
  });
  it("«¿Quién cocina?» ya no es requisito del onboarding (se pregunta en Comer)", () => {
    const { whoCooks: _w, ...sin } = base;
    expect(onboardingComplete(sin)).toBe(true);
  });
  it("lo explícito no se pisa", () => {
    expect(deriveFromOnboarding({ ...base, experience: "recent_continuous", equipment: ["dumbbells"] })).toEqual({ pastInjuryStatus: "none" });
  });
  it("niveles de experiencia → historial del cribado", () => {
    const e = (experienceLevel: typeof base.experienceLevel | "returning" | "active_lt6m" | "active_6m_plus") => deriveFromOnboarding({ ...base, experienceLevel }).experience;
    expect([e("never"), e("returning"), e("active_lt6m"), e("active_6m_plus")]).toEqual(["none", "returning_unverified", "recent_continuous", "recent_continuous"]);
  });
  it("dolor actual «sí» → lesión activa → el cribado retiene (E3), nunca se ofrece como caso normal", () => {
    const a = { ...base, currentPain: "yes" as const }; const filled = { ...a, ...deriveFromOnboarding(a) };
    expect(filled.pastInjuryStatus).toBe("active"); expect(screen(AssessmentSchema.parse(filled)).route).toBe("E3");
  });
  it("molestia muscular con zona → no es lesión activa y el plan sigue; sin detalle, el dolor se completa antes de armar el plan", () => {
    const a = { ...base, currentPain: "yes" as const, painKind: "soreness" as const, painArea: "foot_ankle" as const }; const filled = { ...a, ...deriveFromOnboarding(a) };
    expect(filled.pastInjuryStatus).toBe("none"); expect(screen(AssessmentSchema.parse(filled)).route).toBe("E1");
    expect(safetyAnswered({ ...base, currentPain: "yes" })).toBe(false);
    expect(safetyAnswered({ ...base, currentPain: "yes", painKind: "soreness" })).toBe(false);
    expect(safetyAnswered({ ...base, currentPain: "yes", painKind: "soreness", painArea: "knee" })).toBe(true);
    expect(safetyAnswered({ ...base, currentPain: "yes", painKind: "joint_or_sharp" })).toBe(true);
  });
  it("cambiar de lugar recalcula el equipo; si la persona trae equipo propio, se respeta", () => {
    const gymData = { ...base, equipment: equipmentFor("gym") };
    expect(deriveFromOnboarding({ ...gymData, place: "home_dumbbells" }, { place: "home_dumbbells" }).equipment).toEqual(equipmentFor("home_dumbbells"));
    expect(deriveFromOnboarding({ ...gymData, place: "home_dumbbells", equipment: ["dumbbells"] }, { place: "home_dumbbells", equipment: ["dumbbells"] }).equipment).toBeUndefined();
  });
  it("embarazo: solo se pregunta a mujeres; para hombres se completa «no»; sin responder en mujeres no se completa", () => {
    expect(deriveFromOnboarding({ ...base, sex: "male", pregnancyOrPostpartum: undefined }).pregnancyOrPostpartum).toBe("no");
    expect(deriveFromOnboarding({ ...base, sex: "female", pregnancyOrPostpartum: undefined }).pregnancyOrPostpartum).toBeUndefined();
    expect(safetyAnswered({ ...base, sex: "female", pregnancyOrPostpartum: undefined })).toBe(false);
    expect(safetyAnswered({ ...base, sex: "male", pregnancyOrPostpartum: undefined })).toBe(true);
  });
  it("«no sé» y omitido NO cuentan como respuesta (Doc 05 §5): el onboarding no avanza como si fuera «no»", () => {
    expect(onboardingComplete(base)).toBe(true);
    expect(onboardingComplete({ ...base, currentPain: "unknown" })).toBe(false);
    expect(onboardingComplete({ ...base, name: undefined })).toBe(false);
  });
});
