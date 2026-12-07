-- v8 · Momento de la comida (desayuno, almuerzo, merienda, piqueo) en cada plato guardado. Nulo = se deduce de la hora.
ALTER TABLE plate_selections ADD COLUMN IF NOT EXISTS moment text;
ALTER TABLE custom_plates ADD COLUMN IF NOT EXISTS moment text;
