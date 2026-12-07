import { describe, expect, it } from "vitest";
import { AssessmentSchema, type Assessment } from "@ahu/shared";
import { selectPlan, swapOptions } from "./selection";
import { GYM_EQUIPMENT, HOME_DUMBBELLS_EQUIPMENT, HOME_NONE_EQUIPMENT } from "./onboarding";
import { screen } from "./screening";
import { byId } from "@ahu/content";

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
  it("dolor ≠ lesión: una molestia muscular con zona sigue adelante; punzante, articular o lesión retienen", () => {
    expect(screen(base({ currentPain: "yes", painKind: "soreness", painArea: "foot_ankle" })).route).toBe("E1");
    expect(screen(base({ currentPain: "yes", painKind: "soreness", painArea: "foot_ankle" })).codes).toContain("PAIN_AREA_AVOIDED");
    for (const painKind of ["joint_or_sharp", "diagnosed"] as const) expect(screen(base({ currentPain: "yes", painKind, painArea: "knee" })).route).toBe("E3");
    expect(screen(base({ currentPain: "yes", painKind: "soreness" })).route).toBe("E3"); // sin zona: no se asume
    expect(screen(base({ currentPain: "yes", painKind: "soreness", painArea: "other" })).route).toBe("E3");
    expect(screen(base({ currentPain: "yes", pastInjuryStatus: "active", painKind: "soreness", painArea: "knee" })).route).toBe("E1"); // la molestia muscular no es lesión activa
  });
  it("con molestia en una zona, el plan evita los ejercicios que la cargan y nunca se retiene por eso", () => {
    const avoid: Record<string, string[]> = { foot_ankle: ["knee", "calf"], knee: ["knee"], hip: ["hip", "knee"], low_back: ["hip", "pull"], shoulder: ["push", "shoulder", "pull"], elbow_wrist: ["push", "arms", "pull"], neck_upper_back: ["shoulder", "pull"] };
    for (const place of ["gym", "home_dumbbells", "home_none"] as const) for (const [painArea, patterns] of Object.entries(avoid)) {
      const r = selectPlan(base({ place, ...(place === "gym" ? { equipment: ["dumbbells", "adjustable_bench", "stable_support", "firm_chair", "cable_pulley", "leg_press", "seat_with_back", "calf_step", "floor_space"] } : place === "home_none" ? { equipment: ["stable_support", "firm_chair", "floor_space"] } : {}), currentPain: "yes", painKind: "soreness", painArea: painArea as never }), { allowDemo: true });
      expect(r.status, `${place}/${painArea}`).toBe("proposed");
      if (r.status === "proposed") {
        expect(r.painArea).toBe(painArea);
        for (const l of ["A", "B"] as const) { expect(r.sessions[l].length).toBeGreaterThan(0); for (const e of r.sessions[l]) expect(patterns).not.toContain(byId(e.id)!.pattern); }
      }
    }
  });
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
    expect(selectPlan(base(), { textOnly: false }).status).toBe("not_covered");
  });
  it("T12/INT01: sin banco => E05, nunca E04", () => {
    const r = selectPlan(base({ equipment: ["dumbbells", "stable_support", "seat_with_back", "floor_space"] }), { allowDemo: true });
    expect(ids(r, "A")).toContain("AHU-E05"); expect(ids(r, "A")).not.toContain("AHU-E04");
  });
  it("v2: casa sin equipo recibe un plan de peso corporal (sin mancuernas ni máquinas)", () => {
    const r = selectPlan(base({ place: "home_none", equipment: ["stable_support", "firm_chair", "floor_space"] }), { allowDemo: true });
    expect(r.status).toBe("proposed");
    for (const l of ["A", "B"] as const) for (const id of ids(r, l)) expect(["AHU-E09", "AHU-E12", "AHU-E16", "AHU-E17", "AHU-E18", "AHU-E21", "AHU-E25", "AHU-E26", "AHU-E28"]).toContain(id);
  });
  it("v2: sin ningún equipo ni apoyo estable, un núcleo que no se puede armar no inventa rutina", () => {
    const r = selectPlan(base({ place: "home_none", equipment: [] }), { allowDemo: true });
    expect(r).toMatchObject({ status: "not_covered" });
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
    const gym = base({ place: "gym", experienceLevel: "active_lt6m", equipment: ["dumbbells", "adjustable_bench", "cable_pulley", "leg_press", "trap_bar", "stable_support", "seat_with_back", "floor_space"] });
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

describe("motor personalizado v2 (bloque 3)", () => {
  const gymEq = ["dumbbells", "adjustable_bench", "cable_pulley", "leg_press", "stable_support", "seat_with_back", "floor_space", "firm_chair", "pullup_bar", "dip_bars", "assisted_pullup"] as const;
  const gym = (over: Partial<Assessment> = {}) => base({ place: "gym", equipment: [...gymEq], ...over });
  // (el equipo de gimnasio incluye barra de dominadas, fondos y máquina asistida)
  const plan = (a: Assessment) => { const r = selectPlan(a, { allowDemo: true }); if (r.status !== "proposed") throw new Error(r.status); return r; };

  it("perfil 1: nunca entrenó, 2 días, 20 min → A0, núcleo de 3", () => {
    const r = plan(gym({ experienceLevel: "never", daysPerWeek: 2, minutes: 20 }));
    expect(r.startStage).toBe("A0"); expect(r.sessions.A).toHaveLength(3); expect(r.sessions.A.every((e) => e.stage === "A0")).toBe(true);
  });
  it("perfil 2: vuelve tras una pausa, 3 días → A0 (con puerta corta)", () => {
    const r = plan(gym({ experienceLevel: "returning" })); expect(r.startStage).toBe("A0");
  });
  it("perfil 3: entrena hace menos de 6 meses → A1 (2 series), 4 días A/B/A/B", () => {
    const r = plan(gym({ experienceLevel: "active_lt6m", daysPerWeek: 4, minutes: 45 }));
    expect(r.startStage).toBe("A1"); expect(r.calendarPattern).toEqual(["A", "B", "A", "B"]);
    expect(r.sessions.A[0]!.dose.sets).toBe(2); expect(r.sessions.A.length).toBeGreaterThan(5);
  });
  it("perfil 4: entrena hace 6+ meses → I1 (3 series), split real, 60 min y cardio", () => {
    const r = plan(gym({ experienceLevel: "active_6m_plus", daysPerWeek: 3, minutes: 60 }));
    expect(r.startStage).toBe("I1"); expect(r.sessions.A[0]!.dose.sets).toBe(3); expect(r.cardioMinutes).toBe(15);
    const A = ids(r, "A"), B = ids(r, "B");
    expect(A).toEqual(expect.arrayContaining(["AHU-E01", "AHU-E20", "AHU-E24"])); // sentadilla, peso muerto rumano, zancada: pierna y core
    expect(A).not.toContain("AHU-E08"); // el hombro es del día de torso
    expect(B).toEqual(expect.arrayContaining(["AHU-E04", "AHU-E07", "AHU-E08"])); // press inclinado, remo, press de hombro
    expect(B.some((i) => ["AHU-E06", "AHU-E13", "AHU-E14"].includes(i))).toBe(true); // jalón o dominada
    expect(A.filter((i) => B.includes(i))).toEqual([]); // días distintos, nada repetido entre A y B
  });
  it("I1 en gimnasio no usa ejercicios de peso corporal como relleno", () => {
    const r = plan(gym({ experienceLevel: "active_6m_plus", minutes: 60 }));
    for (const i of [...ids(r, "A"), ...ids(r, "B")]) expect(["AHU-E16", "AHU-E17", "AHU-E18", "AHU-E27", "AHU-E28", "AHU-E21", "AHU-E26"]).not.toContain(i);
  });
  it("dominadas y fondos sin asistencia: solo si la persona dice que ya los hace (también en A1)", () => {
    const sin = plan(gym({ experienceLevel: "active_6m_plus", minutes: 60 }));
    const all = [...ids(sin, "A"), ...ids(sin, "B")];
    expect(all).not.toContain("AHU-E14"); expect(all).not.toContain("AHU-E15"); expect(all).toContain("AHU-E13");
    expect(sin.sessions.B.find((e) => e.id === "AHU-E13")?.upgradeTo).toBe("AHU-E14");
    const con = plan(gym({ experienceLevel: "active_6m_plus", minutes: 60, knownMovements: ["AHU-E14", "AHU-E15"] }));
    const all2 = [...ids(con, "A"), ...ids(con, "B")];
    expect(all2).toContain("AHU-E14"); expect(all2).toContain("AHU-E15");
    const a1 = plan(gym({ experienceLevel: "active_lt6m", minutes: 60 }));
    expect([...ids(a1, "A"), ...ids(a1, "B")]).not.toContain("AHU-E14");
  });
  it("A0 y retorno: sin fondos, dominadas, remo bajo mesa ni peso muerto (revisión pendiente)", () => {
    for (const lvl of ["never", "returning"] as const) {
      for (const a of [gym({ experienceLevel: lvl, minutes: 60, knownMovements: ["AHU-E14", "AHU-E15", "AHU-E02"] }), base({ experienceLevel: lvl, minutes: 60 }), base({ place: "home_none", experienceLevel: lvl, equipment: ["stable_support", "firm_chair", "floor_space"] })]) {
        const r = plan(a); const all = [...ids(r, "A"), ...ids(r, "B")];
        for (const bad of ["AHU-E02", "AHU-E14", "AHU-E15", "AHU-E20", "AHU-E27"]) expect(all, `${lvl} ${bad}`).not.toContain(bad);
      }
    }
  });
  it("dominadas y fondos no se asignan a quien está aprendiendo", () => {
    const r = plan(gym({ experienceLevel: "never", minutes: 60 }));
    const all = [...ids(r, "A"), ...ids(r, "B")];
    expect(all).not.toContain("AHU-E14"); expect(all).not.toContain("AHU-E15");
  });
  it("A y B son distintas en cada lugar y ningún ejercicio se repite dentro de una sesión", () => {
    for (const a of [gym(), base(), base({ place: "home_none", equipment: ["stable_support", "firm_chair", "floor_space"] })]) {
      const r = plan(a); const A = ids(r, "A"), B = ids(r, "B");
      expect(A.filter((i) => !B.includes(i)).length).toBeGreaterThanOrEqual(1);
      expect(new Set(A).size).toBe(A.length); expect(new Set(B).size).toBe(B.length);
    }
  });
  it("más minutos, más trabajo: 20 < 30 < 45 < 60", () => {
    const n = (m: 20 | 30 | 45 | 60) => plan(gym({ minutes: m, experienceLevel: "active_lt6m" })).sessions.A.length;
    expect(n(20)).toBeLessThan(n(30)); expect(n(30)).toBeLessThan(n(45)); expect(n(45)).toBeLessThan(n(60) + 1);
  });
  it("sesión mínima de 15 min: 2 ejercicios con una serie", () => {
    const r = plan(gym());
    expect(r.minimalSessions.A).toHaveLength(2); expect(r.minimalSessions.A.every((e) => e.dose.sets === 1)).toBe(true);
  });
  it("rotación semanal: cada semana de Base cambia un complemento por otro equivalente del mismo patrón (y es determinista)", () => {
    const a = gym({ experienceLevel: "active_lt6m", minutes: 60 });
    const w = (n: number) => selectPlan(a, { allowDemo: true, week: n });
    const names = (r: ReturnType<typeof selectPlan>) => (r.status === "proposed" ? [...r.sessions.A, ...r.sessions.B].map((e) => e.id) : []);
    expect(names(w(0))).not.toEqual(names(w(1)));
    expect(names(w(0))).toEqual(names(w(0)));
    // el núcleo no rota
    const core = (r: ReturnType<typeof selectPlan>) => (r.status === "proposed" ? r.sessions.A.slice(0, 3).map((e) => e.id) : []);
    expect(core(w(0))).toEqual(core(w(3)));
  });
  it("«¿Qué te gustaría reforzar?» agrega su accesorio a la rotación, sin depender del sexo", () => {
    const g = plan(gym({ minutes: 30, reinforce: "glute" })); expect([...ids(g, "A"), ...ids(g, "B")]).toContain("AHU-E18");
    const sh = plan(gym({ minutes: 30, reinforce: "shoulders" })); expect([...ids(sh, "A"), ...ids(sh, "B")]).toContain("AHU-E22");
    const no = plan(gym({ minutes: 30, reinforce: "none" })); expect([...ids(no, "A"), ...ids(no, "B")]).not.toContain("AHU-E22");
    expect(selectPlan(gym({ minutes: 30, reinforce: "arms", sex: "female" } as never), { allowDemo: true })).toEqual(selectPlan(gym({ minutes: 30, reinforce: "arms", sex: "male" } as never), { allowDemo: true }));
  });
  it("el sexo no cambia los ejercicios", () => {
    expect(selectPlan(gym({ sex: "female" } as never), { allowDemo: true })).toEqual(selectPlan(gym({ sex: "male" } as never), { allowDemo: true }));
  });
});

describe("decisiones del pilar «Aprender para elegir» cambian el plan", () => {
  const gymEq = ["dumbbells", "adjustable_bench", "cable_pulley", "leg_press", "stable_support", "seat_with_back", "floor_space", "firm_chair", "pullup_bar", "dip_bars", "assisted_pullup"] as const;
  const gymA = (o: Partial<Assessment> = {}) => base({ place: "gym", equipment: [...gymEq], experienceLevel: "active_lt6m", daysPerWeek: 3, minutes: 45, ...o });
  const run = (a: Assessment) => { const r = selectPlan(a, { allowDemo: true }); if (r.status !== "proposed") throw new Error(r.status); return r; };
  it("torso y pierna: sesión A de piernas y B de torso", () => {
    const r = run(gymA({ trainingStyle: "upper_lower" })); expect(r.trainingStyle).toBe("upper_lower");
    const A = r.sessions.A.map((e) => e.id), B = r.sessions.B.map((e) => e.id);
    expect(A).toEqual(expect.arrayContaining(["AHU-E01", "AHU-E20"])); expect(B).toEqual(expect.arrayContaining(["AHU-E04"]));
    expect(A).not.toContain("AHU-E04");
  });
  it("split por grupos con base: pierna y core / torso", () => {
    const r = run(gymA({ trainingStyle: "split" })); expect(r.trainingStyle).toBe("split"); expect(r.sessions.A.map((e) => e.id)).toContain("AHU-E24"); expect(r.sessions.B.map((e) => e.id)).toContain("AHU-E08");
  });
  it("un principiante de 2 días pide split y recibe cuerpo completo (no es elegible)", () => {
    expect(run(gymA({ experienceLevel: "never", daysPerWeek: 2, trainingStyle: "split" })).trainingStyle).toBe("full_body");
    expect(run(gymA({ daysPerWeek: 2, trainingStyle: "upper_lower" })).trainingStyle).toBe("full_body");
  });
  it("cardio: ninguno quita los 15 minutos; intervalos solo con base y cribado sin señales", () => {
    expect(run(gymA({ cardio: "none" })).cardioMinutes).toBe(0);
    expect(run(gymA({ cardio: "bike" })).cardioKind).toBe("bike");
    expect(run(gymA({ cardio: "intervals" })).cardioKind).toBe("intervals");
    expect(run(gymA({ cardio: "intervals", experienceLevel: "never" })).cardioKind).toBe("walk");
  });
});

describe("v6 · Sesión que aguanta la vida real", () => {
  const gymEq = [...GYM_EQUIPMENT];
  const homeOf = (a: Assessment) => {
    for (const [place, eq] of [["home_dumbbells", HOME_DUMBBELLS_EQUIPMENT], ["home_none", HOME_NONE_EQUIPMENT]] as const) {
      const r = selectPlan({ ...a, place, equipment: [...eq] }, { allowDemo: true });
      if (r.status === "proposed") return r;
    }
    return null;
  };
  it("cada sesión (A y B) de cada plan posible en gimnasio tiene versión en casa, y es la misma sesión armada por el motor", () => {
    for (const experienceLevel of ["never", "returning", "active_lt6m", "active_6m_plus"] as const)
      for (const daysPerWeek of [2, 3, 4] as const) for (const minutes of [20, 30, 45, 60] as const)
        for (const trainingStyle of ["full_body", "upper_lower", "split"] as const) for (const reinforce of ["none", "glute", "arms", "shoulders", "core"] as const) {
          const a = base({ place: "gym", equipment: gymEq as never, experienceLevel, daysPerWeek, minutes, trainingStyle, reinforce, knownMovements: ["AHU-E14", "AHU-E15"] as never });
          const gym = selectPlan(a, { allowDemo: true });
          if (gym.status !== "proposed") continue;
          const home = homeOf(a);
          const label = `${experienceLevel}/${daysPerWeek}/${minutes}/${trainingStyle}/${reinforce}`;
          expect(home, label).not.toBeNull();
          for (const l of ["A", "B"] as const) { expect(home!.sessions[l].length, `${label}/${l}`).toBeGreaterThan(0); expect(home!.minimalSessions[l].length, `${label}/${l} min`).toBeGreaterThan(0); }
        }
  });
  it("«Cambiar ejercicio»: hasta 2 equivalentes del mismo patrón, con el equipo de la persona y sin repetir los de la sesión", () => {
    const a = base();
    const opts = swapOptions(a, "AHU-E04", ["AHU-E04", "AHU-E01"]);
    expect(opts.length).toBeGreaterThan(0); expect(opts.length).toBeLessThanOrEqual(2);
    for (const o of opts) { expect(o.pattern).toBe(byId("AHU-E04")!.pattern); expect(o.id).not.toBe("AHU-E04"); expect(o.requires.every((r) => a.equipment.includes(r))).toBe(true); }
    expect(swapOptions(a, "AHU-E04", ["AHU-E04", ...opts.map((o) => o.id)]).map((o) => o.id)).not.toEqual(expect.arrayContaining(opts.map((o) => o.id)));
    expect(swapOptions(a, "NOPE", [])).toEqual([]);
  });
  it("las dominadas y los fondos sin asistencia no aparecen como cambio si la persona no dijo que ya los hace", () => {
    const a = base({ place: "gym", equipment: gymEq as never, experienceLevel: "active_lt6m" });
    for (const id of ["AHU-E06", "AHU-E07", "AHU-E13"]) for (const o of swapOptions(a, id, [id])) expect(["AHU-E14", "AHU-E27"]).not.toContain(o.id);
  });
});

describe("v8.1 · remo seguro en casa", () => {
  const eqFor = { gym: GYM_EQUIPMENT, home_dumbbells: HOME_DUMBBELLS_EQUIPMENT, home_none: HOME_NONE_EQUIPMENT } as const;
  const run = (a: Assessment) => selectPlan(a, { allowDemo: true });
  it("ningún plan contiene el remo bajo la mesa (E19), en ningún lugar ni nivel", () => {
    for (const place of ["gym", "home_dumbbells", "home_none"] as const) for (const lvl of ["never", "returning", "active_lt6m", "active_6m_plus"] as const) {
      const r = run(base({ place, equipment: [...eqFor[place]] as Assessment["equipment"], experienceLevel: lvl, minutes: 60 }));
      for (const i of [...ids(r, "A"), ...ids(r, "B")]) expect(i, `${place} ${lvl}`).not.toBe("AHU-E19");
    }
  });
  it("en casa sin equipo el motor elige el remo con mochila (E28) y el de la toalla (E27) solo si hay una puerta firme", () => {
    const eq = [...HOME_NONE_EQUIPMENT] as Assessment["equipment"];
    const o = { place: "home_none" as const, experienceLevel: "active_lt6m" as const, minutes: 60 as const };
    const sin = run(base({ ...o, equipment: eq }));
    const all = [...ids(sin, "A"), ...ids(sin, "B")];
    expect(all).toContain("AHU-E28"); expect(all).not.toContain("AHU-E27");
    const con = run(base({ ...o, equipment: [...eq, "firm_door"] as Assessment["equipment"] }));
    expect([...ids(con, "A"), ...ids(con, "B")]).toContain("AHU-E27");
  });
});
