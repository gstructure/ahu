import { describe, expect, it } from "vitest";
import { DEFAULT_DAYS, GREETING_BANK, comebackDue, dayName, overdueSession, greetingQuestion, nextAction, nextLine, nextTrainingDayAfterToday, pickGreeting, sessionMinutes, type DayItem, type TodayInput } from "./next-action";

// 2026-12-07 es lunes; las 12:00 en Guayaquil = 17:00 UTC.
const monday = new Date("2026-12-07T17:00:00Z");
const tuesday = new Date("2026-12-08T17:00:00Z");
const base: TodayInput = { now: monday, planStatus: "accepted", protectedMode: false, openSession: false, trainingDays: null, daysPerWeek: 2, doneToday: false, mealGuideDone: true, reviewDue: false };
const A: DayItem[] = [
  { id: "AHU-E01", dose: { sets: 3, repMin: 8, repMax: 12 }, restSeconds: [60, 90] },
  { id: "AHU-E08", dose: { sets: 3, repMin: 8, repMax: 12 }, restSeconds: [60, 90] },
  { id: "AHU-E25", dose: { sets: 2, repMin: 10, repMax: 15 }, restSeconds: [45, 60] },
];
const B: DayItem[] = [{ id: "AHU-E04", dose: { sets: 3, repMin: 8, repMax: 12 }, restSeconds: [60, 90] }, { id: "AHU-E06", dose: { sets: 3, repMin: 8, repMax: 12 }, restSeconds: [60, 90] }];

describe("nextAction: una sola tarea, en orden de prioridad", () => {
  it("protección y plan retenido mandan sobre todo", () => {
    expect(nextAction({ ...base, protectedMode: true, openSession: true }).kind).toBe("protected");
    expect(nextAction({ ...base, planStatus: "held" }).kind).toBe("protected");
  });
  it("sin plan aceptado va a terminar el plan", () => {
    expect(nextAction({ ...base, planStatus: "proposed" })).toEqual({ kind: "plan_pending", to: "/propuesta" });
    expect(nextAction({ ...base, planStatus: "none" })).toEqual({ kind: "plan_pending", to: "/onboarding" });
  });
  it("sesión abierta → retomar; día de entreno → empezar; ya entrenó → hecho", () => {
    expect(nextAction({ ...base, openSession: true }).kind).toBe("resume");
    expect(nextAction(base).kind).toBe("train");
    expect(nextAction({ ...base, doneToday: true }).kind).toBe("trained");
  });
  it("día libre: guía de comida pendiente, revisión o descanso", () => {
    expect(nextAction({ ...base, now: tuesday, mealGuideDone: false }).kind).toBe("meal_guide");
    expect(nextAction({ ...base, now: tuesday, reviewDue: true }).kind).toBe("review");
    expect(nextAction({ ...base, now: tuesday }).kind).toBe("rest");
    expect(nextAction({ ...base, restToday: true }).kind).toBe("rest");
  });
  it("el siguiente día de entreno se dice con su día", () => {
    expect(nextTrainingDayAfterToday(monday, null, 2)).toEqual({ day: 3, label: "el jueves" });
    expect(nextTrainingDayAfterToday(tuesday, [0, 1, 3], 3)).toEqual({ day: 3, label: "el jueves" });
    expect(nextTrainingDayAfterToday(monday, [0, 1], 2)?.label).toBe("mañana");
  });
});

describe("nombre y duración del día salen de los ejercicios", () => {
  it("la sesión A real es piernas, hombros y abdomen; la B, pecho y espalda", () => {
    expect(dayName(A).sub).toBe("Piernas y glúteo, hombros y abdomen · 3 ejercicios");
    expect(dayName(A).title).toBe("Día de cuerpo completo");
    expect(dayName(B).sub).toBe("Pecho y espalda · 2 ejercicios");
    expect(dayName(B).title).toBe("Día de torso");
  });
  it("la duración se redondea a 5 minutos y nunca baja de 10", () => {
    for (const items of [A, B, A.slice(0, 1)]) { const m = sessionMinutes(items); expect(m % 5).toBe(0); expect(m).toBeGreaterThanOrEqual(10); }
  });
});

