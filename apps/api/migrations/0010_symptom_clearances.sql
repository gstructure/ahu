-- La suspensión de la progresión por síntomas NO se levanta sola con una sesión sin síntomas:
-- la persona confirma en la app que ya no tiene la molestia (una fila por confirmación).
CREATE TABLE IF NOT EXISTS symptom_clearances (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  exercise_id text NOT NULL,
  cleared_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS symptom_clearances_idx ON symptom_clearances(user_id, exercise_id, cleared_at DESC);
