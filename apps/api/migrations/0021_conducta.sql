-- v6 · Capa conductual: ocho eventos de conducta con contexto cerrado (sin texto libre, sin emociones, sin salud) y el experimento de la semana.
CREATE TABLE IF NOT EXISTS behavior_events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  kind text NOT NULL,
  day text NOT NULL,
  weekday smallint NOT NULL,
  daypart text NOT NULL,
  reason text,
  topic text,
  dedupe_key text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, dedupe_key)
);
CREATE INDEX IF NOT EXISTS behavior_events_user_created ON behavior_events (user_id, created_at DESC);

CREATE TABLE IF NOT EXISTS weekly_experiments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  week_start text NOT NULL,
  experiment text NOT NULL,
  result text,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, week_start)
);
