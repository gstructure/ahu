import { integer, jsonb, pgTable, text, timestamp, uuid } from "drizzle-orm/pg-core";

export const users = pgTable("users", {
  id: uuid("id").primaryKey().defaultRandom(),
  email: text("email").notNull().unique(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});
export const invitations = pgTable("invitations", {
  email: text("email").primaryKey(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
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
});
import { boolean, doublePrecision, smallint } from "drizzle-orm/pg-core";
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
