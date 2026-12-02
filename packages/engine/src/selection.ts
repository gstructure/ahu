import { EXERCISES, byId } from "@ahu/content";
import { FLAGS, STAGE_ORDER, isAssignable, type Assessment, type Dose, type ExerciseCard, type Stage } from "@ahu/shared";
import { screen, type ScreeningResult } from "./screening";

export const SELECTION_VERSION = "selection-2";

export interface PlannedExercise {
  id: string;
  version: number;
  name: string;
  stage: Stage;
  dose: Dose;
  restSeconds: readonly [number, number];
  /** Código de decisión: por qué este ejercicio (el texto lo genera una plantilla). */
  reason: string;
}

export type SessionLetter = "A" | "B";

export type SelectionResult =
  | { status: "held"; screening: ScreeningResult }
  | { status: "not_covered"; reason: "NO_EQUIPMENT_STRENGTH" | "NO_COMPATIBLE_CORE"; screening: ScreeningResult }
  | {
      status: "proposed";
      screening: ScreeningResult;
      sessions: Record<SessionLetter, PlannedExercise[]>;
      /** Versión de 15 minutos: los dos primeros ejercicios del núcleo, una serie cada uno. */
      minimalSessions: Record<SessionLetter, PlannedExercise[]>;
      /** Cardio ligero opcional (caminata) que se suma en sesiones de 45 y 60 min. */
      cardioMinutes: number;
      startStage: Stage;
      calendarPattern: SessionLetter[]; // 2 días: A/B · 3: A/B/A · 4: A/B/A/B
      version: string;
    };

export interface SelectOptions {
  /** Etapa por movimiento (A0 si falta). La entrada directa a A1 exige evidencia, no años declarados. */
  stageByExercise?: Record<string, Stage>;
  /** Solo en desarrollo/demostración: permite fichas `reviewed` sin recursos. */
  allowDemo?: boolean;
  /** Fichas aprobadas sin recursos visuales (bandera `exerciseTextOnly` por defecto). */
  textOnly?: boolean;
}

type Slot = string[]; // opciones en orden de preferencia; se elige UNA (Doc 04 §7)
interface Day { core: Slot[]; extras: Slot[]; accessories: Slot[] }
type Place3 = "gym" | "home_dumbbells" | "home_none";

/** A y B son distintas (un día de empuje/rodilla, otro de cadera/hombro); ningún sexo cambia los ejercicios. */
const SLOTS: Record<Place3, Record<SessionLetter, Day>> = {
  gym: {
    A: { core: [["AHU-E01", "AHU-E03"], ["AHU-E04", "AHU-E05"], ["AHU-E13", "AHU-E06", "AHU-E07"]], extras: [["AHU-E09"], ["AHU-E10", "AHU-E11"]], accessories: [["AHU-E15", "AHU-E16"], ["AHU-E21"]] },
    B: { core: [["AHU-E02", "AHU-E20", "AHU-E03"], ["AHU-E08", "AHU-E05"], ["AHU-E07", "AHU-E06"]], extras: [["AHU-E09"], ["AHU-E11", "AHU-E10"]], accessories: [["AHU-E14", "AHU-E13"], ["AHU-E18"]] },
  },
  home_dumbbells: {
    A: { core: [["AHU-E01", "AHU-E12"], ["AHU-E04", "AHU-E05"], ["AHU-E07"]], extras: [["AHU-E09"], ["AHU-E10"]], accessories: [["AHU-E16"], ["AHU-E21"]] },
    B: { core: [["AHU-E20", "AHU-E18"], ["AHU-E08", "AHU-E05"], ["AHU-E19", "AHU-E07"]], extras: [["AHU-E09"], ["AHU-E10"]], accessories: [["AHU-E17", "AHU-E12"], ["AHU-E16"]] },
  },
  home_none: {
    A: { core: [["AHU-E17", "AHU-E12"], ["AHU-E16"], ["AHU-E19"]], extras: [["AHU-E09"], ["AHU-E18"]], accessories: [["AHU-E21"]] },
    B: { core: [["AHU-E18"], ["AHU-E16"], ["AHU-E19"]], extras: [["AHU-E09"], ["AHU-E21"]], accessories: [["AHU-E17", "AHU-E12"]] },
  },
};

/** Etapa mínima para asignar un ejercicio (las dominadas y los fondos no se ofrecen a quien está aprendiendo). */
const MIN_STAGE: Record<string, Stage> = { "AHU-E14": "A1", "AHU-E15": "A1" };
const rank = (s: Stage) => STAGE_ORDER.indexOf(s);

