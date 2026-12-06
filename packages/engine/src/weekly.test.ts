import { describe, expect, it } from "vitest";
import { addDays, localDay, navyBodyFat, navyMissing, offerEligibility, reviewWindow, summarizeWeek, weekStartOf, weekdayIndex, type NavyInput, type PlanSegment } from "./weekly";

describe("día local America/Guayaquil", () => {
  it("UTC−5: 04:59Z sigue en el día anterior; 05:00Z ya es el nuevo día", () => {
    expect(localDay(new Date("2026-12-07T04:59:59Z"))).toBe("2026-12-06");
    expect(localDay(new Date("2026-12-07T05:00:00Z"))).toBe("2026-12-07");
  });
  it("semana lunes→domingo", () => {
    expect(weekdayIndex("2026-12-07")).toBe(0); // lunes
    expect(weekdayIndex("2026-12-13")).toBe(6); // domingo
    expect(weekStartOf("2026-12-13")).toBe("2026-12-07");
    expect(addDays("2026-12-31", 1)).toBe("2027-01-01");
  });
});

describe("ventana de la revisión", () => {
  const base = { signupDay: "2026-11-30", completedWeekStarts: [] as string[] }; // alta un lunes
  it("lunes a sábado: aún no hay domingo desde el alta → not_yet", () => {
    expect(reviewWindow({ ...base, today: "2026-12-03" }).state).toBe("not_yet");
  });
  it("domingo: abierta; semana completa, no corta", () => {
    const w = reviewWindow({ ...base, today: "2026-12-06" });
    expect(w).toMatchObject({ state: "open", weekStart: "2026-11-30", periodStart: "2026-11-30", periodEnd: "2026-12-06", short: false, observedDays: 7 });
  });
  it("sigue pendiente después del domingo hasta cerrarse; al cerrar queda done", () => {
    expect(reviewWindow({ ...base, today: "2026-12-08" }).state).toBe("pending_overdue");
    expect(reviewWindow({ ...base, today: "2026-12-08", completedWeekStarts: ["2026-11-30"] }).state).toBe("done");
  });
  it("llegar un jueves: la primera revisión es de periodo inicial corto y solo cuenta días observados", () => {
    const w = reviewWindow({ today: "2026-12-06", signupDay: "2026-12-03", completedWeekStarts: [] });
    expect(w).toMatchObject({ state: "open", periodStart: "2026-12-03", short: true, observedDays: 4 });
  });
  it("llegar el propio domingo: ese domingo y el lunes siguiente no piden revisar una semana que no ocurrió; la primera revisión es el domingo siguiente", () => {
    expect(reviewWindow({ today: "2026-12-06", signupDay: "2026-12-06", completedWeekStarts: [] }).state).toBe("not_yet");
    expect(reviewWindow({ today: "2026-12-07", signupDay: "2026-12-06", completedWeekStarts: [] }).state).toBe("not_yet");
    expect(reviewWindow({ today: "2026-12-13", signupDay: "2026-12-06", completedWeekStarts: [] })).toMatchObject({ state: "open", weekStart: "2026-12-07", short: false, observedDays: 7 });
  });
  it("llegar el lunes siguiente no revisa la semana anterior", () => {
    expect(reviewWindow({ today: "2026-12-07", signupDay: "2026-12-07", completedWeekStarts: [] }).state).toBe("not_yet");
  });
  it("anyDay (demostración) trata hoy como domingo", () => {
    expect(reviewWindow({ ...base, today: "2026-12-02", anyDay: true }).state).toBe("open");
  });
});

