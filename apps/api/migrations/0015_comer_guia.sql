-- v5 · Comer: estado de la guía en el servidor, quién cocina elegido en Comer y platos armados por partes (sin cifras para lo desconocido).
ALTER TABLE user_prefs ADD COLUMN IF NOT EXISTS nutrition_guide jsonb;
ALTER TABLE user_prefs ADD COLUMN IF NOT EXISTS who_cooks text;
CREATE TABLE IF NOT EXISTS custom_plates (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  name text NOT NULL,
  parts jsonb NOT NULL,
  unknown jsonb NOT NULL DEFAULT '[]',
  size text NOT NULL DEFAULT 'M',
  eaten_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS custom_plates_user_idx ON custom_plates (user_id, created_at DESC);
