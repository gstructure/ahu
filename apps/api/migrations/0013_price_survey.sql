-- Encuesta de precio (Van Westendorp) al cerrar la primera semana: cuatro respuestas opcionales en USD; sin texto libre.
CREATE TABLE IF NOT EXISTS price_survey (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL UNIQUE REFERENCES users(id) ON DELETE CASCADE,
  too_cheap numeric(6,2),
  cheap numeric(6,2),
  expensive numeric(6,2),
  too_expensive numeric(6,2),
  skipped boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);
