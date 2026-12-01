-- B4.1: Gol SMART con hitos. La métrica primaria es el peso (suavizado en el motor); los hitos viven dentro de `plan` (jsonb)
-- y el progreso se calcula al leer desde los check-ins. Solo se guardan el plan aceptado, los hitos ya registrados
-- (`reached_count`, para la telemetría) y las revisiones que la persona aceptó de forma explícita.
CREATE TABLE IF NOT EXISTS goals (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  metric text NOT NULL CHECK (metric IN ('weight')),
  status text NOT NULL DEFAULT 'active' CHECK (status IN ('active','retired')),
  start_date date NOT NULL,
  start_kg numeric(5,1) NOT NULL,
  target_kg numeric(5,1) NOT NULL,
  body_fat_pct0 numeric(4,1),
  sex text,
  height_cm numeric(5,1),
  plan jsonb NOT NULL,
  rules_version text NOT NULL,
  reached_count integer NOT NULL DEFAULT 0,
  idempotency_key text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  retired_at timestamptz,
  UNIQUE (user_id, idempotency_key)
);
CREATE UNIQUE INDEX IF NOT EXISTS goals_one_active ON goals(user_id) WHERE status = 'active';

-- Ajustes aceptados explícitamente tras semanas lentas. No reescriben el plan original: se aplican al leer.
CREATE TABLE IF NOT EXISTS goal_revisions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  goal_id uuid NOT NULL REFERENCES goals(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  kind text NOT NULL CHECK (kind IN ('maintenance','replan')),
  from_date date NOT NULL,
  from_kg numeric(5,1),
  achieved_count integer NOT NULL DEFAULT 0,
  idempotency_key text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, idempotency_key)
);
