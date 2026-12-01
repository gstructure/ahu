-- B5 (parte A): cohorte del Alfa privado y soporte sin texto libre.
ALTER TABLE invitations ADD COLUMN IF NOT EXISTS cohort text;
ALTER TABLE invitations ADD COLUMN IF NOT EXISTS invited_at timestamptz NOT NULL DEFAULT now();

-- Reportes de problemas: SOLO listas cerradas (nada de texto libre que arrastre datos sensibles).
CREATE TABLE IF NOT EXISTS issue_reports (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  category text NOT NULL CHECK (category IN ('login','not_loading','text_unclear','number_wrong','uncomfortable','other')),
  screen text NOT NULL CHECK (screen IN ('today','session','food','coach','review','profile','other')),
  can_contact boolean NOT NULL DEFAULT false,
  status text NOT NULL DEFAULT 'open' CHECK (status IN ('open','closed')),
  created_at timestamptz NOT NULL DEFAULT now(),
  closed_at timestamptz
);
CREATE INDEX IF NOT EXISTS issue_reports_status_idx ON issue_reports(status, created_at DESC);
