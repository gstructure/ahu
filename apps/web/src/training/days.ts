import { byId } from "@ahu/content";
import type { PlannedEx } from "../api";

export const WEEK_SHORT = ["L", "M", "X", "J", "V", "S", "D"] as const;
export const WEEK_FULL = ["Lunes", "Martes", "Miércoles", "Jueves", "Viernes", "Sábado", "Domingo"] as const;
export const WEEK_LOWER = ["lunes", "martes", "miércoles", "jueves", "viernes", "sábado", "domingo"] as const;

/** Reparto por defecto (el mismo que usaba el servidor sin elección): 2 → L y J · 3 → L, X y V · 4 → L, M, J y V. */
export const DEFAULT_DAYS: Record<number, number[]> = { 2: [0, 3], 3: [0, 2, 4], 4: [0, 1, 3, 4] };

const UPPER = new Set(["push", "pull", "arms", "shoulder"]);
const LOWER = new Set(["knee", "hip", "calf"]);

/** Nombre simple del día según lo que lleva la sesión real (no una etiqueta fija). */
export function dayName(items: readonly PlannedEx[]): { title: string; sub: string } {
  let up = 0; let low = 0;
  for (const e of items) { const p = byId(e.id)?.pattern ?? ""; if (UPPER.has(p)) up++; else if (LOWER.has(p)) low++; }
  const n = `${items.length} ejercicio${items.length === 1 ? "" : "s"}`;
  if (low > 0 && up === 0) return { title: "Día de pierna", sub: `Piernas y glúteo · ${n}` };
  if (up > 0 && low === 0) return { title: "Día de torso", sub: `Pecho, espalda y brazos · ${n}` };
  return { title: "Día de cuerpo completo", sub: `Piernas, pecho y espalda · ${n}` };
}

/** A y B en orden sobre los días elegidos (ordenados): el motor reparte, la persona solo elige los días. */
export function letterFor(days: readonly number[], pattern: readonly ("A" | "B")[]): Record<number, "A" | "B"> {
  const out: Record<number, "A" | "B"> = {};
  [...days].sort((a, b) => a - b).forEach((d, i) => { out[d] = pattern[i % Math.max(1, pattern.length)] ?? (i % 2 === 0 ? "A" : "B"); });
  return out;
}

/** Día de la semana (0 = lunes) en America/Guayaquil. */
export const weekdayIndex = (d: Date): number => (new Date(d.getTime() - 5 * 3600_000).getUTCDay() + 6) % 7;

/** El primer día de entreno a partir de hoy (incluido hoy): { day, label: «hoy» | «mañana» | «el lunes» }. */
export function firstTrainingDay(now: Date, days: readonly number[]): { day: number; label: string } | null {
  if (!days.length) return null;
  const t = weekdayIndex(now); const sorted = [...days].sort((a, b) => a - b);
  for (let k = 0; k < 7; k++) { const d = (t + k) % 7; if (sorted.includes(d)) return { day: d, label: k === 0 ? "hoy" : k === 1 ? "mañana" : `el ${WEEK_LOWER[d]}` }; }
  return null;
}
