import { z } from "zod";
import { FLAGS } from "./flags";
import { PlanBreaks } from "./behavior";

/** Tri-estado: "no sé" y omitido NUNCA se convierten en "no" (Doc 05 §5). */
export const TriState = z.enum(["yes", "no", "unknown", "skipped"]);
export type TriState = z.infer<typeof TriState>;

export const Place = z.enum(["gym", "home_dumbbells", "home_none"]);
export type Place = z.infer<typeof Place>;

export const Equipment = z.enum([
  "dumbbells", "adjustable_bench", "stable_support", "firm_chair", "cable_pulley",
  "leg_press", "trap_bar", "seat_with_back", "calf_step", "floor_space",
  "pullup_bar", "dip_bars", "assisted_pullup", "firm_door",
]);
export type Equipment = z.infer<typeof Equipment>;

export const ExperienceHistory = z.enum([
  "none", "returning_stable", "returning_unverified", "recent_continuous",
]);
export type ExperienceHistory = z.infer<typeof ExperienceHistory>;

/** Evaluación (Doc 03 Q01–Q15, reducida a lo que cambia una decisión). Campos ausentes = pendientes. */
/** Onboarding v2 (encargo §5.2): lo que la persona cuenta conversando. Las preguntas de salud viven en los campos de abajo. */
export const Sex = z.enum(["female", "male"]);
export type Sex = z.infer<typeof Sex>;
export const PriorAttempts = z.enum(["many", "once", "first_time"]);
export type PriorAttempts = z.infer<typeof PriorAttempts>;
export const PriorFailureReason = z.enum(["no_time", "too_strict", "bored", "injured", "no_results", "other"]);
export type PriorFailureReason = z.infer<typeof PriorFailureReason>;
export const ExperienceLevel = z.enum(["never", "returning", "active_lt6m", "active_6m_plus"]);
export type ExperienceLevel = z.infer<typeof ExperienceLevel>;

export const AssessmentSchema = z.object({
  name: z.string().trim().min(1).max(40).optional(),
  sex: Sex.optional(),
  priorAttempts: PriorAttempts.optional(),
  /** «¿Cuándo se te suele caer el plan?»: el primer antecedente (lista cerrada). */
  planBreaksWhen: PlanBreaks.optional(),
  priorFailureReasons: z.array(PriorFailureReason).max(6).optional(),
  experienceLevel: ExperienceLevel.optional(),
  weightKg: z.number().min(25).max(300).optional(),                      // punto de partida (opcional)
  waistCm: z.number().min(40).max(200).optional(),
  ageYears: z.number().int().min(0).max(120).optional(),                 // Q01
  pregnancyOrPostpartum: TriState.optional(),                            // Q03
  concerningSymptoms: TriState.optional(),                               // Q06
  acuteSymptomsNow: z.boolean().optional(),                              // E4: peligro inmediato
  knownConditionOrProfessionalRestriction: TriState.optional(),          // Q07/Q10
  currentPain: TriState.optional(),                                      // Q08
  pastInjuryStatus: z.enum(["none", "resolved", "active", "unknown"]).optional(), // Q09
  /** Si hay dolor ahora: dónde (zona) y de qué tipo. Solo una molestia muscular, con zona, deja armar el plan evitando esa zona. */
  painArea: z.enum(["foot_ankle", "knee", "hip", "low_back", "shoulder", "elbow_wrist", "neck_upper_back", "other"]).optional(),
  painKind: z.enum(["soreness", "joint_or_sharp", "diagnosed"]).optional(),
  experience: ExperienceHistory.optional(),                              // Q04/Q05
  knownMovements: z.array(z.string()).default([]),
  place: Place.optional(),
  equipment: z.array(Equipment).default([]),                             // Q11
  daysPerWeek: z.union([z.literal(2), z.literal(3), z.literal(4)]).optional(), // Q12
  minutes: z.union([z.literal(20), z.literal(30), z.literal(45), z.literal(60)]).optional(),
  whoCooks: z.enum(["me", "other", "shared", "buy_out"]).optional(),     // contexto del onboarding (no cambia el plan de fuerza)
  excludedExerciseIds: z.array(z.string()).default([]),
  /** Estatura (cm), opcional: la piden la meta con hitos y el conteo de calorías. */
  heightCm: z.number().min(120).max(220).optional(),
  /** «¿Qué te gustaría reforzar?»: entra a la rotación de accesorios; no depende del sexo. */
  reinforce: z.enum(["glute", "arms", "shoulders", "core", "none"]).optional(),
  /** Decisiones del pilar «Aprender para elegir» (cada una cambia la app en el momento). */
  foodMode: z.enum(["mano", "plato", "calorias", "macros"]).optional(),
  /** El servidor pasó la comida a «mano» porque las preguntas de salud del onboarding dieron señal (no se dice como castigo). */
  foodModeForced: z.boolean().optional(),
  /** «Tengo enfermedad de los riñones o uso insulina» (v8.1): la proteína del conteo no pasa de 0,8 g/kg y se muestra la línea de cuidado. */
  renalOrInsulin: z.boolean().optional(),
  /** «¿Cómo es tu trabajo?»: la usa el conteo de calorías (sentado / de pie / físico). */
  workType: z.enum(["sentado", "de_pie", "fisico"]).optional(),
  foodStyle: z.enum(["tradicional", "menos_carbo", "vegetariana", "ayuno", "keto"]).optional(),
  trainingStyle: z.enum(["full_body", "upper_lower", "split"]).optional(),
  cardio: z.enum(["walk", "bike", "intervals", "none"]).optional(),
  /** «¿Qué probaste antes?»: métodos (no es texto libre). */
  triedMethods: z.array(z.enum(["calorias", "keto", "ayuno", "batidos", "rutinas_internet", "gimnasio_solo", "nada"])).max(7).optional(),
  /** «¿Qué has escuchado que es malo?»: ids de mitos del onboarding. */
  heardBad: z.array(z.enum(["arroz", "fruta", "papa", "pan", "noche", "nada"])).max(6).optional(),                  // Q14 (preferencia ≠ seguridad)
});
export type Assessment = z.infer<typeof AssessmentSchema>;

