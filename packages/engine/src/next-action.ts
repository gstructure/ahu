import { byId } from "@ahu/content";
import { returnToday, weekStartOf } from "./weekly";

/**
 * «Qué sigue»: una sola fuente para Hoy (la tarjeta y la línea del coach), el saludo del Coach y el contexto del modelo.
 * Función pura: la web y el servidor le pasan los mismos hechos y obtienen lo mismo. La hora es la de America/Guayaquil.
 *
 * Prioridad: 1) protección o plan retenido · 2) sesión abierta → Retomar · 3) día de entreno → Empezar
 * 3b) regreso (3 días o más sin registros) → 10 minutos y nada más, antes del entreno normal
 * 4) día libre con la guía de comida pendiente → Arma tu almuerzo · 5) día libre con la guía completa → Hoy descansas
 * 6) revisión pendiente con periodo real: reemplaza a «Hoy descansas».
 */

/** Reparto por defecto (el mismo que usaba el servidor sin elección): 2 → L y J · 3 → L, X y V · 4 → L, M, J y V. */
export const DEFAULT_DAYS: Record<number, number[]> = { 2: [0, 3], 3: [0, 2, 4], 4: [0, 1, 3, 4] };
const WEEK_LOWER = ["lunes", "martes", "miércoles", "jueves", "viernes", "sábado", "domingo"] as const;

/** Día de la semana (0 = lunes) en America/Guayaquil. */
export const weekdayOfDate = (d: Date): number => (new Date(d.getTime() - 5 * 3600_000).getUTCDay() + 6) % 7;

export interface TodayInput {
  now: Date;
  planStatus: "none" | "proposed" | "held" | "accepted";
  /** D10 u otra protección activa: manda sobre todo lo demás. */
  protectedMode: boolean;
  openSession: boolean;
  /** Días de entreno (0 = lunes). `null`: el reparto por defecto de los días por semana. */
  trainingDays: readonly number[] | null;
  daysPerWeek: number;
  /** Ya entrenó (completa, parcial o externa) hoy, o pidió descansar hoy. */
  doneToday: boolean;
  /** Pidió descansar hoy («Hoy no puedo así» → «Necesito descansar»): hoy no hay entreno pendiente. */
  restToday?: boolean;
  mealGuideDone: boolean;
  reviewDue: boolean;
  /** Vuelve tras 3 días o más sin registros y hoy todavía no hizo nada ni dijo «ya volví». */
  comeback?: boolean;
}

export type Primary =
  | { kind: "protected" }
  | { kind: "plan_pending"; to: "/propuesta" | "/onboarding" }
  | { kind: "resume" }
  | { kind: "comeback" }
  | { kind: "train" }
  | { kind: "trained" }
  | { kind: "meal_guide" }
  | { kind: "review" }
  | { kind: "rest" };

export function isTrainingDay(now: Date, trainingDays: readonly number[] | null, daysPerWeek: number): boolean {
  const days = trainingDays && trainingDays.length ? trainingDays : (DEFAULT_DAYS[daysPerWeek] ?? DEFAULT_DAYS[2]!);
  return days.includes(weekdayOfDate(now));
}

/**
 * ¿Hoy es un regreso? Tras 3 días o más sin registros (sesiones o «ya volví») y sin nada registrado hoy. Una persona nueva no «regresa».
 * `recordDays`: días (America/Guayaquil) con una sesión hecha o un «Hoy no, pero ya volví».
 */
export function comebackDue(today: string, recordDays: readonly string[]): boolean {
  return !recordDays.includes(today) && returnToday(today, recordDays).returned;
}

/**
 * Sesión atrasada: este semana ya pasaron más días de entreno que días con registro. Se ofrece «Entrenar hoy de todas formas» en un día libre.
 * Hoy no cuenta (si hoy es día de entreno, ya es la tarea del día).
 */
