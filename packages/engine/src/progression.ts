import type { Stage } from "@ahu/shared";
/**
 * P-CARGA — progresión de carga (Doc 04 v0.2 §8.2, aprobado; precedencia Doc 05 §2.3).
 *
 * Procedencia: repeticiones → carga procede de R10 (FBX). "Dos exposiciones comparables",
 * "todas las series", margen y techo operativo de 5 % son decisiones de Ahú.
 * Función pura y determinista: misma entrada => mismo resultado.
 *
 * Doble progresión, en este orden (R-01, 6-dic-2026):
 *   1. primero repeticiones: 1 o 2 más dentro del rango, con buena técnica (HOLD_LOAD con `suggestAddRep`);
 *   2. al llegar al techo del rango en todas las series, sube el peso (PROPOSE_INCREASE);
 *   3. solo si el salto de peso disponible es muy grande (más de 5 %, o de 10 % en mancuernas de 10 kg o menos),
 *      se suma una serie (una vez) o se alarga la bajada (ADD_VOLUME). Nunca se suma volumen antes del techo del rango.
 */

export const LOAD_INCREASE_CAP = 0.05; // hasta 5 % de la carga actual (Doc 05 §2, resolución 3)
/** Mancuernas de hasta 10 kg: los saltos disponibles son grandes, así que se acepta hasta 10 %. */
export const LIGHT_DUMBBELL_CAP = 0.1;
export const LIGHT_DUMBBELL_MAX_KG = 10;
const MAX_EXTRA_SETS = 1;

export type LoadUnit = "per_dumbbell" | "total" | "machine_selector";

/** Una exposición registrada de un ejercicio concreto. */
export interface Exposure {
  exerciseId: string; // p. ej. "AHU-E04"
  exerciseVersion: number;
  stage: Stage;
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
  /** Series de la etapa antes de añadir volumen (para limitar a una serie extra). Por defecto, `plannedSets`. */
  baseSets?: number;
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
  | { code: "NO_COMPATIBLE_INCREMENT"; action: "hold" }
  /** El salto de carga supera el tope y ya se está en el techo del rango: una serie extra (una vez) o una bajada más lenta. */
  | { code: "ADD_VOLUME"; action: "hold"; option: "set" | "slower"; blockedTo: number; pct: number };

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
  const cap = last.unit === "per_dumbbell" && next <= LIGHT_DUMBBELL_MAX_KG ? LIGHT_DUMBBELL_CAP : LOAD_INCREASE_CAP;
  if (pct > cap + 1e-9) {
    // Ya está en el techo del rango: se suma una serie (una vez); si ya se sumó, se alarga la bajada (las repeticiones ya están al tope).
    const option = ctx.plannedSets < (ctx.baseSets ?? ctx.plannedSets) + MAX_EXTRA_SETS ? "set" : "slower";
    return { code: "ADD_VOLUME", action: "hold", option, blockedTo: next, pct };
  }

  return { code: "PROPOSE_INCREASE", action: "propose", from: last.load, to: next, pct };
}
