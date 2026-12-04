import { byId } from "@ahu/content";
import type { PlannedEx } from "../api";

export const WEEK_SHORT = ["L", "M", "X", "J", "V", "S", "D"] as const;
export const WEEK_FULL = ["Lunes", "Martes", "Miércoles", "Jueves", "Viernes", "Sábado", "Domingo"] as const;
export const WEEK_LOWER = ["lunes", "martes", "miércoles", "jueves", "viernes", "sábado", "domingo"] as const;

/** Reparto por defecto (el mismo que usaba el servidor sin elección): 2 → L y J · 3 → L, X y V · 4 → L, M, J y V. */
export const DEFAULT_DAYS: Record<number, number[]> = { 2: [0, 3], 3: [0, 2, 4], 4: [0, 1, 3, 4] };

type Muscle = "piernas y glúteo" | "pecho" | "espalda" | "hombros" | "brazos" | "abdomen";
const ORDER: Muscle[] = ["piernas y glúteo", "pecho", "espalda", "hombros", "brazos", "abdomen"];
/** Qué músculos trabaja de verdad cada ejercicio (el «patrón» no basta: el press de hombro es de empuje pero trabaja hombros). */
const MUSCLES: Record<string, Muscle[]> = {
  "AHU-E01": ["piernas y glúteo"], "AHU-E02": ["piernas y glúteo"], "AHU-E03": ["piernas y glúteo"], "AHU-E04": ["pecho"], "AHU-E05": ["pecho"], "AHU-E06": ["espalda"],
  "AHU-E07": ["espalda"], "AHU-E08": ["hombros"], "AHU-E09": ["piernas y glúteo"], "AHU-E10": ["brazos"], "AHU-E11": ["brazos"], "AHU-E12": ["piernas y glúteo"],
  "AHU-E13": ["espalda"], "AHU-E14": ["espalda"], "AHU-E15": ["pecho"], "AHU-E16": ["pecho"], "AHU-E17": ["piernas y glúteo"], "AHU-E18": ["piernas y glúteo"],
  "AHU-E19": ["espalda"], "AHU-E20": ["piernas y glúteo"], "AHU-E21": ["piernas y glúteo"], "AHU-E22": ["hombros"], "AHU-E23": ["pecho", "brazos"], "AHU-E24": ["piernas y glúteo"],
  "AHU-E25": ["abdomen"], "AHU-E26": ["espalda"],
};
const BY_PATTERN: Record<string, Muscle[]> = { knee: ["piernas y glúteo"], hip: ["piernas y glúteo"], calf: ["piernas y glúteo"], push: ["pecho"], pull: ["espalda"], shoulder: ["hombros"], arms: ["brazos"], core: ["abdomen"] };
const listEs = (xs: string[]) => (xs.length <= 1 ? xs.join("") : `${xs.slice(0, -1).join(", ")} y ${xs.at(-1)}`);

/** Nombre simple del día y los músculos que de verdad trabaja esa sesión (sale de los ejercicios, no de una etiqueta fija). */
export function dayName(items: readonly PlannedEx[]): { title: string; sub: string } {
  const set = new Set<Muscle>();
  for (const e of items) for (const m of MUSCLES[e.id] ?? BY_PATTERN[byId(e.id)?.pattern ?? ""] ?? []) set.add(m);
  const muscles = ORDER.filter((m) => set.has(m));
  const low = set.has("piernas y glúteo"); const up = ["pecho", "espalda", "hombros", "brazos"].some((m) => set.has(m as Muscle));
  const n = `${items.length} ejercicio${items.length === 1 ? "" : "s"}`;
  const sub = `${listEs(muscles).replace(/^./, (c) => c.toUpperCase())} · ${n}`;
  if (low && !up) return { title: "Día de pierna", sub };
  if (up && !low) return { title: "Día de torso", sub };
  return { title: "Día de cuerpo completo", sub };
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
