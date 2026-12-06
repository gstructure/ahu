-- v7 · Medidas y meta: la persona elige su meta desde el primer día (bajar grasa, mantener o ganar fuerza).
ALTER TABLE body_profile ADD COLUMN IF NOT EXISTS goal_choice text;