export function overdueSession(now: Date, trainingDays: readonly number[] | null, daysPerWeek: number, recordDays: readonly string[]): boolean {
  const days = trainingDays && trainingDays.length ? trainingDays : (DEFAULT_DAYS[daysPerWeek] ?? DEFAULT_DAYS[2]!);
  const today = new Date(now.getTime() - 5 * 3600_000).toISOString().slice(0, 10);
  const start = weekStartOf(today);
  const t = weekdayOfDate(now);
  const planned = days.filter((d) => d < t).length;
  const done = new Set(recordDays.filter((d) => d >= start && d < today)).size;
  return planned > done;
}

export function nextAction(i: TodayInput): Primary {
  if (i.protectedMode || i.planStatus === "held") return { kind: "protected" };
  if (i.planStatus === "proposed") return { kind: "plan_pending", to: "/propuesta" };
  if (i.planStatus !== "accepted") return { kind: "plan_pending", to: "/onboarding" };
  if (i.openSession) return { kind: "resume" };
  if (i.comeback && !i.doneToday) return { kind: "comeback" };
  if (isTrainingDay(i.now, i.trainingDays, i.daysPerWeek) && !i.restToday) return i.doneToday ? { kind: "trained" } : { kind: "train" };
  if (!i.mealGuideDone) return { kind: "meal_guide" };
  if (i.reviewDue) return { kind: "review" };
  return { kind: "rest" };
}

/** El siguiente día de entreno a partir de mañana (hoy ya está resuelto): { day, label: «mañana» | «el jueves» }. */
export function nextTrainingDayAfterToday(now: Date, trainingDays: readonly number[] | null, daysPerWeek: number): { day: number; label: string } | null {
  const days = trainingDays && trainingDays.length ? trainingDays : (DEFAULT_DAYS[daysPerWeek] ?? DEFAULT_DAYS[2]!);
  const t = weekdayOfDate(now);
  const k = [1, 2, 3, 4, 5, 6, 7].find((n) => days.includes((t + n) % 7));
  return k === undefined ? null : { day: (t + k) % 7, label: k === 1 ? "mañana" : `el ${WEEK_LOWER[(t + k) % 7]}` };
}

// ---------------------------------------------------------------------------------------------------------------------
// Nombre del día por foco y duración real
// ---------------------------------------------------------------------------------------------------------------------

type Muscle = "piernas y glúteo" | "pecho" | "espalda" | "hombros" | "brazos" | "abdomen";
const ORDER: Muscle[] = ["piernas y glúteo", "pecho", "espalda", "hombros", "brazos", "abdomen"];
/** Qué músculos trabaja de verdad cada ejercicio (el «patrón» no basta: el press de hombro es de empuje pero trabaja hombros). */
const MUSCLES: Record<string, Muscle[]> = {
  "AHU-E01": ["piernas y glúteo"], "AHU-E02": ["piernas y glúteo"], "AHU-E03": ["piernas y glúteo"], "AHU-E04": ["pecho"], "AHU-E05": ["pecho"], "AHU-E06": ["espalda"],
  "AHU-E07": ["espalda"], "AHU-E08": ["hombros"], "AHU-E09": ["piernas y glúteo"], "AHU-E10": ["brazos"], "AHU-E11": ["brazos"], "AHU-E12": ["piernas y glúteo"],
  "AHU-E13": ["espalda"], "AHU-E14": ["espalda"], "AHU-E15": ["pecho"], "AHU-E16": ["pecho"], "AHU-E17": ["piernas y glúteo"], "AHU-E18": ["piernas y glúteo"],
  "AHU-E27": ["espalda"], "AHU-E28": ["espalda"], "AHU-E20": ["piernas y glúteo"], "AHU-E21": ["piernas y glúteo"], "AHU-E22": ["hombros"], "AHU-E23": ["pecho", "brazos"], "AHU-E24": ["piernas y glúteo"],
  "AHU-E25": ["abdomen"], "AHU-E26": ["espalda"],
};
const BY_PATTERN: Record<string, Muscle[]> = { knee: ["piernas y glúteo"], hip: ["piernas y glúteo"], calf: ["piernas y glúteo"], push: ["pecho"], pull: ["espalda"], shoulder: ["hombros"], arms: ["brazos"], core: ["abdomen"] };
const listEs = (xs: string[]) => (xs.length <= 1 ? xs.join("") : `${xs.slice(0, -1).join(", ")} y ${xs.at(-1)}`);

