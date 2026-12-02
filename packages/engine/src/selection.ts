import { EXERCISES, byId } from "@ahu/content";
import { isAssignable, type Assessment, type Dose, type ExerciseCard, type Stage } from "@ahu/shared";
import { screen, type ScreeningResult } from "./screening";

export const SELECTION_VERSION = "selection-1";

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
      calendarPattern: SessionLetter[]; // A/B (2 días) o A/B/A → B/A/B (3 días)
      version: string;
    };

export interface SelectOptions {
  /** Etapa por movimiento (A0 si falta). La entrada directa a A1 exige evidencia, no años declarados. */
  stageByExercise?: Record<string, Stage>;
  /** Solo en desarrollo/demostración: permite fichas `reviewed` sin recursos. */
  allowDemo?: boolean;
}

type Slot = string[]; // opciones en orden de preferencia; se elige UNA (Doc 04 §7)

const SLOTS: Record<"gym" | "home_dumbbells", Record<SessionLetter, { core: Slot[]; extras: Slot[] }>> = {
  gym: {
    A: { core: [["AHU-E01", "AHU-E03"], ["AHU-E04", "AHU-E05"], ["AHU-E06", "AHU-E07"]], extras: [["AHU-E08"], ["AHU-E09", "AHU-E10", "AHU-E11"]] },
    B: { core: [["AHU-E02", "AHU-E01", "AHU-E03"], ["AHU-E04", "AHU-E05"], ["AHU-E07", "AHU-E06"]], extras: [["AHU-E08"], ["AHU-E09", "AHU-E10", "AHU-E11"]] },
  },
  home_dumbbells: {
    A: { core: [["AHU-E01", "AHU-E12"], ["AHU-E04", "AHU-E05"], ["AHU-E07"]], extras: [["AHU-E08"], ["AHU-E09", "AHU-E10"]] },
    B: { core: [["AHU-E01", "AHU-E12"], ["AHU-E04", "AHU-E05"], ["AHU-E07"]], extras: [["AHU-E08"], ["AHU-E09", "AHU-E10"]] },
  },
};

function pick(slot: Slot, a: Assessment, allowDemo: boolean): ExerciseCard | undefined {
  for (const id of slot) {
    const c = byId(id);
    if (!c || !isAssignable(c, { allowDemo })) continue;
    if (a.excludedExerciseIds.includes(id)) continue; // preferencia: sustituye, no bloquea
    if (!c.requires.every((r) => a.equipment.includes(r))) continue;
    // Trap bar: solo con conocimiento declarado del movimiento (no por talla; T11).
    if (id === "AHU-E02" && !a.knownMovements.includes("AHU-E02")) continue;
    return c;
  }
  return undefined;
}

function toPlanned(c: ExerciseCard, stage: Stage, reason: string): PlannedExercise {
  return { id: c.id, version: c.version, name: c.name, stage, dose: c.doses[stage], restSeconds: c.restSeconds, reason };
}

export function selectPlan(a: Assessment, opts: SelectOptions = {}): SelectionResult {
  const screening = screen(a);
  if (screening.route !== "E1") return { status: "held", screening };
  if (a.place === "home_none") return { status: "not_covered", reason: "NO_EQUIPMENT_STRENGTH", screening };

  const allowDemo = opts.allowDemo ?? false;
  const table = SLOTS[a.place === "gym" ? "gym" : "home_dumbbells"];
  const sessions = { A: [] as PlannedExercise[], B: [] as PlannedExercise[] };

  for (const letter of ["A", "B"] as const) {
    const def = table[letter];
    const slots = a.minutes === 20 ? def.core : [...def.core, ...def.extras]; // 20 min: solo núcleo (Doc 04 §7)
    for (const slot of slots) {
      const c = pick(slot, a, allowDemo);
      if (!c) { if (def.core.includes(slot)) return { status: "not_covered", reason: "NO_COMPATIBLE_CORE", screening }; continue; }
      const stage = opts.stageByExercise?.[c.id] ?? "A0"; // A0 por defecto: aprendizaje/retorno
      sessions[letter].push(toPlanned(c, stage, `SLOT_${letter}_${c.pattern.toUpperCase()}`));
    }
    // Extras estándar (30 min): máximo un accesorio además de E08/E09 ya cubiertos por slots.
  }

  const calendarPattern: SessionLetter[] = a.daysPerWeek === 4 ? ["A", "B", "A", "B"] : a.daysPerWeek === 3 ? ["A", "B", "A"] : ["A", "B"];
  return { status: "proposed", screening, sessions, calendarPattern, version: SELECTION_VERSION };
}

export { EXERCISES };
