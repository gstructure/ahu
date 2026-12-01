-- Sesiones: prevista/en curso/parcial/completa/no realizada/externa/desconocida (Doc 05 §5).
CREATE TABLE IF NOT EXISTS workout_sessions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  plan_id uuid NOT NULL REFERENCES plans(id),
  letter text NOT NULL CHECK (letter IN ('A','B')),
  status text NOT NULL CHECK (status IN ('in_progress','partial','completed','not_done','external','unknown')),
  -- Snapshot inmutable de ficha/versión/etapa/dosis vigentes al iniciar (no se recalcula con catálogos nuevos).
  snapshot jsonb NOT NULL,
  started_at timestamptz NOT NULL DEFAULT now(),
  closed_at timestamptz,
  duration_seconds integer,
  effort smallint CHECK (effort BETWEEN 1 AND 10),
  difficulty text CHECK (difficulty IN ('easy','adequate','hard')),
  discomfort boolean
);
-- Una sola sesión en curso por usuario: iniciar dos veces no duplica (INT04).
CREATE UNIQUE INDEX IF NOT EXISTS one_in_progress_per_user ON workout_sessions(user_id) WHERE status = 'in_progress';
CREATE INDEX IF NOT EXISTS workout_sessions_user_idx ON workout_sessions(user_id, started_at DESC);

-- Registro por serie, opcional. Nulos = no registrado (nunca cero).
CREATE TABLE IF NOT EXISTS set_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  session_id uuid NOT NULL REFERENCES workout_sessions(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  exercise_id text NOT NULL,
  exercise_version integer NOT NULL,
  stage text NOT NULL CHECK (stage IN ('A0','A1')),
  equipment_id text,
  set_index integer NOT NULL CHECK (set_index >= 0),
  reps integer CHECK (reps >= 0),
  load double precision CHECK (load >= 0),
  unit text CHECK (unit IN ('per_dumbbell','total','machine_selector')),
  effort_margin boolean,
  control_ok boolean,
  symptom boolean NOT NULL DEFAULT false,
  UNIQUE (session_id, exercise_id, set_index)
);

-- Cargas disponibles declaradas por el usuario (para saltos compatibles; Doc 04 §8.2).
CREATE TABLE IF NOT EXISTS user_loads (
  user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  exercise_id text NOT NULL,
  loads jsonb NOT NULL,
  PRIMARY KEY (user_id, exercise_id)
);

-- Cambios aceptados por el usuario (etapa por movimiento, objetivo de carga). Nada cambia sin aceptación.
CREATE TABLE IF NOT EXISTS accepted_changes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  exercise_id text NOT NULL,
  kind text NOT NULL CHECK (kind IN ('stage','load')),
  payload jsonb NOT NULL,
  idempotency_key text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, idempotency_key)
);
CREATE INDEX IF NOT EXISTS accepted_changes_idx ON accepted_changes(user_id, exercise_id, kind, created_at DESC);