export interface DayItem { id: string; dose: { sets: number; repMin: number; repMax: number }; restSeconds: readonly [number, number] }

/**
 * Duración estimada de una sesión: transición entre ejercicios (1 min), el trabajo de cada serie (≈ 3,5 s por repetición)
 * y el descanso medio tras cada serie. Redondeada a 5 minutos (mínimo 10) y dicha como «unos N min».
 */
export function sessionMinutes(items: readonly DayItem[]): number {
  let s = 0;
  for (const e of items) {
    const reps = (e.dose.repMin + e.dose.repMax) / 2; const rest = (e.restSeconds[0] + e.restSeconds[1]) / 2;
    s += 60 + e.dose.sets * (reps * 3.5 + rest);
  }
  return Math.max(10, Math.round(s / 60 / 5) * 5);
}

/** Nombre simple del día y los músculos que de verdad trabaja esa sesión (sale de los ejercicios, no de una etiqueta fija). */
export function dayName(items: readonly DayItem[]): { title: string; sub: string; minutes: number; focus: "pierna" | "torso" | "cuerpo completo" } {
  const set = new Set<Muscle>();
  for (const e of items) for (const m of MUSCLES[e.id] ?? BY_PATTERN[byId(e.id)?.pattern ?? ""] ?? []) set.add(m);
  const muscles = ORDER.filter((m) => set.has(m));
  const low = set.has("piernas y glúteo"); const up = ["pecho", "espalda", "hombros", "brazos"].some((m) => set.has(m as Muscle));
  const n = `${items.length} ejercicio${items.length === 1 ? "" : "s"}`;
  const sub = `${listEs(muscles).replace(/^./, (c) => c.toUpperCase())} · ${n}`;
  const minutes = sessionMinutes(items);
  if (low && !up) return { title: "Día de pierna", sub, minutes, focus: "pierna" };
  if (up && !low) return { title: "Día de torso", sub, minutes, focus: "torso" };
  return { title: "Día de cuerpo completo", sub, minutes, focus: "cuerpo completo" };
}
/** «Día de pierna · unos 20 min»: el nombre por foco con la duración estimada. */
export const dayTitleWithTime = (items: readonly DayItem[]): string => { const d = dayName(items); return `${d.title} · unos ${d.minutes} min`; };

// ---------------------------------------------------------------------------------------------------------------------
// La línea del día (una sola, sin nombre: el nombre va una vez en el saludo)
// ---------------------------------------------------------------------------------------------------------------------

export interface LineFacts {
  /** La sesión que toca hoy (o la próxima), ya armada por el motor; `null` si no hay plan. */
  today: readonly DayItem[] | null;
  /** La sesión del siguiente día de entreno (si es otra), y cuándo es. */
  next: { label: string; items: readonly DayItem[] } | null;
  /** La versión corta (la de regreso) de la sesión que toca; el motor la recorta. */
  short?: readonly DayItem[] | null;
}

const lower = (t: string) => t.replace(/^D/, "d");

