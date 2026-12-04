-- v6 · Comer: el plato que la persona escribió y todavía no está. Se avisa una sola vez cuando el equipo lo agrega.
CREATE TABLE IF NOT EXISTS dish_requests (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  name_normalized text NOT NULL,
  notified_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, name_normalized)
);
