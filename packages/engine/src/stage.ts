import type { Stage } from "@ahu/shared";
/**
 * Puerta de revisión A0 → A1 (Doc 04 v0.2 §5; umbral operativo propio de Ahú, no un test validado).
 * Revisión después de ≥4 exposiciones del movimiento en un periodo ≥2 semanas, dentro de rango,
 * control reportado, esfuerzo manejable (margen) y sin síntomas. Es una PROPUESTA: requiere que
 * la persona quiera aumentar la demanda y la acepte. Mantener es válido.
 */
export const STAGE_GATE_VERSION = "stage-gate-1";
export const MIN_EXPOSURES = 4;
export const MIN_SPAN_DAYS = 14;
/** A0 corto (quien vuelve tras una pausa): 2 exposiciones en ≥ 7 días. */
export const RETURNING_MIN_EXPOSURES = 2;
export const RETURNING_MIN_SPAN_DAYS = 7;

export interface StageExposure {
  exerciseId: string;
  exerciseVersion: number;
  stage: Stage;
  at: Date;
  reps: (number | null)[]; // null = no registrado
  hadMargin: boolean | undefined;
  controlReported: boolean | undefined;
  symptom: boolean;
}

export type StageDecision =
  | { code: "ALREADY_TOP"; action: "hold" }
  | { code: "NOT_ENOUGH_EXPOSURES"; action: "hold"; have: number }
  | { code: "SPAN_TOO_SHORT"; action: "hold"; days: number }
  | { code: "SYMPTOMS_SUSPEND"; action: "hold" }
  | { code: "INSUFFICIENT_DATA"; action: "hold" }
  | { code: "OUT_OF_RANGE"; action: "hold" }
  | { code: "PROPOSE_A1"; action: "propose"; exposures: number; to: "A1" }
  | { code: "PROPOSE_I1"; action: "propose"; exposures: number; to: "I1" };

export function decideStageGate(
  history: readonly StageExposure[],
  currentStage: Stage,
  repMin: number,
  /** Quien vuelve tras una pausa ya conoce los movimientos: la puerta A0 → A1 pide menos exposiciones y días. */
  opts: { returning?: boolean } = {},
): StageDecision {
  if (currentStage === "I1") return { code: "ALREADY_TOP", action: "hold" };
  const minExposures = currentStage === "A0" && opts.returning ? RETURNING_MIN_EXPOSURES : MIN_EXPOSURES;
  const minSpan = currentStage === "A0" && opts.returning ? RETURNING_MIN_SPAN_DAYS : MIN_SPAN_DAYS;
  const a0 = [...history].filter((e) => e.stage === currentStage).sort((x, y) => x.at.getTime() - y.at.getTime());
  if (a0.length < minExposures) return { code: "NOT_ENOUGH_EXPOSURES", action: "hold", have: a0.length };
  const last = a0.slice(-minExposures);
  if (last.some((e) => e.symptom)) return { code: "SYMPTOMS_SUSPEND", action: "hold" };
  const days = (last.at(-1)!.at.getTime() - last[0]!.at.getTime()) / 86_400_000;
  if (days < minSpan) return { code: "SPAN_TOO_SHORT", action: "hold", days };
  // Sin datos de control/margen/repeticiones no se infiere progreso.
  if (last.some((e) => e.hadMargin !== true || e.controlReported !== true || e.reps.length === 0 || e.reps.some((r) => r === null)))
    return { code: "INSUFFICIENT_DATA", action: "hold" };
  if (last.some((e) => e.reps.some((r) => (r as number) < repMin))) return { code: "OUT_OF_RANGE", action: "hold" };
  return currentStage === "A0" ? { code: "PROPOSE_A1", action: "propose", exposures: last.length, to: "A1" } : { code: "PROPOSE_I1", action: "propose", exposures: last.length, to: "I1" };
}
