-- Días de la semana que la persona eligió para entrenar al aceptar el plan (0 = lunes). NULL = reparto por defecto.
ALTER TABLE plans ADD COLUMN IF NOT EXISTS training_days jsonb;
