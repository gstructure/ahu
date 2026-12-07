import { EXERCISES, byId } from "@ahu/content";
import { FLAGS, STAGE_ORDER, isAssignable, type Assessment, type Dose, type ExerciseCard, type Stage } from "@ahu/shared";
import { screen, type ScreeningResult } from "./screening";

export const SELECTION_VERSION = "selection-3";

export interface PlannedExercise {
  id: string;
  version: number;
  name: string;
  stage: Stage;
  dose: Dose;
  restSeconds: readonly [number, number];
  /** Código de decisión: por qué este ejercicio (el texto lo genera una plantilla). */
  reason: string;
  /** Dominada asistida: si la persona confirma que ya las hace sin asistencia, desde la siguiente sesión pasa a esta ficha. */
  upgradeTo?: string;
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
      cardioKind: "walk" | "bike" | "intervals" | "none";
      /** Estilo vigente (puede diferir del pedido si no es elegible). */
      trainingStyle: "full_body" | "upper_lower" | "split";
      startStage: Stage;
      /** Semana de Base (0 = primera) usada para rotar complementos. */
      week: number;
      /** Zona con molestia que el plan evita (solo si la persona marcó una molestia muscular). */
      painArea?: NonNullable<Assessment["painArea"]>;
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
  /** Semana de Base (0 = primera): rota un complemento equivalente por semana. */
  week?: number;
}

type Slot = string[]; // opciones en orden de preferencia
interface Day { core: Slot[]; extras: Slot[]; accessories: Slot[] }
type Place3 = "gym" | "home_dumbbells" | "home_none";

/** Principiante (A0/A1): A y B son distintas; ningún sexo cambia los ejercicios. */
const SLOTS: Record<Place3, Record<SessionLetter, Day>> = {
  gym: {
    A: { core: [["AHU-E01", "AHU-E03"], ["AHU-E04", "AHU-E05"], ["AHU-E13", "AHU-E06", "AHU-E07"]], extras: [["AHU-E09"], ["AHU-E10", "AHU-E11"]], accessories: [["AHU-E15", "AHU-E23"], ["AHU-E24"]] },
    B: { core: [["AHU-E02", "AHU-E20", "AHU-E03"], ["AHU-E08", "AHU-E05"], ["AHU-E07", "AHU-E06"]], extras: [["AHU-E09"], ["AHU-E11", "AHU-E10"]], accessories: [["AHU-E14", "AHU-E13"], ["AHU-E18", "AHU-E25"]] },
  },
  home_dumbbells: {
    A: { core: [["AHU-E01", "AHU-E12"], ["AHU-E04", "AHU-E05"], ["AHU-E07"]], extras: [["AHU-E09"], ["AHU-E10"]], accessories: [["AHU-E16", "AHU-E23"], ["AHU-E24", "AHU-E21"]] },
    B: { core: [["AHU-E20", "AHU-E18"], ["AHU-E08", "AHU-E05"], ["AHU-E07", "AHU-E28"]], extras: [["AHU-E09"], ["AHU-E10"]], accessories: [["AHU-E17", "AHU-E12"], ["AHU-E16", "AHU-E25"]] },
  },
  home_none: {
    A: { core: [["AHU-E17", "AHU-E12"], ["AHU-E16"], ["AHU-E27", "AHU-E28", "AHU-E26"]], extras: [["AHU-E09"], ["AHU-E18"]], accessories: [["AHU-E21"], ["AHU-E25"]] },
    B: { core: [["AHU-E18"], ["AHU-E16"], ["AHU-E27", "AHU-E28", "AHU-E26"]], extras: [["AHU-E09"], ["AHU-E21"]], accessories: [["AHU-E17", "AHU-E12"], ["AHU-E25"]] },
  },
};

/**
 * Intermedio (I1): split real. Día A = pierna y core; día B = torso (pecho, espalda, hombros y brazos).
 * Núcleo 3×8–10, complementos 3×10–12. En gimnasio nunca hay peso corporal de relleno (las dominadas sin asistencia
 * y los fondos solo entran si la persona dijo que ya los hace; si no, versión asistida o press cerrado).
 * Con 4 días el orden alterna A/B/A/B: nunca hay dos días de torso seguidos.
 */
