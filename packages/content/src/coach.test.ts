import { describe, expect, it } from "vitest";
import { COACH_PROMPT_VERSION, buildSystemPrompt, type CoachPromptContext } from "./coach";

const base: CoachPromptContext = {
  persona: { name: "Ana", gender: "female", level: "beginner", priorAttempts: "varias", priorReasons: ["no_time"] },
  behavior: { latest: null, experiment: null, antecedent: null },
  today: { letter: "A", exercises: ["Sentadilla goblet"], stage: "A0", weekOfBase: 3, lastSession: null, painHold: false, next: { kind: "train", line: "Hoy toca el día de piernas, unos 30 min." }, platesSavedThisWeek: 0 },
  plan: { daysPerWeek: 3, minutes: 30, place: "gym", whoCooks: "yo", hasAcceptedPlan: true },
  recentSessions: { windowDays: 14, completed: 4, partial: 0, notDone: 1, external: 0 },
  memory: [], availableDays: [2, 3, 4], availableMinutes: [20, 30, 45, 60], knownSourceIds: [], knowledge: [], beliefDetected: false, heardBeliefs: [], plate: null,
  relationshipStage: "weeks2_4", foodMode: "plato", engineReference: null, decisionsMade: [], returns: 0, protectionActive: false,
};

describe("instrucciones del coach (coach-prompt-10)", () => {
  const p = buildSystemPrompt(base);
  it("versión 6 y sin la regla vieja que contradecía al motor", () => {
    expect(COACH_PROMPT_VERSION).toBe("coach-prompt-10");
    expect(p).not.toContain("Este Alfa no calcula necesidades personales");
    expect(p).not.toMatch(/Fuera de alcance en el Alfa/);
  });
  it("contiene la voz, I-R-O, el alcance, los 14 escenarios y las 9 intervenciones", () => {
    expect(p).toMatch(/MÉTODO I-R-O/); expect(p).toMatch(/Seis movimientos/); expect(p).toMatch(/Frases que NUNCA/);
    for (const sc of ["C", "L", "D", "E", "A", "R", "N", "P", "Q", "S", "V", "X", "W", "K"]) expect(p, sc).toMatch(new RegExp(`\\n${sc} [a-zé]`));
    for (const iv of ["EDU", "PRA", "HIP", "REG", "PAS", "ENS", "ESC", "FUN", "DES"]) expect(p, iv).toContain(iv);
    expect(p).not.toMatch(/\bGUI\b/);
  });
  it("trae los diálogos del manual tal cual (máximo 8 escenarios de ejemplo)", () => {
    expect(p).toContain("La parrillada pasó. Lo de ‘ya dañé la semana’ es la lectura que le diste.");
    expect(p).toContain("Volviste, y eso cuenta más que el mes. ¿Qué pasó? Cuéntamelo sin tapujos, sin arreglarlo, exactamente tal cual fue.");
    expect(p).toContain("El doble en un mes, con las sesiones que hiciste aunque no tuvieras ganas.");
  });
  it("sin referencia del motor: explica que puede elegir el conteo y no da cifra", () => {
    expect(p).toMatch(/no hay una referencia del motor/); expect(p).toMatch(/elegir el modo de conteo/);
  });
  it("con referencia del motor: la pone exacta y prohíbe cambiarla o negociarla", () => {
    const q = buildSystemPrompt({ ...base, foodMode: "calorias", engineReference: { kcal: 1700, protein_g: 110 } });
    expect(q).toContain("1700 kcal"); expect(q).toMatch(/EXACTAMENTE esa cifra/); expect(q).toMatch(/no la cambias|Nunca la calculas, cambias ni negocias/);
  });
  it("la etapa de la relación cambia el texto", () => {
    expect(buildSystemPrompt({ ...base, relationshipStage: "week1" })).toMatch(/SEMANA 1 ·/);
    expect(buildSystemPrompt({ ...base, relationshipStage: "weeks2_4" })).toMatch(/SEMANAS 2 A 4 ·/);
    expect(buildSystemPrompt({ ...base, relationshipStage: "week5_plus" })).toMatch(/SEMANA 5 EN ADELANTE ·/);
  });
  it("con protección vigente: sin I-R-O, sin evidencia ni celebración y sin conteo", () => {
    const q = buildSystemPrompt({ ...base, protectionActive: true });
    expect(q).toMatch(/CÓMO SUENAS EN PROTECCIÓN/); expect(q).not.toMatch(/# MÉTODO I-R-O/); expect(q).toMatch(/PROTECCIÓN VIGENTE/);
  });
  it("incluye el contexto nuevo en el JSON del turno", () => {
    const q = buildSystemPrompt({ ...base, decisionsMade: ["¿Cómo quieres manejar la comida?"], returns: 2 });
    expect(q).toContain('"etapa":"weeks2_4"'); expect(q).toContain('"regresos":2'); expect(q).toContain("¿Cómo quieres manejar la comida?");
  });
});
