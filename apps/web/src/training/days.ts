import { DEFAULT_DAYS, dayName, dayTitleWithTime, nextTrainingDayAfterToday, sessionMinutes, weekdayOfDate } from "@ahu/engine";
import type { PlannedEx } from "../api";

// El motor es la única fuente del nombre del día, la duración y el reparto por defecto (la web y el servidor usan lo mismo).
export { DEFAULT_DAYS, dayName, dayTitleWithTime, nextTrainingDayAfterToday, sessionMinutes };

export const WEEK_SHORT = ["L", "M", "X", "J", "V", "S", "D"] as const;
export const WEEK_FULL = ["Lunes", "Martes", "Miércoles", "Jueves", "Viernes", "Sábado", "Domingo"] as const;
export const WEEK_LOWER = ["lunes", "martes", "miércoles", "jueves", "viernes", "sábado", "domingo"] as const;


/** A y B en orden sobre los días elegidos (ordenados): el motor reparte, la persona solo elige los días. */
export function letterFor(days: readonly number[], pattern: readonly ("A" | "B")[]): Record<number, "A" | "B"> {
  const out: Record<number, "A" | "B"> = {};
  [...days].sort((a, b) => a - b).forEach((d, i) => { out[d] = pattern[i % Math.max(1, pattern.length)] ?? (i % 2 === 0 ? "A" : "B"); });
  return out;
}

/** Día de la semana (0 = lunes) en America/Guayaquil. */
export const weekdayIndex = weekdayOfDate;

/** El primer día de entreno a partir de hoy (incluido hoy): { day, label: «hoy» | «mañana» | «el lunes» }. */
export function firstTrainingDay(now: Date, days: readonly number[]): { day: number; label: string } | null {
  if (!days.length) return null;
  const t = weekdayIndex(now); const sorted = [...days].sort((a, b) => a - b);
  for (let k = 0; k < 7; k++) { const d = (t + k) % 7; if (sorted.includes(d)) return { day: d, label: k === 0 ? "hoy" : k === 1 ? "mañana" : `el ${WEEK_LOWER[d]}` }; }
  return null;
}

/**
 * La frase de cierre de cada salida de «Hoy no puedo así»: qué cuenta hoy y qué sigue, con el día y el nombre reales.
 * `sameLetter`: descansar mueve el mismo día de entreno al siguiente; hacer la versión corta o en casa lo cumple y sigue el otro.
 */
export function nextSessionLine(o: { now: Date; trainingDays: readonly number[]; planned: Record<"A" | "B", readonly PlannedEx[]> | undefined; letter: "A" | "B"; sameLetter: boolean; counts: string }): string {
  // El siguiente día de entreno a partir de mañana (hoy ya está resuelto).
  const next = o.trainingDays.length ? nextTrainingDayAfterToday(o.now, o.trainingDays, o.trainingDays.length) : null;
  const letter = o.sameLetter ? o.letter : o.letter === "A" ? "B" : "A";
  const items = o.planned?.[letter] ?? [];
  if (!next || items.length === 0) return o.counts;
  const when = next.label === "mañana" ? "Mañana" : next.label.replace(/^el /, "El ");
  return `${o.counts} ${when} sigue el ${dayName(items).title.replace(/^D/, "d")}.`;
}
