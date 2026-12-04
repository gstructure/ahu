/**
 * Cierre de la sesión: una descripción de lo que pasó, armada por el motor con datos de la sesión (nunca por el modelo).
 * Describe; no elogia ni califica (Manual del Coach v0.3, anexo 17b: DES). Sin «bien hecho», sin «excelente», sin comparar con otros días.
 */
export interface CloseFacts {
  exercisesDone: number;
  exercisesPlanned: number;
  minutes: number;
  setsSkipped: number;
  swaps: number;
  removedForPain: number;
  difficulty?: "easy" | "adequate" | "hard" | null;
  /** Primer entreno completo o parcial de la persona. */
  first: boolean;
}

const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;
const DIFF = { easy: "La sentiste fácil.", adequate: "La sentiste adecuada.", hard: "La sentiste difícil." } as const;

export function describeSession(f: CloseFacts): string {
  if (f.exercisesDone === 0) return "Hoy no se hizo ningún ejercicio. El plan sigue como estaba.";
  const parts: string[] = [];
  parts.push(`Hiciste ${f.exercisesDone} de ${plural(f.exercisesPlanned, "ejercicio", "ejercicios")}${f.minutes > 0 ? ` en ${Math.max(1, f.minutes)} min` : ""}.`);
  if (f.swaps > 0) parts.push(`Cambiaste ${plural(f.swaps, "ejercicio", "ejercicios")} por otro equivalente.`);
  if (f.setsSkipped > 0) parts.push(`Saltaste ${plural(f.setsSkipped, "serie", "series")}.`);
  if (f.removedForPain > 0) parts.push(`Dejaste ${plural(f.removedForPain, "ejercicio", "ejercicios")} fuera por una molestia; queda anotada.`);
  if (f.difficulty) parts.push(DIFF[f.difficulty]);
  if (f.first) parts.push("Es tu primer entreno en Ahú.");
  return parts.join(" ");
}