const SLOTS_I1: Partial<Record<Place3, Record<SessionLetter, Day>>> = {
  gym: {
    A: { core: [["AHU-E01", "AHU-E03"], ["AHU-E20", "AHU-E03"], ["AHU-E24"]], extras: [["AHU-E09"], ["AHU-E25"]], accessories: [] },
    B: { core: [["AHU-E04", "AHU-E05"], ["AHU-E14", "AHU-E13", "AHU-E06"], ["AHU-E08"]], extras: [["AHU-E07"], ["AHU-E22"], ["AHU-E10"]], accessories: [["AHU-E11", "AHU-E10"], ["AHU-E15", "AHU-E23"]] },
  },
  home_dumbbells: {
    A: { core: [["AHU-E01", "AHU-E12"], ["AHU-E20"], ["AHU-E24", "AHU-E21"]], extras: [["AHU-E09"], ["AHU-E25"], ["AHU-E18"]], accessories: [] },
    B: { core: [["AHU-E04", "AHU-E05"], ["AHU-E07", "AHU-E28"], ["AHU-E08"]], extras: [["AHU-E22"], ["AHU-E10"], ["AHU-E23"]], accessories: [["AHU-E16"]] },
  },
};

/** Torso y pierna: día A piernas, día B torso. */
const SLOTS_UL: Partial<Record<Place3, Record<SessionLetter, Day>>> = {
  gym: {
    A: { core: [["AHU-E01", "AHU-E03"], ["AHU-E20", "AHU-E03"], ["AHU-E24", "AHU-E12"]], extras: [["AHU-E09"], ["AHU-E25"]], accessories: [["AHU-E18"]] },
    B: { core: [["AHU-E04", "AHU-E05"], ["AHU-E14", "AHU-E13", "AHU-E06"], ["AHU-E08", "AHU-E22"]], extras: [["AHU-E07"], ["AHU-E10", "AHU-E11"]], accessories: [["AHU-E23", "AHU-E15"]] },
  },
  home_dumbbells: {
    A: { core: [["AHU-E01", "AHU-E12"], ["AHU-E20", "AHU-E18"], ["AHU-E24", "AHU-E21"]], extras: [["AHU-E09"], ["AHU-E25"]], accessories: [["AHU-E17"]] },
    B: { core: [["AHU-E04", "AHU-E05"], ["AHU-E07", "AHU-E28"], ["AHU-E08", "AHU-E22"]], extras: [["AHU-E07", "AHU-E10"], ["AHU-E23"]], accessories: [["AHU-E16"]] },
  },
};

/** «Fondos, dominadas, remo bajo mesa y peso muerto quedan fuera de A0 y del retorno hasta su revisión» (PRODUCTO.md, principio 8). */
const RISKY_FOR_A0 = new Set(["AHU-E02", "AHU-E14", "AHU-E15", "AHU-E20", "AHU-E27"]);
/** Sin asistencia o con el propio peso suspendido: solo si la persona dice que ya lo hace (y desde A1). */
const NEEDS_CONFIRMATION: Record<string, string> = { "AHU-E14": "AHU-E14", "AHU-E15": "AHU-E15" };
const UNASSISTED_FALLBACK: Record<string, string> = { "AHU-E13": "AHU-E14" };
const rank = (s: Stage) => STAGE_ORDER.indexOf(s);

/** Etapa de partida según lo que la persona cuenta (nunca A0 por defecto para quien ya entrena). */
export function startStage(level: Assessment["experienceLevel"]): Stage {
  return level === "active_6m_plus" ? (FLAGS.intermediateLevel ? "I1" : "A1") : level === "active_lt6m" ? "A1" : "A0";
}

/** Accesorio elegido en «¿Qué te gustaría reforzar?»: entra a la rotación. No depende del sexo. */
const REINFORCE_SLOT: Record<string, Slot> = { glute: ["AHU-E18"], arms: ["AHU-E10", "AHU-E11"], shoulders: ["AHU-E22"], core: ["AHU-E25"] };

