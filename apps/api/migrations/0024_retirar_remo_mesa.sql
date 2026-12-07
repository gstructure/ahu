-- v8.1 · Bloque 1: el remo invertido bajo una mesa (AHU-E19) se retira por seguridad.
-- Lo reemplaza el remo a una mano con mochila (AHU-E28): mismo patrón (tracción horizontal), sin mesa que aguante el peso.
UPDATE plans SET selection = replace(selection::text, 'AHU-E19', 'AHU-E28')::jsonb WHERE selection::text LIKE '%AHU-E19%';
UPDATE workout_sessions SET snapshot = replace(snapshot::text, 'AHU-E19', 'AHU-E28')::jsonb WHERE snapshot::text LIKE '%AHU-E19%';
UPDATE set_logs SET exercise_id = 'AHU-E28' WHERE exercise_id = 'AHU-E19';
UPDATE user_loads SET exercise_id = 'AHU-E28' WHERE exercise_id = 'AHU-E19' AND NOT EXISTS (SELECT 1 FROM user_loads u2 WHERE u2.user_id = user_loads.user_id AND u2.exercise_id = 'AHU-E28');
DELETE FROM user_loads WHERE exercise_id = 'AHU-E19';
UPDATE accepted_changes SET exercise_id = 'AHU-E28' WHERE exercise_id = 'AHU-E19';
UPDATE symptom_clearances SET exercise_id = 'AHU-E28' WHERE exercise_id = 'AHU-E19' AND NOT EXISTS (SELECT 1 FROM symptom_clearances s2 WHERE s2.user_id = symptom_clearances.user_id AND s2.exercise_id = 'AHU-E28');
DELETE FROM symptom_clearances WHERE exercise_id = 'AHU-E19';
