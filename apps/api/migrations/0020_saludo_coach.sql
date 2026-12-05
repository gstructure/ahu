-- v6 · Saludo del coach: variado (nunca el mismo dos veces seguidas) y con memoria. Se guarda cuál fue el último y cuántas veces se abrió.
ALTER TABLE user_prefs ADD COLUMN IF NOT EXISTS last_greeting text;
ALTER TABLE user_prefs ADD COLUMN IF NOT EXISTS greeting_opens integer NOT NULL DEFAULT 0;
