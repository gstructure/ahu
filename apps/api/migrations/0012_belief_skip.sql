-- «Un minuto con tu coach» siempre se puede saltar: se guarda el día (AAAA-MM-DD, Guayaquil) para no ofrecer otro ese día.
ALTER TABLE belief_map ADD COLUMN IF NOT EXISTS skipped_on text;
