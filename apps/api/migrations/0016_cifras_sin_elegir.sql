-- v5 · «Las cifras las elige la persona»: guardar el avance de la guía (o «quién cocina») creaba una fila con numbers_visible = true.
-- Ahora null = todavía no eligió. Las filas sin un modo de comida elegido vuelven a null; las que eligieron conservan su valor.
ALTER TABLE user_prefs ALTER COLUMN numbers_visible DROP NOT NULL;
ALTER TABLE user_prefs ALTER COLUMN numbers_visible DROP DEFAULT;
UPDATE user_prefs p SET numbers_visible = NULL
 WHERE NOT EXISTS (SELECT 1 FROM assessments a WHERE a.user_id = p.user_id AND a.data->>'foodMode' IS NOT NULL);