describe("resumen: lo desconocido no es cero", () => {
  const plan = (dpw: 2 | 3 | null, from = "2026-01-01", to: string | null = null): PlanSegment => ({ from, to, daysPerWeek: dpw, minutes: 30 });
  const week = { periodStart: "2026-11-30", periodEnd: "2026-12-06" };
  it("semana completa con plan estable: previstas, hechas y SIN DATO (previstas − registradas)", () => {
    const s = summarizeWeek({ ...week, plans: [plan(3)], sessions: [{ day: "2026-12-01", status: "completed" }, { day: "2026-12-03", status: "partial" }], plates: [] });
    expect(s.sessions).toMatchObject({ planned: 3, plannedNote: "full_week", completed: 1, partial: 1, notDone: 0, external: 0, unknown: 1 });
    expect(s.short).toBe(false);
  });
  it("las sesiones fuera de la app cuentan como registradas, no como sin dato", () => {
    const s = summarizeWeek({ ...week, plans: [plan(2)], sessions: [{ day: "2026-12-02", status: "external" }, { day: "2026-12-04", status: "not_done" }], plates: [] });
    expect(s.sessions).toMatchObject({ planned: 2, external: 1, notDone: 1, unknown: 0 });
  });
  it("periodo corto: no se prorratea ni se inventan previstas", () => {
    const s = summarizeWeek({ periodStart: "2026-12-03", periodEnd: "2026-12-06", plans: [plan(3)], sessions: [], plates: [] });
    expect(s).toMatchObject({ short: true, observedDays: 4 });
    expect(s.sessions).toMatchObject({ planned: null, plannedNote: "short_period", unknown: null });
    expect(s.days).toHaveLength(4);
  });
  it("plan cambiado a mitad de semana: no se declara un número único de previstas y se conservan ambos segmentos", () => {
    const s = summarizeWeek({ ...week, plans: [plan(3, "2026-01-01", "2026-12-02"), plan(2, "2026-12-03")], sessions: [], plates: [] });
    expect(s.sessions).toMatchObject({ planned: null, plannedNote: "plan_changed" });
    expect(s.plans.map((p) => [p.from, p.to, p.daysPerWeek])).toEqual([["2026-11-30", "2026-12-02", 3], ["2026-12-03", "2026-12-06", 2]]);
  });
  it("sin plan: previstas null, nunca 0", () => {
    expect(summarizeWeek({ ...week, plans: [], sessions: [], plates: [] }).sessions).toMatchObject({ planned: null, plannedNote: "no_plan", unknown: null });
  });
  it("guardar ≠ comer: platos guardados y comidos por separado; días con registro parcial", () => {
    const s = summarizeWeek({ ...week, plans: [plan(3)], sessions: [], plates: [{ day: "2026-12-05", eaten: false }, { day: "2026-12-05", eaten: true }, { day: "2026-12-06", eaten: false }] });
    expect(s.plates).toEqual({ saved: 3, eaten: 1, savedNotConfirmed: 2, daysWithRecord: 2, observedDays: 7, partial: true });
    expect(s.days.filter((d) => !d.plateRecorded)).toHaveLength(5); // desconocidos, no cero
  });
  it("registros fuera del periodo no cuentan", () => {
    const s = summarizeWeek({ ...week, plans: [plan(3)], sessions: [{ day: "2026-11-29", status: "completed" }], plates: [{ day: "2026-12-07", eaten: true }] });
    expect(s.sessions.completed).toBe(0); expect(s.plates.saved).toBe(0);
  });
  it("no existe ningún campo de energía ni promedio", () => {
    const s = summarizeWeek({ ...week, plans: [plan(3)], sessions: [], plates: [{ day: "2026-12-05", eaten: true }] });
    expect(JSON.stringify(s)).not.toMatch(/kcal|average|promedio|deficit/i);
  });
});