/** Patrones de movimiento que cargan cada zona con molestia: el plan los evita (criterio conservador, pendiente de revisión R-01). */
export const PAIN_AVOID: Record<string, readonly string[]> = {
  foot_ankle: ["knee", "calf"], knee: ["knee"], hip: ["hip", "knee"], low_back: ["hip", "pull"],
  shoulder: ["push", "shoulder", "pull"], elbow_wrist: ["push", "arms", "pull"], neck_upper_back: ["shoulder", "pull"],
};
const painAvoided = (a: Assessment): ReadonlySet<string> => new Set(a.currentPain === "yes" && a.painKind === "soreness" && a.painArea ? PAIN_AVOID[a.painArea] ?? [] : []);

function eligible(slot: Slot, a: Assessment, allowDemo: boolean, textOnly: boolean | undefined, start: Stage, stageFor: (id: string) => Stage, used: ReadonlySet<string>): ExerciseCard[] {
  const out: ExerciseCard[] = [];
  for (const id of slot) {
    const c = byId(id);
    if (!c || !isAssignable(c, { allowDemo, ...(textOnly !== undefined ? { textOnly } : {}) })) continue;
    if (painAvoided(a).has(c.pattern)) continue; // zona con molestia: se evita, no se bloquea el plan
    if (a.excludedExerciseIds.includes(id)) continue; // preferencia: sustituye, no bloquea
    if (used.has(id)) continue;
    if (!c.requires.every((r) => a.equipment.includes(r))) continue;
    if (RISKY_FOR_A0.has(id) && rank(stageFor(id)) < rank("A1") && rank(start) < rank("A1")) continue;
    const need = NEEDS_CONFIRMATION[id];
    if (need && (!a.knownMovements.includes(need) || rank(start) < rank("A1"))) continue;
    // Trap bar: solo con conocimiento declarado del movimiento (no por talla; T11).
    if (id === "AHU-E02" && !a.knownMovements.includes("AHU-E02")) continue;
    out.push(c);
  }
  return out;
}

