import { z } from "zod";
import { schema, type Db } from "./db.ts";

/**
 * Telemetría de producto (Doc 05 §10). Lista CERRADA de eventos y de campos:
 *  - solo enumeraciones; nunca texto libre, medidas, síntomas ni motivos sensibles;
 *  - nada del estado de protección entra aquí (tiene su propio registro privado);
 *  - la ruta de cribado E3/E4/E5 revela salud, así que solo se exporta una categoría gruesa;
 *  - se deduplica por usuario + clave de evento.
 */
export const EVENT_SCHEMAS = {
  splash_viewed: z.object({}).strict(),
  onboarding_step_completed: z.object({ step: z.enum(["cuentame", "historia", "contexto", "semana", "antes"]) }).strict(),
  plan_viewed: z.object({}).strict(),
  missing_item: z.object({ name_normalized: z.string().regex(/^[a-z0-9ñ ]{2,40}$/) }).strict(),
  first_week_seen: z.object({}).strict(),
  base_celebrated: z.object({}).strict(),
  // App instalable (bloque 9): conteos agregados, sin datos personales.
  install_prompt_shown: z.object({}).strict(),
  install_accepted: z.object({}).strict(),
  app_opened_standalone: z.object({}).strict(),
  coach_first_message: z.object({}).strict(),
  onboarding_completed: z.object({}).strict(),
  assessment_started: z.object({}).strict(),
  plan_proposed: z.object({ outcome: z.enum(["proposed", "pending_info", "not_available"]) }).strict(),
  plan_accepted: z.object({}).strict(),
  session_started: z.object({ letter: z.enum(["A", "B"]) }).strict(),
  session_closed: z.object({ status: z.enum(["completed", "partial", "not_done"]) }).strict(),
  change_accepted: z.object({ kind: z.enum(["stage", "load"]) }).strict(),
  coach_proposal_accepted: z.object({ kind: z.enum(["change_availability", "save_agreement"]) }).strict(),
  plate_saved: z.object({}).strict(),
  micro_reframe_viewed: z.object({}).strict(),
  goal_created: z.object({ metric: z.enum(["weight"]) }).strict(),
  goal_choice: z.object({ kind: z.enum(["baja", "mantener", "fuerza"]) }).strict(),
  milestone_reached: z.object({ index: z.number().int().min(1).max(9) }).strict(),
  issue_reported: z.object({ category: z.enum(["login", "not_loading", "text_unclear", "number_wrong", "uncomfortable", "other"]) }).strict(),
  review_completed: z.object({ short: z.boolean() }).strict(),
  offer_eligible: z.object({ origin: z.enum(["A", "B"]) }).strict(),
  card_seen: z.object({ id: z.string().regex(/^(?:dec|myth)_[a-z_]+$/) }).strict(),
  decision_made: z.object({ id: z.string().regex(/^dec_[a-z_]+$/), option: z.string().regex(/^[a-z_]+$/) }).strict(),
  return_ack: z.object({}).strict(),
  comeback_viewed: z.object({}).strict(),
  life_event: z.object({ type: z.enum(["tarde", "sin_gym", "calle", "social", "sin_ganas", "descanso"]) }).strict(),
  price_survey_answered: z.object({ skipped: z.boolean() }).strict(),
  offer_viewed: z.object({ price: z.enum(["4.99", "9.99", "14.99"]).optional() }).strict(),
  offer_interest_clicked: z.object({ price: z.enum(["4.99", "9.99", "14.99"]).optional() }).strict(),
  offer_dismissed: z.object({ reason: z.enum(["price", "not_now", "unclear", "other"]).optional() }).strict(),
  // El relevo del coach falló y ese turno lo contestó el coach de muestra. Solo el código del fallo; nada del mensaje.
  coach_relay_failed: z.object({ code: z.enum(["timeout", "network", "http_4xx", "http_5xx", "empty", "other"]) }).strict(),
  coach_proposal_failed: z.object({ reason: z.enum(["stale", "not_applicable"]) }).strict(),
} as const;
export type EventName = keyof typeof EVENT_SCHEMAS;

/** Categoría gruesa: no distingue síntomas/condiciones (E3/E4) de límites de catálogo. */
export function planOutcome(status: string, route: string): "proposed" | "pending_info" | "not_available" {
  if (status === "proposed") return "proposed";
  return route === "E2" && status === "held" ? "pending_info" : "not_available";
}

export async function track<N extends EventName>(db: Db, userId: string, name: N, props: z.input<(typeof EVENT_SCHEMAS)[N]>, dedupeKey?: string): Promise<void> {
  const clean = EVENT_SCHEMAS[name].parse(props); // un campo no permitido es un error de programación: falla fuerte
  try {
    await db.insert(schema.events).values({ userId, name, props: clean, dedupeKey: dedupeKey ?? null }).onConflictDoNothing();
  } catch {
    // La telemetría nunca debe romper el producto.
  }
}
