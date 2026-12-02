/**
 * P-CARGA — progresión de carga (Doc 04 v0.2 §8.2, aprobado; precedencia Doc 05 §2.3).
 *
 * Procedencia: repeticiones → carga procede de R10 (FBX). "Dos exposiciones comparables",
 * "todas las series", margen y techo operativo de 5 % son decisiones de Ahú.
 * Función pura y determinista: misma entrada => mismo resultado.
 */

export const LOAD_INCREASE_CAP = 0.05; // hasta 5 % de la carga actual (Doc 05 §2, resolución 3)

export type LoadUnit = "per_dumbbell" | "total" | "machine_selector";

/** Una exposición registrada de un ejercicio concreto. */
export interface Exposure {
  exerciseId: string; // p. ej. "AHU-E04"
  exerciseVersion: number;
  stage: "A0" | "A1";
  equipmentId: string; // mismo equipo/máquina para ser comparable
  load: number;
  unit: LoadUnit;
  /** Repeticiones realizadas por serie; length = series realizadas. */
  reps: number[];
  /** Esfuerzo percibido con margen (reportado). undefined = no reportado. */
  hadMargin: boolean | undefined;
  controlReported: boolean | undefined;
  symptomsPending: boolean;
}

export interface ProgressionContext {
  repRange: readonly [number, number]; // p. ej. [10, 12]
  plannedSets: number;
  /** Cargas disponibles ordenadas ascendente, en la misma unidad que `load`. Vacío = desconocido. */
  availableLoads: readonly number[];
  /** Hay síntomas reportados sin confirmación posterior de la persona: la progresión sigue suspendida. */
  symptomHold?: boolean;
}

export type ProgressionDecision =
  | { code: "INSUFFICIENT_DATA"; action: "hold" }
  | { code: "SYMPTOMS_SUSPEND"; action: "hold" }
  | { code: "HOLD_LOAD"; action: "hold"; suggestAddRep: boolean }
  | { code: "PROPOSE_INCREASE"; action: "propose"; from: number; to: number; pct: number }
  | { code: "NO_COMPATIBLE_INCREMENT"; action: "hold" };

function comparable(a: Exposure, b: Exposure): boolean {
  return (
    a.exerciseId === b.exerciseId &&
    a.exerciseVersion === b.exerciseVersion &&
    a.stage === b.stage &&
    a.equipmentId === b.equipmentId &&
    a.unit === b.unit &&
    a.load === b.load
  );
}

function atTopOfRange(e: Exposure, ctx: ProgressionContext): boolean {
  return (
    e.reps.length >= ctx.plannedSets &&
    e.reps.slice(0, ctx.plannedSets).every((r) => r >= ctx.repRange[1])
  );
}

/**
 * `history` ordenado de más antigua a más reciente. Solo se consideran las dos últimas
 * exposiciones; deben ser comparables entre sí (mismo ejercicio/versión/etapa/equipo/unidad/carga).
 */
export function decideLoadProgression(
  history: readonly Exposure[],
  ctx: ProgressionContext,
): ProgressionDecision {
  // La suspensión por síntomas se mantiene hasta que la PERSONA confirme que ya no tiene la molestia (no basta una sesión limpia).
  if (ctx.symptomHold) return { code: "SYMPTOMS_SUSPEND", action: "hold" };
  const last = history.at(-1);
  if (!last) return { code: "INSUFFICIENT_DATA", action: "hold" };
  if (last.symptomsPending) return { code: "SYMPTOMS_SUSPEND", action: "hold" };

  const prev = history.at(-2);
  const twoComparable = prev !== undefined && comparable(prev, last);
  const bothAtTop = twoComparable && atTopOfRange(prev, ctx) && atTopOfRange(last, ctx);

  if (!bothAtTop) {
    const belowTop = last.reps.some((r) => r < ctx.repRange[1]);
    return { code: "HOLD_LOAD", action: "hold", suggestAddRep: belowTop };
  }

  // Margen y control deben estar reportados explícitamente en ambas exposiciones.
  const ok = (e: Exposure) => e.hadMargin === true && e.controlReported === true && !e.symptomsPending;
  if (!ok(prev) || !ok(last)) return { code: "INSUFFICIENT_DATA", action: "hold" };

  const next = ctx.availableLoads.find((l) => l > last.load);
  if (next === undefined) return { code: "NO_COMPATIBLE_INCREMENT", action: "hold" };

  const pct = (next - last.load) / last.load;
  if (pct > LOAD_INCREASE_CAP + 1e-9) return { code: "NO_COMPATIBLE_INCREMENT", action: "hold" };

  return { code: "PROPOSE_INCREASE", action: "propose", from: last.load, to: next, pct };
}