/** Etapa de partida según lo que la persona cuenta (nunca A0 por defecto para quien ya entrena). */
export function startStage(level: Assessment["experienceLevel"]): Stage {
  return level === "active_6m_plus" ? (FLAGS.intermediateLevel ? "I1" : "A1") : level === "active_lt6m" ? "A1" : "A0";
}

function pick(slot: Slot, a: Assessment, allowDemo: boolean, textOnly: boolean | undefined, start: Stage, used: ReadonlySet<string>): ExerciseCard | undefined {
  for (const id of slot) {
    const c = byId(id);
    if (!c || !isAssignable(c, { allowDemo, ...(textOnly !== undefined ? { textOnly } : {}) })) continue;
    if (a.excludedExerciseIds.includes(id)) continue; // preferencia: sustituye, no bloquea
    if (used.has(id)) continue;
    if (!c.requires.every((r) => a.equipment.includes(r))) continue;
    if (MIN_STAGE[id] && rank(start) < rank(MIN_STAGE[id]!)) continue;
    // Trap bar: solo con conocimiento declarado del movimiento (no por talla; T11).
    if (id === "AHU-E02" && !a.knownMovements.includes("AHU-E02")) continue;
    return c;
  }
  return undefined;
}

function toPlanned(c: ExerciseCard, stage: Stage, reason: string): PlannedExercise {
  return { id: c.id, version: c.version, name: c.name, stage, dose: c.doses[stage], restSeconds: c.restSeconds, reason };
}

/** Cuántos complementos y accesorios caben según los minutos (el núcleo siempre entra). */
const BUDGET: Record<20 | 30 | 45 | 60, { extras: number; accessories: number; cardioMinutes: number }> = {
  20: { extras: 0, accessories: 0, cardioMinutes: 0 },
  30: { extras: 2, accessories: 0, cardioMinutes: 0 },
  45: { extras: 2, accessories: 1, cardioMinutes: 15 },
  60: { extras: 2, accessories: 2, cardioMinutes: 15 },
};

export function selectPlan(a: Assessment, opts: SelectOptions = {}): SelectionResult {
  const screening = screen(a);
  if (screening.route !== "E1") return { status: "held", screening };

  const allowDemo = opts.allowDemo ?? false;
  const place: Place3 = a.place === "gym" ? "gym" : a.place === "home_none" ? "home_none" : "home_dumbbells";
  const table = SLOTS[place];
  const start = startStage(a.experienceLevel);
  const budget = BUDGET[a.minutes ?? 30];
  const sessions = { A: [] as PlannedExercise[], B: [] as PlannedExercise[] };
  const minimal = { A: [] as PlannedExercise[], B: [] as PlannedExercise[] };

  for (const letter of ["A", "B"] as const) {
    const def = table[letter];
    const used = new Set<string>();
    const add = (slot: Slot, list: Slot[]): boolean => {
      const c = pick(slot, a, allowDemo, opts.textOnly, start, used);
      if (!c) return false;
      used.add(c.id);
      const stage = opts.stageByExercise?.[c.id] ?? start;
      const ex = toPlanned(c, stage, `SLOT_${letter}_${c.pattern.toUpperCase()}`);
      sessions[letter].push(ex);
      if (list === def.core && minimal[letter].length < 2) minimal[letter].push({ ...ex, dose: { ...ex.dose, sets: 1 } }); // sesión mínima de 15 min
      return true;
    };
    for (const slot of def.core) if (!add(slot, def.core)) return { status: "not_covered", reason: place === "home_none" ? "NO_EQUIPMENT_STRENGTH" : "NO_COMPATIBLE_CORE", screening };
    let n = 0; for (const slot of def.extras) { if (n >= budget.extras) break; if (add(slot, def.extras)) n++; }
    n = 0; for (const slot of def.accessories) { if (n >= budget.accessories) break; if (add(slot, def.accessories)) n++; }
  }

  const calendarPattern: SessionLetter[] = a.daysPerWeek === 4 ? ["A", "B", "A", "B"] : a.daysPerWeek === 3 ? ["A", "B", "A"] : ["A", "B"];
  return { status: "proposed", screening, sessions, minimalSessions: minimal, cardioMinutes: budget.cardioMinutes, startStage: start, calendarPattern, version: SELECTION_VERSION };
}

export { EXERCISES };