export function nextLine(p: Primary, f: LineFacts): string {
  const here = f.today && f.today.length ? dayName(f.today) : null;
  const then = f.next && f.next.items.length ? `${f.next.label[0]!.toUpperCase()}${f.next.label.slice(1)} toca ${dayName(f.next.items).focus}, unos ${dayName(f.next.items).minutes} min.` : "";
  switch (p.kind) {
    case "comeback": {
      const mins = f.short && f.short.length ? dayName(f.short).minutes : 10;
      return here ? `Hoy, tu primer paso es este: ${mins} minutos del ${lower(here.title)}. Nada más.` : `Hoy, tu primer paso es este: ${mins} minutos de entrenamiento. Nada más.`;
    }
    case "resume": return "Tu sesión sigue abierta. Puedes retomarla donde la dejaste.";
    case "train": return here ? `Hoy toca ${here.focus}, unos ${here.minutes} min.` : "Hoy toca entrenar.";
    case "trained": return then ? `Hoy ya entrenaste. ${then}` : "Hoy ya entrenaste.";
    case "meal_guide": return then ? `Hoy no entrenas. ${then}` : "Hoy no entrenas.";
    case "review": return "Hoy no entrenas. Es un buen momento para mirar tu semana.";
    case "rest": return then ? `Hoy descansas. ${then}` : "Hoy descansas.";
    case "plan_pending": return p.to === "/propuesta" ? "Elige tus días y empieza." : "Me faltan unas respuestas para armar tu plan.";
    case "protected": return "";
  }
}

// ---------------------------------------------------------------------------------------------------------------------
// Saludo del coach: variado (no repite el último) y con memoria (una sola pregunta, en este orden)
// ---------------------------------------------------------------------------------------------------------------------

export interface GreetingMemory {
  /** Molestia sin cerrar: nombre del ejercicio que la causó. */
  painExercise?: string | null;
  /** Última sesión realizada hace 0–2 días. */
  lastSession?: { dayName: string; focus: string } | null;
  /** Días desde el último registro (≥ 3 = regreso). */
  absentDays?: number | null;
  /** Foco del día de regreso. */
  returnFocus?: string | null;
}
export const GREETING_BANK: readonly { id: string; text: (name: string | null) => string }[] = [
  { id: "g1", text: (n) => (n ? `Hola, ${n}.` : "Hola.") },
  { id: "g2", text: (n) => (n ? `${n}, qué bueno que pasas por aquí.` : "Qué bueno que pasas por aquí.") },
  { id: "g3", text: (n) => (n ? `Aquí estoy, ${n}.` : "Aquí estoy.") },
  { id: "g4", text: (n) => (n ? `${n}, cuéntame.` : "Cuéntame.") },
  { id: "g5", text: (n) => (n ? `¿Cómo vas, ${n}?` : "¿Cómo vas?") },
  { id: "g6", text: (n) => (n ? `Dime, ${n}.` : "Dime.") },
  { id: "g7", text: (n) => (n ? `${n}, te escucho.` : "Te escucho.") },
  { id: "g8", text: (n) => (n ? `Buen momento para hablar, ${n}.` : "Buen momento para hablar.") },
];
const hash = (s: string): number => { let h = 0x811c9dc5; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 0x01000193) >>> 0; } return h; };

/** Elige el saludo de forma determinista según `seed` y nunca repite el anterior (`lastId`). */
export function pickGreeting(seed: string, lastId: string | null): { id: string; text: (name: string | null) => string } {
  let i = hash(seed) % GREETING_BANK.length;
  if (GREETING_BANK[i]!.id === lastId) i = (i + 1) % GREETING_BANK.length;
  return GREETING_BANK[i]!;
}

/** Una sola pregunta, si hay algo abierto: molestia → última sesión → regreso. Nada de «te extrañamos» ni de contar días. */
export function greetingQuestion(m: GreetingMemory): string | null {
  if (m.painExercise) return `¿Cómo sigue la molestia que anotaste con «${m.painExercise}»?`;
  if (m.lastSession) return `¿Cómo te sentiste después del ${m.lastSession.focus} de ${m.lastSession.dayName}?`;
  if (m.absentDays !== null && m.absentDays !== undefined && m.absentDays >= 3 && m.returnFocus) return `Cuando quieras, hoy son 10 minutos del día de ${m.returnFocus}.`;
  return null;
}
