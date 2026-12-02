-- Mapa de creencias y decisiones por persona (sistema de conocimiento). Una fila por persona y ficha.
-- Solo guarda enumeraciones y fechas: nada de texto libre.
CREATE TABLE IF NOT EXISTS belief_map (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  card_id text NOT NULL,
  initial_answer text,
  seen_at timestamptz,
  resolved_at timestamptz,
  decision_option text,
  decided_at timestamptz,
  trial_option text,
  trial_until timestamptz,
  UNIQUE (user_id, card_id)
);
CREATE INDEX IF NOT EXISTS belief_map_user_idx ON belief_map(user_id);
