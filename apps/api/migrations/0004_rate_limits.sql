-- Límite de peticiones: contadores por ventana fija. Las claves se guardan HASHEADAS (sha256):
-- ni el correo ni la IP quedan en claro. Las ventanas vencidas se limpian de forma oportunista.
CREATE TABLE IF NOT EXISTS rate_limits (
  key_hash text NOT NULL,
  window_start timestamptz NOT NULL,
  count integer NOT NULL DEFAULT 0,
  PRIMARY KEY (key_hash, window_start)
);
CREATE INDEX IF NOT EXISTS rate_limits_window_idx ON rate_limits(window_start);
