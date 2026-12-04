-- v6 · Sesión que aguanta la vida real: serie saltada (no cuenta como repeticiones) y «Entreno en casa» como preferencia.
ALTER TABLE set_logs ADD COLUMN IF NOT EXISTS skipped boolean NOT NULL DEFAULT false;
ALTER TABLE user_prefs ADD COLUMN IF NOT EXISTS train_home boolean NOT NULL DEFAULT false;