describe("elegibilidad de la oferta (Doc 01 §12)", () => {
  const t = (s: string) => new Date(s);
  it("A necesita AMBOS eventos; solo uno no basta", () => {
    expect(offerEligibility({ plateSavedAt: t("2026-12-01T10:00Z"), microViewedAt: null, reviewCompletedAt: null, suppressPaywall: false }).eligible).toBe(false);
    expect(offerEligibility({ plateSavedAt: null, microViewedAt: t("2026-12-01T10:00Z"), reviewCompletedAt: null, suppressPaywall: false }).eligible).toBe(false);
    expect(offerEligibility({ plateSavedAt: t("2026-12-01T10:00Z"), microViewedAt: t("2026-12-01T10:01Z"), reviewCompletedAt: null, suppressPaywall: false })).toMatchObject({ eligible: true, origin: "A" });
  });
  it("B (primera revisión) basta; gana el primero que ocurra", () => {
    expect(offerEligibility({ plateSavedAt: null, microViewedAt: null, reviewCompletedAt: t("2026-12-06T10:00Z"), suppressPaywall: false })).toMatchObject({ eligible: true, origin: "B" });
    expect(offerEligibility({ plateSavedAt: t("2026-12-01T10:00Z"), microViewedAt: t("2026-12-01T10:01Z"), reviewCompletedAt: t("2026-12-06T10:00Z"), suppressPaywall: false }).origin).toBe("A");
    expect(offerEligibility({ plateSavedAt: t("2026-12-08T10:00Z"), microViewedAt: t("2026-12-08T10:01Z"), reviewCompletedAt: t("2026-12-06T10:00Z"), suppressPaywall: false }).origin).toBe("B");
  });
  it("D10 suprime siempre", () => {
    expect(offerEligibility({ plateSavedAt: t("2026-12-01T10:00Z"), microViewedAt: t("2026-12-01T10:01Z"), reviewCompletedAt: t("2026-12-06T10:00Z"), suppressPaywall: true })).toEqual({ eligible: false, origin: null, at: null });
  });
});

describe("estimación Navy", () => {
  const male: NavyInput = { sex: "male", heightCm: 175, waistCm: 90, neckCm: 38, hipCm: null, pregnancyUnknownOrYes: false, protectedMode: false };
  const female: NavyInput = { sex: "female", heightCm: 165, waistCm: 70, neckCm: 33, hipCm: 100, pregnancyUnknownOrYes: false, protectedMode: false };
  it("coincide con el cálculo de referencia (hombre 20,7 → 21; mujer 26,9 → 27)", () => {
    expect(navyBodyFat(male)).toBe(21);
    expect(navyBodyFat(female)).toBe(27);
  });
  it("devuelve null —nunca 0— ante cualquier dato faltante o fórmula no aplicable", () => {
    expect(navyBodyFat({ ...male, heightCm: null })).toBeNull();
    expect(navyBodyFat({ ...male, waistCm: null })).toBeNull();
    expect(navyBodyFat({ ...male, neckCm: null })).toBeNull();
    expect(navyBodyFat({ ...female, hipCm: null })).toBeNull();
    expect(navyBodyFat({ ...male, waistCm: 38 })).toBeNull(); // cintura = cuello
    expect(navyBodyFat({ ...male, sex: "undisclosed" })).toBeNull();
    expect(navyBodyFat({ ...male, sex: null })).toBeNull();
    expect(navyBodyFat({ ...male, heightCm: 80 })).toBeNull(); // fuera de rango
    expect(navyBodyFat({ ...male, pregnancyUnknownOrYes: true })).toBeNull();
    expect(navyBodyFat({ ...male, protectedMode: true })).toBeNull();
  });
  it("el hombre no necesita cadera", () => {
    expect(navyBodyFat({ ...male, hipCm: null })).not.toBeNull();
  });
});

import { countReturns, mondayAfterQuietWeekend } from "./weekly";
describe("«Tus regresos» (sin rachas)", () => {
  it("cuenta sesiones que llegan tras un hueco de 3 días vacíos o más", () => {
    expect(countReturns(["2026-11-30", "2026-12-01", "2026-12-03"])).toBe(0); // ritmo normal
    expect(countReturns(["2026-11-30", "2026-12-04"])).toBe(1); // lunes → viernes: 3 días vacíos
    expect(countReturns(["2026-11-02", "2026-11-10", "2026-11-12", "2026-11-20"])).toBe(2);
    expect(countReturns(["2026-11-30", "2026-11-30"])).toBe(0); expect(countReturns([])).toBe(0);
  });
  it("el lunes tras un fin de semana con poco registro", () => {
    expect(mondayAfterQuietWeekend("2026-12-07", [], [])).toBe(true);
    expect(mondayAfterQuietWeekend("2026-12-07", [], ["2026-12-05"])).toBe(true); // un plato
    expect(mondayAfterQuietWeekend("2026-12-07", ["2026-12-06"], [])).toBe(false); // entrenó el domingo
    expect(mondayAfterQuietWeekend("2026-12-07", [], ["2026-12-05", "2026-12-06"])).toBe(false);
    expect(mondayAfterQuietWeekend("2026-12-08", [], [])).toBe(false); // no es lunes
  });
});

