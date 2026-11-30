-- Preferencias de la persona (modo visual persistente: Doc 01 §4).
CREATE TABLE IF NOT EXISTS user_prefs (
  user_id uuid PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  numbers_visible boolean NOT NULL DEFAULT true,
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- Platos guardados. Guardar ≠ comer: `eaten_at` es una confirmación aparte y opcional (Doc 01 §4, Manual del Coach T27).
-- `result` guarda el cálculo COMPLETO con la versión del catálogo: cambiar el catálogo no reescribe lo guardado (INT11).
CREATE TABLE IF NOT EXISTS plate_selections (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  dish_id text NOT NULL,
  size text NOT NULL CHECK (size IN ('P','M','G','XG')),
  selection jsonb NOT NULL,
  result jsonb NOT NULL,
  catalog_version text NOT NULL,
  rules_version text NOT NULL,
  demo boolean NOT NULL,
  status text NOT NULL DEFAULT 'saved' CHECK (status IN ('saved')),
  eaten_at timestamptz,
  idempotency_key text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, idempotency_key)
);
CREATE INDEX IF NOT EXISTS plate_selections_user_idx ON plate_selections(user_id, created_at DESC);
