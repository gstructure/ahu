/**
 * Lo que sabe «Armar por partes» además de las cifras: cómo se llama cada parte en la mano, qué pregunta cambia más el plato,
 * qué hace cada macro y qué platos todavía no están pero se pueden armar. Es contenido (no código de pantalla) y queda
 * pendiente de R-01 en docs/REVISION_NUTRICION.md (líneas de macros y preguntas) y docs/REVISION_CONOCIMIENTO.md (manos).
 */
export const PART_META_REVIEW = { id: "R-01-partes", status: "approved" as const, reviewer: "Revisor externo R-01", reviewedAt: "2026-12-06" };

/** Nombre corto de cada parte para la vista Mano («Atún · 1 palma»). Sin esto se usa la etiqueta del componente sin paréntesis. */
export const SHORT_LABEL: Record<string, string> = {
  albacora: "Atún", albacora_aceite: "Atún en aceite", pollo: "Pollo", pollo_apanado: "Pollo apanado", pollo_seco: "Seco de pollo", pollo_asado: "Pollo asado",
  carne: "Carne asada", carne_frita: "Carne frita", carne_seca: "Carne en seco", chuleta_frita: "Chuleta frita", chuleta_plancha: "Chuleta a la plancha",
  maduro: "Maduro", aguacate: "Aguacate", queso: "Queso", huevo: "Huevo frito", huevoduro: "Huevo duro", ensalada: "Ensalada", alino: "Aliño",
};

/** Cuántas manos hay en UNA unidad de la parte (por defecto 1). Con esto la Mano habla en palmas, puños y pulgares, nunca en gramos. */
export const HAND_PER_UNIT: Record<string, number> = { huevo: 1, huevoduro: 1, ensalada: 0, alino: 1, curtido: 0, chorizo: 0.5, morcilla: 0.5, chinchulin: 0.5 };

/** Una línea por macro: qué hace. Es enseñanza de nutrición: pendiente de R-01. */
export const MACRO_LINES = {
  protein: "La proteína ayuda a mantener el músculo mientras entrenas.",
  carbs: "Los carbohidratos son la energía que usas para moverte y entrenar.",
  fat: "La grasa ayuda a absorber vitaminas y a sentirte satisfecha o satisfecho.",
} as const;

export interface PartQuestion {
  id: string;
  /** Parte del plato a la que pertenece la pregunta. */
  component: string;
  ask: string;
  /** Cuánto mueve la energía del plato (kcal de la opción que más suma): ordena las preguntas; solo salen las dos que más cambian. */
  impact: number;
  options: { id: string; label: string; /** Suma esta parte (cantidad) al plato. */ add?: { id: string; qty: number }; /** Cambia la parte por otra. */ swap?: string }[];
  /** Palabras del texto que ya contestan la pregunta (no se vuelve a preguntar). */
  answeredBy: string[];
}
export const PART_QUESTIONS: readonly PartQuestion[] = [
  { id: "ensalada_alino", component: "ensalada", ask: "¿Con qué aliño?", impact: 90, answeredBy: ["sin alino", "con alino", "aliño", "alino", "con aceite", "con limon", "con mayonesa"],
    options: [{ id: "sin", label: "Sin aliño" }, { id: "poco", label: "Limón y poco aceite", add: { id: "alino", qty: 0.5 } }, { id: "normal", label: "Con aceite", add: { id: "alino", qty: 1 } }] },
  { id: "atun_aceite", component: "albacora", ask: "¿El atún es en agua o en aceite?", impact: 47, answeredBy: ["en agua", "en aceite"],
    options: [{ id: "agua", label: "En agua" }, { id: "aceite", label: "En aceite", swap: "albacora_aceite" }] },
  { id: "pollo_prep", component: "pollo", ask: "¿Cómo venía el pollo?", impact: 93, answeredBy: ["frito", "frita", "apanado", "apanada", "asado", "plancha", "seco", "guisado"],
    options: [{ id: "plancha", label: "A la plancha" }, { id: "apanado", label: "Frito o apanado", swap: "pollo_apanado" }, { id: "seco", label: "En seco", swap: "pollo_seco" }] },
  { id: "carne_prep", component: "carne", ask: "¿Cómo venía la carne?", impact: 46, answeredBy: ["frita", "frito", "apanada", "seca", "seco", "guisada", "asada", "plancha"],
    options: [{ id: "asada", label: "Asada o a la plancha" }, { id: "frita", label: "Frita", swap: "carne_frita" }, { id: "seca", label: "En seco", swap: "carne_seca" }] },
  // R-01: el trago no se guarda solo. Sin elección se suma cola de 200 ml y se dice (computeParts).
  { id: "trago_mezcla", component: "trago", ask: "¿Con qué lo bajaste?", impact: 84, answeredBy: ["cola", "jugo", "tonica", "agua", "solo", "sin mezcla", "hielo"],
    options: [{ id: "cola", label: "Cola", add: { id: "cola_mezcla", qty: 1 } }, { id: "jugo", label: "Jugo", add: { id: "mezcla_jugo", qty: 1 } }, { id: "tonica", label: "Agua tónica", add: { id: "agua_tonica", qty: 1 } },
      { id: "agua", label: "Agua", add: { id: "sin_mezcla", qty: 1 } }, { id: "nada", label: "Nada", add: { id: "sin_mezcla", qty: 1 } }] },
];

/** Platos que todavía no están en el catálogo pero se pueden armar con partes que sí tenemos: el coach los ofrece como sugerencia. */
export const DISH_HINTS: readonly { alias: string; name: string; parts: string[] }[] = [
  { alias: "sanduche de chancho", name: "sánduche de chancho", parts: ["pan", "chancho", "curtido"] },
  { alias: "sanduche de pernil", name: "sánduche de pernil", parts: ["pan", "chancho", "curtido"] },
  { alias: "hamburguesa", name: "hamburguesa", parts: ["pan", "carne_frita", "queso"] },
];

/** Qué mide cada parte de la mano (una línea, al tocarla). Es enseñanza de nutrición: pendiente de R-01. */
export const HAND_DOES = {
  palma: "La palma mide la proteína: es lo que ayuda a mantener y reparar el músculo.",
  puño: "El puño mide el carbohidrato: es la energía del plato para moverte y entrenar.",
  pulgar: "El pulgar mide la grasa: con poca cantidad ya rinde.",
} as const;