import { returnToday } from "./weekly";
import { selectCoachMoment } from "./knowledge";
describe("v4: regreso de hoy y selección de un solo momento", () => {
  it("regreso: tras 3 días vacíos, con o sin sesión hoy; sin rachas ni ausencia", () => {
    expect(returnToday("2026-12-04", ["2026-11-30"])).toEqual({ returned: true, n: 1 }); // abre la app sin sesión
    expect(returnToday("2026-12-04", ["2026-11-30", "2026-12-04"])).toEqual({ returned: true, n: 1 }); // hizo sesión hoy: mismo número
    expect(returnToday("2026-12-02", ["2026-11-30"]).returned).toBe(false); // 1 día vacío
    expect(returnToday("2026-12-04", []).returned).toBe(false); // persona nueva
    expect(returnToday("2026-12-10", ["2026-11-30", "2026-12-04"]).n).toBe(2);
  });
  const base = { returned: false, mondayQuiet: false, lifeEventToday: false, learning: { cardId: "dec_comida", reason: "curriculum" as const }, d10: false };
  it("prioridad: regreso, lunes, complicación y luego «Un minuto»; nunca más de uno", () => {
    expect(selectCoachMoment({ ...base, returned: true, mondayQuiet: true, lifeEventToday: true })!.id).toBe("regreso");
    expect(selectCoachMoment({ ...base, mondayQuiet: true, lifeEventToday: true })!.id).toBe("lunes");
    expect(selectCoachMoment({ ...base, lifeEventToday: true })!.id).toBe("complicacion");
    expect(selectCoachMoment(base)).toEqual({ id: "minuto", cardId: "dec_comida", reason: "curriculum" });
    expect(selectCoachMoment({ ...base, learning: null })).toBeNull();
  });
  it("bajo D10 se suprime «Un minuto»; regreso, lunes y complicación se mantienen", () => {
    expect(selectCoachMoment({ ...base, d10: true })).toBeNull();
    expect(selectCoachMoment({ ...base, d10: true, returned: true })!.id).toBe("regreso");
    expect(selectCoachMoment({ ...base, d10: true, mondayQuiet: true })!.id).toBe("lunes");
    expect(selectCoachMoment({ ...base, d10: true, lifeEventToday: true })!.id).toBe("complicacion");
  });
});

describe("v7 · qué dato falta para la estimación de grasa", () => {
  const full = { sex: "male" as const, heightCm: 170, waistCm: 91, neckCm: 40, hipCm: null };
  it("con todo lo necesario no falta nada (el hombre no necesita cadera)", () => { expect(navyMissing(full)).toEqual([]); });
  it("dice qué falta, en el orden en que se piden", () => {
    expect(navyMissing({ ...full, sex: null, heightCm: null, neckCm: null })).toEqual(["sex", "height", "neck"]);
    expect(navyMissing({ ...full, waistCm: null })).toEqual(["waist"]);
    expect(navyMissing({ ...full, sex: "undisclosed" })).toEqual(["sex"]);
  });
  it("a las mujeres también les pide la cadera", () => {
    expect(navyMissing({ ...full, sex: "female" })).toEqual(["hip"]);
    expect(navyMissing({ ...full, sex: "female", hipCm: 100 })).toEqual([]);
  });
  it("los valores fuera de rango cuentan como faltantes", () => { expect(navyMissing({ ...full, waistCm: 10 })).toEqual(["waist"]); });
  it("coincide con navyBodyFat: si no falta nada y hay permiso, hay un número", () => {
    expect(navyBodyFat({ ...full, pregnancyUnknownOrYes: false, protectedMode: false })).not.toBeNull();
  });
});
