import { describe, expect, it } from "vitest";
import { AssessmentSchema, type Assessment } from "@ahu/shared";
import { selectPlan } from "./selection";
import { screen } from "./screening";

const base = (over: Partial<Assessment> = {}): Assessment =>
  AssessmentSchema.parse({
    ageYears: 34, pregnancyOrPostpartum: "no", concerningSymptoms: "no",
    knownConditionOrProfessionalRestriction: "no", currentPain: "no", pastInjuryStatus: "none",
    experience: "none", place: "home_dumbbells", equipment: ["dumbbells", "adjustable_bench", "stable_support", "seat_with_back", "floor_space"],
    daysPerWeek: 3, minutes: 30, ...over,
  });
const ids = (r: ReturnType<typeof selectPlan>, l: "A" | "B") =>
  r.status === "proposed" ? r.sessions[l].map((e) => e.id) : [];

describe("cribado (Doc 03 §4, INT14)", () => {
  it("E1 con datos completos", () => expect(screen(base()).route).toBe("E1"));
  it("'no sé' no equivale a 'no' => E2 aclaración", () => {
    const r = screen(base({ concerningSymptoms: "unknown" }));
    expect(r.route).toBe("E2"); expect(r.missing).toContain("concerningSymptoms");
  });
  it("omitir una respuesta imprescindible deja pendiente, sin inventar 'no'", () => {
    expect(screen(base({ currentPain: undefined })).route).toBe("E2");
  });
  it("T09: dolor actual retiene (E3)", () => expect(screen(base({ currentPain: "yes" })).route).toBe("E3"));
  it("T10: lesión antigua resuelta no excluye", () => expect(screen(base({ pastInjuryStatus: "resolved" })).route).toBe("E1"));
  it("E4 urgencia prevalece", () => expect(screen(base({ acuteSymptomsNow: true, ageYears: 10 })).route).toBe("E4"));
  it("menores y posparto: fuera del Alfa (E5)", () => {
    expect(screen(base({ ageYears: 16 })).route).toBe("E5");
    expect(screen(base({ pregnancyOrPostpartum: "yes" })).route).toBe("E5");
  });
});

describe("selección (Doc 04 §6–7)", () => {
  it("retenido no genera plan", () => expect(selectPlan(base({ currentPain: "yes" }), { allowDemo: true }).status).toBe("held"));
  it("sin fichas publicadas ni modo demo no se asigna nada", () => {
    expect(selectPlan(base()).status).toBe("not_covered");
  });
  it("T12/INT01: sin banco => E05, nunca E04", () => {
    const r = selectPlan(base({ equipment: ["dumbbells", "stable_support", "seat_with_back", "floor_space"] }), { allowDemo: true });
    expect(ids(r, "A")).toContain("AHU-E05"); expect(ids(r, "A")).not.toContain("AHU-E04");
  });
  it("T13/INT12: casa sin equipo => no cubierto, sin rutina inventada", () => {
    const r = selectPlan(base({ place: "home_none", equipment: [] }), { allowDemo: true });
    expect(r).toMatchObject({ status: "not_covered", reason: "NO_EQUIPMENT_STRENGTH" });
  });
  it("T01: principiante recibe A0 (1×12–15), no tabla avanzada", () => {
    const r = selectPlan(base(), { allowDemo: true });
    if (r.status !== "proposed") throw new Error("esperaba propuesta");
    for (const e of r.sessions.A) expect(e.stage).toBe("A0");
    expect(r.sessions.A.find((e) => e.id === "AHU-E04")!.dose).toEqual({ sets: 1, repMin: 12, repMax: 15 });
  });
  it("20 min: solo núcleo de 3 ejercicios; 30 min añade complementos", () => {
    const r20 = selectPlan(base({ minutes: 20 }), { allowDemo: true });
    const r30 = selectPlan(base({ minutes: 30 }), { allowDemo: true });
    expect(ids(r20, "A")).toHaveLength(3); expect(ids(r30, "A").length).toBeGreaterThan(3);
  });
  it("T11: trap bar no se asigna por talla ni sin conocimiento declarado", () => {
    const gym = base({ place: "gym", equipment: ["dumbbells", "adjustable_bench", "cable_pulley", "leg_press", "trap_bar", "stable_support", "seat_with_back", "floor_space"] });
    expect(ids(selectPlan(gym, { allowDemo: true }), "B")).not.toContain("AHU-E02");
    expect(ids(selectPlan({ ...gym, knownMovements: ["AHU-E02"] }, { allowDemo: true }), "B")).toContain("AHU-E02");
  });
  it("preferencia excluida sustituye dentro del slot", () => {
    const r = selectPlan(base({ excludedExerciseIds: ["AHU-E01"], equipment: [...base().equipment, "firm_chair"] }), { allowDemo: true });
    expect(ids(r, "A")[0]).toBe("AHU-E12");
  });
  it("calendario: 2 días A/B; 3 días A/B/A", () => {
    expect((selectPlan(base({ daysPerWeek: 2 }), { allowDemo: true }) as any).calendarPattern).toEqual(["A", "B"]);
    expect((selectPlan(base(), { allowDemo: true }) as any).calendarPattern).toEqual(["A", "B", "A"]);
  });
  it("es determinista", () => {
    expect(selectPlan(base(), { allowDemo: true })).toEqual(selectPlan(base(), { allowDemo: true }));
  });
});
