import { uniqueIndex, integer, jsonb, pgTable, text, timestamp, uuid } from "drizzle-orm/pg-core";

export const users = pgTable("users", {
  id: uuid("id").primaryKey().defaultRandom(),
  email: text("email").notNull().unique(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});
export const invitations = pgTable("invitations", {
  email: text("email").primaryKey(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  cohort: text("cohort"),
  invitedAt: timestamp("invited_at", { withTimezone: true }).notNull().defaultNow(),
});
export const loginTokens = pgTable("login_tokens", {
  id: uuid("id").primaryKey().defaultRandom(),
  userId: uuid("user_id").notNull(),
  tokenHash: text("token_hash").notNull().unique(),
  expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
  usedAt: timestamp("used_at", { withTimezone: true }),
});
export const authSessions = pgTable("auth_sessions", {
  id: uuid("id").primaryKey().defaultRandom(),
  userId: uuid("user_id").notNull(),
  tokenHash: text("token_hash").notNull().unique(),
  expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
});
export const assessments = pgTable("assessments", {
  id: uuid("id").primaryKey().defaultRandom(),
  userId: uuid("user_id").notNull(),
  version: integer("version").notNull(),
  data: jsonb("data").notNull(),
  hash: text("hash").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});
export const plans = pgTable("plans", {
  id: uuid("id").primaryKey().defaultRandom(),
  userId: uuid("user_id").notNull(),
  assessmentId: uuid("assessment_id").notNull(),
  assessmentHash: text("assessment_hash").notNull(),
  status: text("status").notNull(),
  route: text("route").notNull(),
  selection: jsonb("selection").notNull(),
  rulesVersion: text("rules_version").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  acceptedAt: timestamp("accepted_at", { withTimezone: true }),
  /** Días elegidos para entrenar (0 = lunes); null = reparto por defecto. */
  trainingDays: jsonb("training_days").$type<number[] | null>(),
  supersededAt: timestamp("superseded_at", { withTimezone: true }),
});
export const planAcceptances = pgTable("plan_acceptances", {
  id: uuid("id").primaryKey().defaultRandom(),
  userId: uuid("user_id").notNull(),
  planId: uuid("plan_id").notNull(),
  idempotencyKey: text("idempotency_key").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});
export const consents = pgTable("consents", {
  id: uuid("id").primaryKey().defaultRandom(),
  userId: uuid("user_id").notNull(),
  kind: text("kind").notNull(),
  textVersion: text("text_version").notNull(),
  planId: uuid("plan_id"),
  acceptedAt: timestamp("accepted_at", { withTimezone: true }).notNull().defaultNow(),
  withdrawnAt: timestamp("withdrawn_at", { withTimezone: true }),
});
import { boolean, date, doublePrecision, numeric, smallint } from "drizzle-orm/pg-core";
export const workoutSessions = pgTable("workout_sessions", {
  id: uuid("id").primaryKey().defaultRandom(),
  userId: uuid("user_id").notNull(),
  planId: uuid("plan_id").notNull(),
  letter: text("letter").notNull(),
  status: text("status").notNull(),
  snapshot: jsonb("snapshot").notNull(),
  startedAt: timestamp("started_at", { withTimezone: true }).notNull().defaultNow(),
  closedAt: timestamp("closed_at", { withTimezone: true }),
  durationSeconds: integer("duration_seconds"),
  effort: smallint("effort"),
  difficulty: text("difficulty"),
  discomfort: boolean("discomfort"),
});
export const setLogs = pgTable("set_logs", {
  id: uuid("id").primaryKey().defaultRandom(),
  sessionId: uuid("session_id").notNull(),
  userId: uuid("user_id").notNull(),
  exerciseId: text("exercise_id").notNull(),
  exerciseVersion: integer("exercise_version").notNull(),
  stage: text("stage").notNull(),
  equipmentId: text("equipment_id"),
  setIndex: integer("set_index").notNull(),
  reps: integer("reps"),
  load: doublePrecision("load"),
  unit: text("unit"),
  effortMargin: boolean("effort_margin"),
  controlOk: boolean("control_ok"),
  symptom: boolean("symptom").notNull().default(false),
  /** «¿Saltas esta serie?»: la serie se saltó a propósito; no cuenta como repeticiones ni como molestia. */
  skipped: boolean("skipped").notNull().default(false),
});
export const userLoads = pgTable("user_loads", {
  userId: uuid("user_id").notNull(),
  exerciseId: text("exercise_id").notNull(),
  loads: jsonb("loads").notNull(),
});
export const acceptedChanges = pgTable("accepted_changes", {
  id: uuid("id").primaryKey().defaultRandom(),
  userId: uuid("user_id").notNull(),
  exerciseId: text("exercise_id").notNull(),
  kind: text("kind").notNull(),
  payload: jsonb("payload").notNull(),
  idempotencyKey: text("idempotency_key").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});
export const protectionState = pgTable("protection_state", {
  userId: uuid("user_id").primaryKey(),
  mode: text("mode").notNull(),
  reasonCode: text("reason_code"),
  reasonLevel: text("reason_level"),
  since: timestamp("since", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});
export const protectionLog = pgTable("protection_log", {
  id: uuid("id").primaryKey().defaultRandom(),
  userId: uuid("user_id").notNull(),
  fromMode: text("from_mode").notNull(),
  toMode: text("to_mode").notNull(),
  reasonCode: text("reason_code"),
  actor: text("actor").notNull(),
  rulesVersion: text("rules_version").notNull(),
  at: timestamp("at", { withTimezone: true }).notNull().defaultNow(),
});
/** Registro de cada acceso al panel del responsable (`/admin/protection`): quién, cuándo y qué vio. Nunca el texto de la persona. */
export const adminAccessLog = pgTable("admin_access_log", {
  id: uuid("id").primaryKey().defaultRandom(),
  at: timestamp("at", { withTimezone: true }).notNull().defaultNow(),
  actor: text("actor").notNull(),
  ip: text("ip"),
  action: text("action").notNull(),
  saw: jsonb("saw").notNull().default([]),
});
export const events = pgTable("events", {
  id: uuid("id").primaryKey().defaultRandom(),
  userId: uuid("user_id").notNull(),
  name: text("name").notNull(),
  props: jsonb("props").notNull(),
  dedupeKey: text("dedupe_key"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});
export const rateLimits = pgTable("rate_limits", {
  keyHash: text("key_hash").notNull(),
  windowStart: timestamp("window_start", { withTimezone: true }).notNull(),
  count: integer("count").notNull().default(0),
});
export const coachMessages = pgTable("coach_messages", {
  id: uuid("id").primaryKey().defaultRandom(),
  userId: uuid("user_id").notNull(),
  role: text("role").notNull(),
  text: text("text").notNull(),
  route: text("route"),
  scenario: text("scenario"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});
export const memoryItems = pgTable("memory_items", {
  id: uuid("id").primaryKey().defaultRandom(),
  userId: uuid("user_id").notNull(),
  kind: text("kind").notNull(),
  text: text("text").notNull(),
  status: text("status").notNull().default("active"),
  source: text("source").notNull().default("user_confirmed"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});
export const coachProposals = pgTable("coach_proposals", {
  id: uuid("id").primaryKey().defaultRandom(),
  userId: uuid("user_id").notNull(),
  kind: text("kind").notNull(),
  payload: jsonb("payload").notNull(),
  baseHash: text("base_hash"),
  status: text("status").notNull().default("proposed"),
  idempotencyKey: text("idempotency_key"),
  result: jsonb("result"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  resolvedAt: timestamp("resolved_at", { withTimezone: true }),
});
export const coachUsage = pgTable("coach_usage", {
  id: uuid("id").primaryKey().defaultRandom(),
  userId: uuid("user_id").notNull(),
  modelId: text("model_id").notNull(),
  promptVersion: text("prompt_version").notNull(),
  inputTokens: integer("input_tokens"),
  outputTokens: integer("output_tokens"),
  latencyMs: integer("latency_ms"),
  outcome: text("outcome").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});
export const userPrefs = pgTable("user_prefs", {
  userId: uuid("user_id").primaryKey(),
  /** null = la persona todavía no eligió (guardar el avance de la guía o «quién cocina» no puede activar cifras). */
  numbersVisible: boolean("numbers_visible"),
  nutritionGuide: jsonb("nutrition_guide").$type<{ status: "not_started" | "in_progress" | "completed"; step: "elegir" | "aprende" | "guarda"; deferredAt: string | null; plate?: unknown } | null>(),
  whoCooks: text("who_cooks"),
  /** «Entreno en casa»: las sesiones se arman con la variante en casa; días e historial no cambian. */
  trainHome: boolean("train_home").notNull().default(false),
  /** Saludo del coach: el último que se dijo (no se repite seguido) y cuántas veces se abrió el coach. */
  lastGreeting: text("last_greeting"),
  greetingOpens: integer("greeting_opens").notNull().default(0),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});
export const plateSelections = pgTable("plate_selections", {
  id: uuid("id").primaryKey().defaultRandom(),
  userId: uuid("user_id").notNull(),
  dishId: text("dish_id").notNull(),
  size: text("size").notNull(),
  selection: jsonb("selection").notNull(),
  result: jsonb("result").notNull(),
  catalogVersion: text("catalog_version").notNull(),
  rulesVersion: text("rules_version").notNull(),
  demo: boolean("demo").notNull(),
  status: text("status").notNull().default("saved"),
  /** desayuno | almuerzo | merienda | piqueo (nulo = se deduce de la hora de Guayaquil). */
  moment: text("moment"),
  eatenAt: timestamp("eaten_at", { withTimezone: true }),
  idempotencyKey: text("idempotency_key").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const weeklyReviews = pgTable("weekly_reviews", {
  id: uuid("id").primaryKey().defaultRandom(),
  userId: uuid("user_id").notNull(),
  weekStart: date("week_start").notNull(),
  periodStart: date("period_start").notNull(),
  periodEnd: date("period_end").notNull(),
  short: boolean("short").notNull(),
  snapshot: jsonb("snapshot").notNull(),
  answers: jsonb("answers").notNull(),
  idempotencyKey: text("idempotency_key").notNull(),
  completedAt: timestamp("completed_at", { withTimezone: true }).notNull().defaultNow(),
});
export const bodyProfile = pgTable("body_profile", {
  userId: uuid("user_id").primaryKey(),
  sex: text("sex"),
  heightCm: numeric("height_cm", { precision: 5, scale: 1 }),
  goalChoice: text("goal_choice"), // «baja» | «mantener» | «fuerza»: la elige la persona
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});
export const bodyMeasures = pgTable("body_measures", {
  id: uuid("id").primaryKey().defaultRandom(),
  userId: uuid("user_id").notNull(),
  kind: text("kind").notNull(),
  takenOn: date("taken_on").notNull(),
  weekStart: date("week_start"),
  weightKg: numeric("weight_kg", { precision: 5, scale: 1 }),
  waistCm: numeric("waist_cm", { precision: 5, scale: 1 }),
  neckCm: numeric("neck_cm", { precision: 5, scale: 1 }),
  hipCm: numeric("hip_cm", { precision: 5, scale: 1 }),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});
export const offerState = pgTable("offer_state", {
  userId: uuid("user_id").primaryKey(),
  origin: text("origin").notNull(),
  eligibleAt: timestamp("eligible_at", { withTimezone: true }).notNull(),
  shownAt: timestamp("shown_at", { withTimezone: true }),
  outcome: text("outcome"),
  reason: text("reason"),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

export const goals = pgTable("goals", {
  id: uuid("id").primaryKey().defaultRandom(),
  userId: uuid("user_id").notNull(),
  metric: text("metric").notNull(),
  status: text("status").notNull().default("active"),
  startDate: date("start_date").notNull(),
  startKg: numeric("start_kg", { precision: 5, scale: 1 }).notNull(),
  targetKg: numeric("target_kg", { precision: 5, scale: 1 }).notNull(),
  bodyFatPct0: numeric("body_fat_pct0", { precision: 4, scale: 1 }),
  sex: text("sex"),
  heightCm: numeric("height_cm", { precision: 5, scale: 1 }),
  plan: jsonb("plan").notNull(),
  rulesVersion: text("rules_version").notNull(),
  reachedCount: integer("reached_count").notNull().default(0),
  idempotencyKey: text("idempotency_key").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  retiredAt: timestamp("retired_at", { withTimezone: true }),
});
export const goalRevisions = pgTable("goal_revisions", {
  id: uuid("id").primaryKey().defaultRandom(),
  goalId: uuid("goal_id").notNull(),
  userId: uuid("user_id").notNull(),
  kind: text("kind").notNull(),
  fromDate: date("from_date").notNull(),
  fromKg: numeric("from_kg", { precision: 5, scale: 1 }),
  achievedCount: integer("achieved_count").notNull().default(0),
  idempotencyKey: text("idempotency_key").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const issueReports = pgTable("issue_reports", {
  id: uuid("id").primaryKey().defaultRandom(),
  userId: uuid("user_id").notNull(),
  category: text("category").notNull(),
  screen: text("screen").notNull(),
  canContact: boolean("can_contact").notNull().default(false),
  status: text("status").notNull().default("open"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  closedAt: timestamp("closed_at", { withTimezone: true }),
});

export const symptomClearances = pgTable("symptom_clearances", {
  id: uuid("id").primaryKey().defaultRandom(),
  userId: uuid("user_id").notNull(),
  exerciseId: text("exercise_id").notNull(),
  clearedAt: timestamp("cleared_at", { withTimezone: true }).notNull().defaultNow(),
});

export const beliefMap = pgTable("belief_map", {
  id: uuid("id").primaryKey().defaultRandom(),
  userId: uuid("user_id").notNull(),
  cardId: text("card_id").notNull(),
  initialAnswer: text("initial_answer"),
  seenAt: timestamp("seen_at", { withTimezone: true }),
  resolvedAt: timestamp("resolved_at", { withTimezone: true }),
  decisionOption: text("decision_option"),
  decidedAt: timestamp("decided_at", { withTimezone: true }),
  trialOption: text("trial_option"),
  trialUntil: timestamp("trial_until", { withTimezone: true }),
  skippedOn: text("skipped_on"),
});

/** Platos que la persona escribió y todavía no están en el catálogo; `notifiedAt` = ya se le avisó que lo tenemos. */
export const dishRequests = pgTable("dish_requests", {
  id: uuid("id").primaryKey().defaultRandom(),
  userId: uuid("user_id").notNull(),
  nameNormalized: text("name_normalized").notNull(),
  notifiedAt: timestamp("notified_at", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
}, (t) => ({ one: uniqueIndex("dish_requests_user_name").on(t.userId, t.nameNormalized) }));

/** Ocho conductas observadas por el motor. Contexto cerrado: sin texto libre, sin emociones y sin salud. */
export const behaviorEvents = pgTable("behavior_events", {
  id: uuid("id").primaryKey().defaultRandom(),
  userId: uuid("user_id").notNull(),
  kind: text("kind").notNull(),
  day: text("day").notNull(),
  weekday: smallint("weekday").notNull(),
  daypart: text("daypart").notNull(),
  reason: text("reason"),
  topic: text("topic"),
  dedupeKey: text("dedupe_key").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
}, (t) => ({ one: uniqueIndex("behavior_events_user_dedupe").on(t.userId, t.dedupeKey) }));

/** El experimento de la semana (uno por semana) y su resultado: sí, no o a medias. Sin juicios. */
export const weeklyExperiments = pgTable("weekly_experiments", {
  id: uuid("id").primaryKey().defaultRandom(),
  userId: uuid("user_id").notNull(),
  weekStart: text("week_start").notNull(),
  experiment: text("experiment").notNull(),
  result: text("result"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
}, (t) => ({ one: uniqueIndex("weekly_experiments_user_week").on(t.userId, t.weekStart) }));

export const priceSurvey = pgTable("price_survey", {
  id: uuid("id").primaryKey().defaultRandom(),
  userId: uuid("user_id").notNull(),
  tooCheap: numeric("too_cheap", { precision: 6, scale: 2 }),
  cheap: numeric("cheap", { precision: 6, scale: 2 }),
  expensive: numeric("expensive", { precision: 6, scale: 2 }),
  tooExpensive: numeric("too_expensive", { precision: 6, scale: 2 }),
  skipped: boolean("skipped").notNull().default(false),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

/** Platos armados por partes: cada parte conocida lleva su componente y cantidad; las desconocidas se guardan SIN cifras. */
export const customPlates = pgTable("custom_plates", {
  id: uuid("id").primaryKey().defaultRandom(),
  userId: uuid("user_id").notNull(),
  name: text("name").notNull(),
  parts: jsonb("parts").$type<{ id: string; qty: number }[]>().notNull(),
  unknown: jsonb("unknown").$type<string[]>().notNull().default([]),
  size: text("size").notNull().default("M"),
  moment: text("moment"),
  eatenAt: timestamp("eaten_at", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

/** Fichas de ejercicio aprobadas por el responsable (sin datos personales: no tiene `userId`). */
export const exerciseSheetApprovals = pgTable("exercise_sheet_approvals", {
  exerciseId: text("exercise_id").primaryKey(),
  approvedAt: timestamp("approved_at", { withTimezone: true }).notNull().defaultNow(),
});
