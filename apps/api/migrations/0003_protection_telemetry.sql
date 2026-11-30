-- Estado de protección D10: operativo, mínimo y PRIVADO. Nunca se guarda el texto del usuario.
CREATE TABLE IF NOT EXISTS protection_state (
  user_id uuid PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  mode text NOT NULL CHECK (mode IN ('standard','clarify_safety','support_only')),
  reason_code text,
  reason_level text CHECK (reason_level IN ('ambiguous','confirmed','urgent')),
  since timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- Historial de transiciones (auditoría del responsable). Separado de la analítica comercial.
CREATE TABLE IF NOT EXISTS protection_log (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  from_mode text NOT NULL,
  to_mode text NOT NULL,
  reason_code text,
  actor text NOT NULL CHECK (actor IN ('system','user_clarification','reviewer')),
  rules_version text NOT NULL,
  at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS protection_log_user_idx ON protection_log(user_id, at DESC);

-- Telemetría de producto: lista cerrada de eventos y de campos, sin texto libre, medidas ni motivos sensibles.
CREATE TABLE IF NOT EXISTS events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  name text NOT NULL,
  props jsonb NOT NULL DEFAULT '{}'::jsonb,
  dedupe_key text,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, dedupe_key)
);
CREATE INDEX IF NOT EXISTS events_name_idx ON events(name, created_at);
