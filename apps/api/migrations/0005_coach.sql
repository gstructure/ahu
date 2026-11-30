-- Coach (B2). El texto de las conversaciones es sensible: solo se guarda con consentimiento, 30 días, y la persona
-- puede borrarlo. Un mensaje que activa la protección (D10) o el aviso de dolor NO se guarda.

-- Nuevas finalidades de consentimiento (separadas) y retiro de consentimiento.
ALTER TABLE consents DROP CONSTRAINT IF EXISTS consents_kind_check;
ALTER TABLE consents ADD CONSTRAINT consents_kind_check
  CHECK (kind IN ('participation','data_processing','commercial_comms','coach_ai','coach_memory'));
ALTER TABLE consents ADD COLUMN IF NOT EXISTS withdrawn_at timestamptz;

CREATE TABLE IF NOT EXISTS coach_messages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  role text NOT NULL CHECK (role IN ('user','coach')),
  text text NOT NULL,
  route text,
  scenario text,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS coach_messages_user_idx ON coach_messages(user_id, created_at DESC);

-- Memoria limitada: solo lo que la persona confirma. Visible, corregible y borrable.
CREATE TABLE IF NOT EXISTS memory_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  kind text NOT NULL CHECK (kind IN ('preference','context','agreement')),
  text text NOT NULL CHECK (char_length(text) BETWEEN 3 AND 200),
  status text NOT NULL DEFAULT 'active'
    CHECK (status IN ('active','pending','tried','useful','not_useful','not_done','discarded','unknown')),
  source text NOT NULL DEFAULT 'user_confirmed',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS memory_items_user_idx ON memory_items(user_id, created_at DESC);

-- Propuestas del coach: propuesto ≠ aceptado. Se revalidan contra la base al aceptar.
CREATE TABLE IF NOT EXISTS coach_proposals (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  kind text NOT NULL CHECK (kind IN ('change_availability','save_agreement')),
  payload jsonb NOT NULL,
  base_hash text,
  status text NOT NULL DEFAULT 'proposed' CHECK (status IN ('proposed','accepted','dismissed','stale','superseded')),
  idempotency_key text,
  result jsonb,
  created_at timestamptz NOT NULL DEFAULT now(),
  resolved_at timestamptz,
  UNIQUE (user_id, idempotency_key)
);
CREATE INDEX IF NOT EXISTS coach_proposals_user_idx ON coach_proposals(user_id, created_at DESC);

-- Coste y calidad de servicio (Doc 05 §10): sin texto, solo cifras y resultado.
CREATE TABLE IF NOT EXISTS coach_usage (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  model_id text NOT NULL,
  prompt_version text NOT NULL,
  input_tokens integer,
  output_tokens integer,
  latency_ms integer,
  outcome text NOT NULL CHECK (outcome IN ('ok','repaired','invalid','error')),
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS coach_usage_user_idx ON coach_usage(user_id, created_at DESC);
