import { describe, expect, it } from "vitest";
import { isTrainingDay, nextAction, type TodayInput } from "./nextAction";

// 2026-12-07 es lunes en Guayaquil (UTC-5); 2026-12-08, martes.
const MON = new Date("2026-12-07T15:00:00Z"); const TUE = new Date("2026-12-08T15:00:00Z");
const base: TodayInput = { now: MON, planStatus: "accepted", protectedMode: false, openSession: false, trainingDays: [0, 3], daysPerWeek: 2, doneToday: false, mealGuideDone: true, reviewDue: false };

describe("nextAction: una sola tarea", () => {
  it("1 · protección o plan retenido manda sobre todo", () => {
    expect(nextAction({ ...base, protectedMode: true, openSession: true })).toEqual({ kind: "protected" });
    expect(nextAction({ ...base, planStatus: "held" })).toEqual({ kind: "protected" });
  });
  it("antes de aceptar el plan, el paso es el del plan", () => {
    expect(nextAction({ ...base, planStatus: "proposed" })).toEqual({ kind: "plan_pending", to: "/propuesta" });
    expect(nextAction({ ...base, planStatus: "none" })).toEqual({ kind: "plan_pending", to: "/onboarding" });
  });
  it("2 · sesión abierta → Retomar, aunque no sea día de entreno", () => {
    expect(nextAction({ ...base, openSession: true })).toEqual({ kind: "resume" });
    expect(nextAction({ ...base, now: TUE, openSession: true })).toEqual({ kind: "resume" });
  });
  it("3 · día de entreno → Empezar; si ya entrenó hoy, «entreno hecho»", () => {
    expect(nextAction(base)).toEqual({ kind: "train" });
    expect(nextAction({ ...base, doneToday: true })).toEqual({ kind: "trained" });
  });
  it("«Necesito descansar» en un día de entreno lo pasa a día libre, sin culpa", () => {
    expect(nextAction({ ...base, restToday: true })).toEqual({ kind: "rest" });
    expect(nextAction({ ...base, restToday: true, openSession: true })).toEqual({ kind: "resume" });
  });
  it("4 · día libre con la guía de comida pendiente → Arma tu almuerzo", () => {
    expect(nextAction({ ...base, now: TUE, mealGuideDone: false })).toEqual({ kind: "meal_guide" });
  });
  it("5 · día libre con la guía completa → Hoy descansas", () => {
    expect(nextAction({ ...base, now: TUE })).toEqual({ kind: "rest" });
  });
  it("6 · revisión pendiente reemplaza a «Hoy descansas», pero no a un día de entreno ni a la guía", () => {
    expect(nextAction({ ...base, now: TUE, reviewDue: true })).toEqual({ kind: "review" });
    expect(nextAction({ ...base, reviewDue: true })).toEqual({ kind: "train" });
    expect(nextAction({ ...base, now: TUE, reviewDue: true, mealGuideDone: false })).toEqual({ kind: "meal_guide" });
  });
  it("usa la hora de Guayaquil: las 21:00 del lunes allá ya son martes en UTC", () => {
    const lateMon = new Date("2026-12-08T02:00:00Z"); // lunes 21:00 en Guayaquil
    expect(isTrainingDay(lateMon, [0], 1)).toBe(true);
    expect(isTrainingDay(new Date("2026-12-08T05:30:00Z"), [0], 1)).toBe(false); // martes 00:30
  });
  it("sin días guardados, usa el reparto por defecto", () => {
    expect(isTrainingDay(MON, null, 3)).toBe(true);
    expect(isTrainingDay(TUE, null, 3)).toBe(false);
  });
});
