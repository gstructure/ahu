import { z } from "zod";

/**
 * Capa conductual (encargo v6, bloque 5): el motor observa y el coach describe.
 * Ocho eventos de conducta con contexto cerrado: sin texto libre, sin emociones y sin salud.
 */
export const BEHAVIOR_KINDS = ["return", "short_or_home", "rest", "off_plan_plate", "plate_edit", "partial_session", "over_commit", "repeat_question"] as const;
export const BehaviorKind = z.enum(BEHAVIOR_KINDS);
export type BehaviorKind = z.infer<typeof BehaviorKind>;

/** Eventos de comida: no se registran bajo protección (D10). */
export const FOOD_BEHAVIORS: readonly BehaviorKind[] = ["off_plan_plate", "plate_edit"];

/** Motivo de lista cerrada (las opciones de «Qué hubo antes» de la revisión del domingo y las variantes de la sesión). */
export const BEHAVIOR_REASONS = ["salio_tarde", "cansancio", "plan_social", "comio_fuera", "sin_gimnasio", "otra", "corta", "casa"] as const;
export const BehaviorReason = z.enum(BEHAVIOR_REASONS);
export type BehaviorReason = z.infer<typeof BehaviorReason>;

export const DAYPARTS = ["manana", "tarde", "noche"] as const;
export type Daypart = (typeof DAYPARTS)[number];
export const daypartOf = (hour: number): Daypart => (hour < 12 ? "manana" : hour < 18 ? "tarde" : "noche");

/** «¿Cuándo se te suele caer el plan?»: el primer antecedente que la persona cuenta en el onboarding. */
export const PLAN_BREAKS = ["salgo_tarde", "fines_de_semana", "como_fuera", "sin_resultados", "me_salto_un_dia"] as const;
export const PlanBreaks = z.enum(PLAN_BREAKS);
export type PlanBreaks = z.infer<typeof PlanBreaks>;
export const PLAN_BREAKS_LABEL: Record<PlanBreaks, string> = {
  salgo_tarde: "Salgo tarde del trabajo", fines_de_semana: "Los fines de semana", como_fuera: "Cuando como fuera",
  sin_resultados: "Cuando no veo resultados", me_salto_un_dia: "Cuando me salto un día, dejo todo",
};

/** «Qué cambias»: el experimento de la semana, elegido por la persona de una lista cerrada. Textos pendientes de la voz del fundador. */
export const EXPERIMENTS = ["version_corta", "mover_dia", "dejar_listo", "plato_antes", "dia_menos"] as const;
export const Experiment = z.enum(EXPERIMENTS);
export type Experiment = z.infer<typeof Experiment>;
export const EXPERIMENT_LABEL: Record<Experiment, string> = {
  version_corta: "Si salgo tarde, hago la versión corta",
  mover_dia: "Mover un día de entreno a uno que sí me quede",
  dejar_listo: "Dejar la comida decidida desde la mañana",
  plato_antes: "Armar el plato antes de servirme",
  dia_menos: "Un día de entreno menos esta semana",
};
export const EXPERIMENT_RESULTS = ["si", "no", "a_medias"] as const;
export type ExperimentResult = (typeof EXPERIMENT_RESULTS)[number];
