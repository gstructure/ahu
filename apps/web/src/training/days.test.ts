import { describe, expect, it } from "vitest";
import { DEFAULT_DAYS, dayName, firstTrainingDay, letterFor, nextSessionLine, weekdayIndex } from "./days";

describe("días de entreno", () => {
  const ex = (id: string) => ({ id, name: id, stage: "A0", dose: { sets: 1, repMin: 8, repMax: 10 }, restSeconds: [60, 90], reason: "" }) as never;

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
    expect(dayName([ex("AHU-E01"), ex("AHU-E20")]).title).toBe("Día de pierna");
    expect(dayName([ex("AHU-E04"), ex("AHU-E07")]).title).toBe("Día de torso");
    expect(dayName([ex("AHU-E01"), ex("AHU-E04")]).title).toBe("Día de cuerpo completo");
  });
  it("el subtítulo nombra los músculos de verdad de la sesión, no una etiqueta fija", () => {
    // Día A real: piernas + hombros + abdomen (sin pecho ni espalda).
    const a = dayName([ex("AHU-E01"), ex("AHU-E20"), ex("AHU-E08"), ex("AHU-E21"), ex("AHU-E22"), ex("AHU-E09"), ex("AHU-E25")]);
    expect(a.sub).toBe("Piernas y glúteo, hombros y abdomen · 7 ejercicios");
    expect(a.sub).not.toMatch(/pecho|espalda/i);
    // Día B real: pecho, espalda y brazos.
    const b = dayName([ex("AHU-E04"), ex("AHU-E06"), ex("AHU-E07"), ex("AHU-E15"), ex("AHU-E10"), ex("AHU-E11")]);
    expect(b).toMatchObject({ title: "Día de torso", sub: "Pecho, espalda y brazos · 6 ejercicios" });
    expect(dayName([ex("AHU-E01")]).sub).toBe("Piernas y glúteo · 1 ejercicio");
  });
});

describe("v6: la frase de cierre de «Hoy no puedo así»", () => {
  const ex = (id: string) => ({ id, name: id, stage: "A0", dose: { sets: 1, repMin: 8, repMax: 10 }, restSeconds: [60, 90], reason: "" }) as never;
  const planned = { A: [ex("AHU-E01"), ex("AHU-E20")], B: [ex("AHU-E04"), ex("AHU-E07")] };
  const lunes = new Date("2026-12-07T17:00:00Z"); // lunes en Guayaquil
  it("cumplir hoy con la versión corta o en casa: sigue el otro día, con su día y nombre reales", () => {
    expect(nextSessionLine({ now: lunes, trainingDays: [0, 3], planned, letter: "A", sameLetter: false, counts: "Cuenta como tu entreno de hoy." }))
      .toBe("Cuenta como tu entreno de hoy. El jueves sigue el día de torso.");
  });
  it("descansar: el mismo día de entreno pasa al siguiente día de entreno", () => {
    expect(nextSessionLine({ now: lunes, trainingDays: [0, 1], planned, letter: "A", sameLetter: true, counts: "Hoy cuenta como descanso." }))
      .toBe("Hoy cuenta como descanso. Mañana sigue el día de pierna.");
  });
  it("sin plan o sin días no inventa nada", () => {
    expect(nextSessionLine({ now: lunes, trainingDays: [], planned, letter: "A", sameLetter: true, counts: "Hoy cuenta como descanso." })).toBe("Hoy cuenta como descanso.");
    expect(nextSessionLine({ now: lunes, trainingDays: [3], planned: undefined, letter: "A", sameLetter: true, counts: "X." })).toBe("X.");
  });
});