describe("la línea del día es una sola y no depende de quién la dice", () => {
  const facts = { today: A, next: { label: "el jueves", items: B } };
  it("entrena hoy", () => { expect(nextLine({ kind: "train" }, facts)).toBe(`Hoy toca el día de cuerpo completo, unos ${dayName(A).minutes} min.`); });
  it("ya entrenó: dice cuándo sigue", () => { expect(nextLine({ kind: "trained" }, facts)).toMatch(/^Hoy ya entrenaste\. El jueves toca el día de torso, unos \d+ min\.$/); });
  it("no usa el nombre ni «sesión A»", () => { for (const k of ["train", "trained", "rest", "meal_guide", "review", "resume"] as const) expect(nextLine({ kind: k }, facts)).not.toMatch(/sesión [AB]\b/); });
  it("en protección no dice nada de entrenar", () => { expect(nextLine({ kind: "protected" }, facts)).toBe(""); });
});

describe("saludo del coach", () => {
  it("cinco aperturas seguidas no repiten el saludo", () => {
    let last: string | null = null;
    for (let i = 0; i < 40; i++) { const g = pickGreeting(`u1|${i}`, last); expect(g.id).not.toBe(last); last = g.id; }
    expect(GREETING_BANK.length).toBeGreaterThanOrEqual(8);
  });
  it("la pregunta sigue el orden: molestia → última sesión → regreso", () => {
    const all = { painExercise: "Sentadilla", lastSession: { dayName: "ayer", focus: "día de pierna" }, absentDays: 5, returnFocus: "torso" };
    expect(greetingQuestion(all)).toContain("Sentadilla");
    expect(greetingQuestion({ ...all, painExercise: null })).toBe("¿Cómo te sentiste después del día de pierna de ayer?");
    expect(greetingQuestion({ absentDays: 4, returnFocus: "torso" })).toBe("Cuando quieras, hoy son 10 minutos del día de torso.");
    expect(greetingQuestion({ absentDays: 1 })).toBeNull();
  });
  it("después de una sesión, el saludo la nombra", () => {
    expect(greetingQuestion({ lastSession: { dayName: "hoy", focus: "día de torso" } })).toContain("día de torso");
  });
});

describe("v6 · regreso, sesión atrasada y reparto de días", () => {
  it("regreso: 3 días vacíos o más, sin registro hoy; una persona nueva no regresa", () => {
    expect(comebackDue("2026-12-12", ["2026-12-07"])).toBe(true);
    expect(comebackDue("2026-12-10", ["2026-12-07"])).toBe(false); // dos días vacíos
    expect(comebackDue("2026-12-12", ["2026-12-07", "2026-12-12"])).toBe(false); // hoy ya hay registro
    expect(comebackDue("2026-12-12", [])).toBe(false);
  });
  it("la pantalla de regreso va antes del entreno normal, pero después de proteger y de retomar", () => {
    expect(nextAction({ ...base, comeback: true }).kind).toBe("comeback");
    expect(nextAction({ ...base, comeback: true, protectedMode: true }).kind).toBe("protected");
    expect(nextAction({ ...base, comeback: true, openSession: true }).kind).toBe("resume");
    expect(nextAction({ ...base, comeback: true, doneToday: true }).kind).toBe("trained");
  });
  it("la línea de regreso dice 10 minutos del día que toca, sin culpa ni resumen", () => {
    const l = nextLine({ kind: "comeback" }, { today: B, next: null, short: [B[0]!] });
    expect(l).toMatch(/^Hoy, tu primer paso es este: \d+ minutos del día de torso\. Nada más\.$/);
    expect(l).not.toMatch(/extra|sin entrenar|no hiciste|comida|comer/i);
  });
  it("sesión atrasada: más días de entreno pasados que días con registro esta semana", () => {
    const thu = new Date("2026-12-10T17:00:00Z"); // jueves; plan L-X-V
    expect(overdueSession(thu, [0, 2, 4], 3, [])).toBe(true);
    expect(overdueSession(thu, [0, 2, 4], 3, ["2026-12-07"])).toBe(true);
    expect(overdueSession(thu, [0, 2, 4], 3, ["2026-12-07", "2026-12-09"])).toBe(false);
    expect(overdueSession(monday, [0, 2, 4], 3, [])).toBe(false);
  });
  it("por defecto nunca se reparte un sábado ni un domingo (el viernes en la noche rompe la rutina)", () => {
    for (const d of Object.values(DEFAULT_DAYS)) expect(d.every((x) => x <= 4)).toBe(true);
  });
});
