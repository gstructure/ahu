-- B4: revisión dominical, medidas opcionales (línea base + check-ins semanales) y oferta ilustrativa.
-- Las líneas de tiempo del plan necesitan saber cuándo dejó de estar vigente cada plan.
ALTER TABLE plans ADD COLUMN IF NOT EXISTS superseded_at timestamptz;

-- Revisión dominical. El `snapshot` se congela al cerrar: cambiar el plan o el catálogo después no reescribe la revisión.
-- Las respuestas son de lista cerrada (sin texto libre).
CREATE TABLE IF NOT EXISTS weekly_reviews (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  week_start date NOT NULL,
  period_start date NOT NULL,
  period_end date NOT NULL,
  short boolean NOT NULL,
  snapshot jsonb NOT NULL,
  answers jsonb NOT NULL,
  idempotency_key text NOT NULL,
  completed_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, week_start),
  UNIQUE (user_id, idempotency_key)
);

-- Perfil corporal opcional (solo para la estimación Navy, que la persona pide de forma explícita).
CREATE TABLE IF NOT EXISTS body_profile (
  user_id uuid PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  sex text CHECK (sex IN ('male','female','undisclosed')),
  height_cm numeric(5,1),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- Medidas: UNA línea base («punto de partida neutro») y UN check-in por semana. Nunca van a analítica, al coach ni al modelo.
CREATE TABLE IF NOT EXISTS body_measures (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  kind text NOT NULL CHECK (kind IN ('baseline','checkin')),
  taken_on date NOT NULL,
  week_start date,
  weight_kg numeric(5,1),
  waist_cm numeric(5,1),
  neck_cm numeric(5,1),
  hip_cm numeric(5,1),
  created_at timestamptz NOT NULL DEFAULT now(),
  CHECK (weight_kg IS NOT NULL OR waist_cm IS NOT NULL),
  CHECK (kind = 'baseline' OR week_start IS NOT NULL)
);
CREATE UNIQUE INDEX IF NOT EXISTS body_baseline_one ON body_measures(user_id) WHERE kind = 'baseline';
CREATE UNIQUE INDEX IF NOT EXISTS body_checkin_week ON body_measures(user_id, week_start) WHERE kind = 'checkin';
CREATE INDEX IF NOT EXISTS body_measures_user_idx ON body_measures(user_id, taken_on DESC);

-- Oferta ilustrativa: una exposición automática; sin cobro.
CREATE TABLE IF NOT EXISTS offer_state (
  user_id uuid PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  origin text NOT NULL CHECK (origin IN ('A','B')),
  eligible_at timestamptz NOT NULL,
  shown_at timestamptz,
  outcome text CHECK (outcome IN ('interest','dismissed')),
  reason text,
  updated_at timestamptz NOT NULL DEFAULT now()
);