function toPlanned(c: ExerciseCard, stage: Stage, reason: string, a: Assessment, start: Stage): PlannedExercise {
  const up = UNASSISTED_FALLBACK[c.id];
  // Dominada asistida: se ofrece confirmar «ya las hago sin asistencia» (se aplica desde la siguiente sesión).
  const upgrade = up && rank(start) >= rank("A1") && !a.knownMovements.includes(up) ? { upgradeTo: up } : {};
  return { id: c.id, version: c.version, name: c.name, stage, dose: c.doses[stage], restSeconds: c.restSeconds, reason, ...upgrade };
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
  const start = startStage(a.experienceLevel);
  // Estilo de entrenamiento (decisión «¿Cómo quieres entrenar?»). Sin elección: intermedio → split; el resto, cuerpo completo.
  // Torso y pierna y split piden 3 o más días y base (A1+); si no se cumple, cuerpo completo.
  const wanted = a.trainingStyle ?? (start === "I1" ? "split" : "full_body");
  const styleOk = wanted === "full_body" || ((a.daysPerWeek ?? 2) >= 3 && rank(start) >= rank("A1") && place !== "home_none");
  const style = styleOk ? wanted : "full_body";
  const table = (style === "split" ? SLOTS_I1[place] : style === "upper_lower" ? SLOTS_UL[place] : undefined) ?? SLOTS[place];
  const minutes = (a.minutes ?? 30) as 20 | 30 | 45 | 60;
  const budget = { ...BUDGET[minutes] };
  const cleared = a.concerningSymptoms === "no" && a.knownConditionOrProfessionalRestriction === "no";
  const cardioKind: "walk" | "bike" | "intervals" | "none" = a.cardio === "none" ? "none" : a.cardio === "intervals" && !(rank(start) >= rank("A1") && cleared) ? "walk" : (a.cardio ?? "walk");
  if (cardioKind === "none") budget.cardioMinutes = 0;
  if (start === "I1" && minutes >= 45) budget.extras = 3; // el split intermedio lleva tres complementos
  const week = Math.max(0, Math.floor(opts.week ?? 0));
  const stageFor = (id: string): Stage => opts.stageByExercise?.[id] ?? start;
  const reinforce = a.reinforce && a.reinforce !== "none" ? REINFORCE_SLOT[a.reinforce] : undefined;
  if (reinforce && minutes >= 30) budget.extras += 1;
  const sessions = { A: [] as PlannedExercise[], B: [] as PlannedExercise[] };
  const minimal = { A: [] as PlannedExercise[], B: [] as PlannedExercise[] };

  for (const letter of ["A", "B"] as const) {
    const def = table[letter];
    const used = new Set<string>();
    const add = (slot: Slot, isCore: boolean, rotate: boolean): boolean => {
      const opts2 = eligible(slot, a, allowDemo, opts.textOnly, start, stageFor, used);
      if (!opts2.length) return false;
      // Rotación semanal: en complementos y accesorios, cada semana de Base toma la siguiente opción equivalente del mismo slot.
      const c = opts2[rotate ? week % opts2.length : 0]!;
      used.add(c.id);
      const ex = toPlanned(c, stageFor(c.id), `SLOT_${letter}_${c.pattern.toUpperCase()}`, a, start);
      sessions[letter].push(ex);
      if (isCore && minimal[letter].length < 2) minimal[letter].push({ ...ex, dose: { ...ex.dose, sets: 1 } }); // sesión mínima de 15 min
      return true;
    };
    const avoided = painAvoided(a);
    // Un movimiento base cuya zona tiene molestia se omite (la sesión lleva menos ejercicios); no se retiene el plan por eso.
    for (const slot of def.core) if (!add(slot, true, false)) { if (avoided.size && slot.some((id) => avoided.has(byId(id)?.pattern ?? ""))) continue; return { status: "not_covered", reason: place === "home_none" ? "NO_EQUIPMENT_STRENGTH" : "NO_COMPATIBLE_CORE", screening }; }
    if (!sessions[letter].length) return { status: "not_covered", reason: "NO_COMPATIBLE_CORE", screening };
    const extras = reinforce && minutes >= 30 ? [reinforce, ...def.extras] : def.extras;
    let n = 0; for (const slot of extras) { if (n >= budget.extras) break; if (add(slot, false, true)) n++; }
    n = 0; for (const slot of def.accessories) { if (n >= budget.accessories) break; if (add(slot, false, true)) n++; }
  }

  const calendarPattern: SessionLetter[] = a.daysPerWeek === 4 ? ["A", "B", "A", "B"] : a.daysPerWeek === 3 ? ["A", "B", "A"] : ["A", "B"];
  return { status: "proposed", screening, sessions, minimalSessions: minimal, cardioMinutes: budget.cardioMinutes, cardioKind, trainingStyle: style, startStage: start, calendarPattern, week, version: SELECTION_VERSION, ...(painAvoided(a).size && a.painArea ? { painArea: a.painArea } : {}) };
}

/**
 * «Cambiar ejercicio»: hasta dos equivalentes del mismo patrón de movimiento que la persona puede hacer con su equipo
 * (o el de casa), que no están ya en la sesión. Mismas reglas de seguridad que el plan (nada de dominadas sin confirmar, etc.).
 * Solo cambia el ejercicio de hoy; el plan no se toca.
 */
export function swapOptions(a: Assessment, currentId: string, inSession: readonly string[], opts: { allowDemo?: boolean; textOnly?: boolean; stage?: Stage } = {}): ExerciseCard[] {
  const cur = byId(currentId);
  if (!cur) return [];
  const start = startStage(a.experienceLevel);
  const slot = EXERCISES.filter((e) => e.pattern === cur.pattern && e.id !== currentId).map((e) => e.id);
  const taken = new Set(inSession);
  return eligible(slot, a, opts.allowDemo ?? false, opts.textOnly, start, () => opts.stage ?? start, taken).slice(0, 2);
}

export { EXERCISES };
