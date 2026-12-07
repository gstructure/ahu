-- v8.1 · Bloque 5: cada acceso al panel /admin/protection queda registrado (quién, cuándo y qué vio). Sin texto de la persona.
CREATE TABLE IF NOT EXISTS admin_access_log (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  at timestamptz NOT NULL DEFAULT now(),
  actor text NOT NULL,
  ip text,
  action text NOT NULL,
  saw jsonb NOT NULL DEFAULT '[]'::jsonb
);
CREATE INDEX IF NOT EXISTS admin_access_log_at ON admin_access_log (at);
