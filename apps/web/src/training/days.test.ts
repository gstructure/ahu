import { describe, expect, it } from "vitest";
import { DEFAULT_DAYS, dayName, firstTrainingDay, letterFor, weekdayIndex } from "./days";

describe("días de entreno", () => {
  it("A y B se reparten en orden sobre los días elegidos", () => {
    expect(letterFor([4, 0, 2], ["A", "B", "A"])).toEqual({ 0: "A", 2: "B", 4: "A" });
    expect(letterFor([1, 5], ["A", "B"])).toEqual({ 1: "A", 5: "B" });
  });
  it("el primer día de entreno cuenta desde hoy, en hora de Guayaquil", () => {
    const lunesMediodia = new Date("2026-12-07T17:00:00Z"); // lunes 12:00 en Guayaquil
    expect(weekdayIndex(lunesMediodia)).toBe(0);
    expect(firstTrainingDay(lunesMediodia, [0, 2, 4])).toEqual({ day: 0, label: "hoy" });
    expect(firstTrainingDay(lunesMediodia, [1, 4])).toEqual({ day: 1, label: "mañana" });
    expect(firstTrainingDay(lunesMediodia, [4, 6])).toEqual({ day: 4, label: "el viernes" });
    expect(firstTrainingDay(new Date("2026-12-07T03:00:00Z"), [6])?.day).toBe(6); // domingo 22:00 en Guayaquil
    expect(firstTrainingDay(lunesMediodia, [])).toBeNull();
  });
  it("el reparto por defecto tiene tantos días como días por semana", () => {
    for (const n of [2, 3, 4]) expect(DEFAULT_DAYS[n]).toHaveLength(n);
  });
  it("el nombre del día sale de lo que lleva la sesión", () => {
    const ex = (id: string) => ({ id, name: id, stage: "A0", dose: { sets: 1, repMin: 8, repMax: 10 }, restSeconds: [60, 90], reason: "" }) as never;
    expect(dayName([ex("AHU-E01"), ex("AHU-E20")]).title).toBe("Día de pierna");
    expect(dayName([ex("AHU-E04"), ex("AHU-E07")]).title).toBe("Día de torso");
    expect(dayName([ex("AHU-E01"), ex("AHU-E04")]).title).toBe("Día de cuerpo completo");
  });
});