export const ScreeningRoute = z.enum(["E1", "E2", "E3", "E4", "E5"]);
export type ScreeningRoute = z.infer<typeof ScreeningRoute>;

/** A0 = aprendizaje; A1 = principiante con base; I1 = intermedio. */
export type Stage = "A0" | "A1" | "I1";
export const STAGE_ORDER: readonly Stage[] = ["A0", "A1", "I1"];
export type ContentStatus = "draft" | "reviewed" | "published" | "retired";

export interface Dose {
  sets: number;
  repMin: number;
  repMax: number;
}

export interface ExerciseCard {
  id: string; // AHU-E01…
  version: number;
  name: string;
  pattern: "knee" | "hip" | "push" | "pull" | "calf" | "arms" | "core" | "shoulder";
  /** Equipo que debe estar disponible (todos). */
  requires: Equipment[];
  /** Procedencia (Doc 04 §6): conservar/adaptar/añadir. */
  provenance: string;
  instruction: string;
  stopRule: string;
  doses: Record<Stage, Dose>;
  restSeconds: readonly [number, number];
  contentApproval: "approved_per_doc05_founder_confirmation";
  /** Recursos visuales y preparación específica: Doc 05 §11 pide producirlos aparte. */
  assets: { demo: boolean; prep: boolean };
  status: ContentStatus;
  /** Datos del ejercicio que se muestran durante el descanso (por qué este ejercicio, qué se siente bien hecho, por qué este rango). */
  restTips: string[];
}

/** Una ficha es asignable a usuarios reales solo si está publicada y tiene recursos. */
export function isAssignable(card: ExerciseCard, opts: { allowDemo: boolean; textOnly?: boolean }): boolean {
  if (card.status === "published") return card.assets.demo && card.assets.prep;
  // Contenido aprobado sin recursos visuales: solo con instrucciones escritas y etiqueta de revisión pendiente (bandera).
  return (opts.allowDemo || (opts.textOnly ?? FLAGS.exerciseTextOnly)) && card.status === "reviewed";
}
export * from "./behavior";
export * from "./coach";
export * from "./flags";
export * from "./knowledge";
export * from "./moments";
