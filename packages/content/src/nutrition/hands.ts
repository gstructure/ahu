/**
 * Qué lleva «el resto del plato» (la ficha de referencia) de cada plato, en familias de la mano. Es lo que el servidor no separa en componentes:
 * sin esto la guía de Mano mostraba solo el arroz y el maduro y omitía el pollo, la carne o el pescado.
 * Es enseñanza de nutrición (referencia visual, sin cifras): fue revisada y aprobada por R-01 el 2026-12-06 (docs/REVISION_CONOCIMIENTO.md).
 */
export type HandFamily = "palma" | "puño" | "pulgar";
export interface CoreHand { hand: HandFamily; label: string }
export const CORE_HANDS_REVIEW = { id: "R-01-manos-plato", status: "approved" as const, reviewer: "Revisor externo R-01", reviewedAt: "2026-12-06" };

const P = (label: string): CoreHand => ({ hand: "palma", label });
const U = (label: string): CoreHand => ({ hand: "puño", label });
const G = (label: string): CoreHand => ({ hand: "pulgar", label });

export const CORE_HANDS: Record<string, readonly CoreHand[]> = {
  ej_pollo_apanado: [P("Pollo apanado")], ej_pollo_seco: [P("Seco de pollo")], ej_pollo_asado: [P("Pollo asado")], ej_pollo_plancha: [P("Pollo a la plancha")],
  ej_carne_frita: [P("Carne frita")], ej_carne_seca: [P("Carne en seco")], ej_carne_asada: [P("Carne asada")],
  ej_chuleta_frita: [P("Chuleta frita")], ej_chuleta_plancha: [P("Chuleta a la plancha")],
  arroz_con_pollo: [P("Pollo")],
  pollo_asado: [P("Pollo asado")],
  parrillada: [P("Carne de res, pollo y embutidos")],
  bolon: [U("Verde majado"), P("Queso fresco")],
  bolon_chicharron: [U("Verde majado"), P("Chicharrón")], bolon_mixto: [U("Verde majado"), P("Queso y chicharrón")],
  caldo_salchicha: [P("Salchicha"), U("Papa y fideo")], pastel_carne: [P("Carne"), U("Masa")],
  empanada_verde: [U("Masa de verde"), P("Relleno de queso o carne")], empanada_viento: [U("Masa"), P("Queso")], tortilla_verde: [U("Masa de verde")],
  tigrillo: [U("Verde majado")],
  encebollado: [P("Albacora"), U("Yuca")],
  seco_pollo: [P("Pollo"), U("Arroz amarillo")],
  seco_chivo: [P("Carne de chivo"), U("Arroz")],
  guatita: [P("Mondongo"), U("Papa y arroz"), G("Salsa de maní")],
  menestra: [P("Carne asada"), U("Arroz")],
  ceviche: [P("Camarón")],
  encocado: [P("Pescado"), U("Arroz"), G("Salsa de coco")],
  cazuela: [P("Pescado o mariscos"), U("Masa de verde"), G("Maní")],
  hornado: [P("Cerdo"), U("Mote y papa")],
  churrasco: [P("Bistec de res"), U("Arroz y papas")],
  chaulafan: [U("Arroz"), P("Pollo, cerdo y camarón")],
  fritada: [P("Cerdo"), U("Mote, choclo y papa")],
  llapingachos: [U("Tortillas de papa"), P("Chorizo y huevo")],
};

/**
 * «Tu plato, medido con tu mano» (pantalla Registrar un plato): cuántas palmas, puños y pulgares trae un plato según su tamaño.
 * Es enseñanza de nutrición (referencia visual, sin cifras) y fue revisada y aprobada por R-01 el 2026-12-06 (docs/REVISION_NUTRICION.md).
 *  - `CORE_HAND_N`: lo que trae «el resto del plato» (ficha de referencia) por familia, en tamaños P · M · G · XG.
 *  - `HAND_UNITS`: cuántas manos hay en UNA unidad de cada parte que se separa o se añade como yapa (por defecto 1).
 */
export const PLATE_HANDS_REVIEW = { id: "R-01-manos-del-plato", status: "approved" as const, reviewer: "Revisor externo R-01", reviewedAt: "2026-12-06" };
export const CORE_HAND_N: Record<HandFamily, readonly [number, number, number, number]> = { palma: [1, 1, 1.5, 2], puño: [1, 1.5, 2, 2.5], pulgar: [1, 1, 1, 1] };
export const HAND_UNITS: Record<string, number> = { arroz: 1, maduro: 0.5, patacon: 0.5, menestra: 1, chifle: 0.5, pan: 1, aguacate: 1, albacora: 0.5, huevo: 0.5, huevoduro: 0.5, queso: 0.5, pollo: 1, carne: 1 };
/** Cómo se nombra cada parte en la línea gris de la tarjeta («La albacora, los chifles»). */
export const PART_WITH_ARTICLE: Record<string, string> = {
  arroz: "el arroz", maduro: "el maduro", patacon: "el patacón", menestra: "la menestra", chifle: "los chifles", pan: "el pan", aguacate: "el aguacate",
  albacora: "la albacora", huevo: "el huevo", huevoduro: "el huevo duro", queso: "el queso", pollo: "el pollo", carne: "la carne",
};
const ART: Record<string, string> = {
  albacora: "La", yuca: "La", pollo: "El", pescado: "El", carne: "La", cerdo: "El", chicharrón: "El", queso: "El", masa: "La", verde: "El", salchicha: "La", papa: "La", tortillas: "Las", chorizo: "El", mondongo: "El", bistec: "El", arroz: "El", camarón: "El", mote: "El", seco: "El", salsa: "La", maní: "El",
};
/** «Albacora» → «La albacora»; si no se conoce la palabra, se deja tal cual. */
export function withArticle(label: string): string {
  const w = label.split(/\s+/)[0]!.toLowerCase(); const a = ART[w];
  return a ? `${a} ${label.charAt(0).toLowerCase()}${label.slice(1)}` : label;
}

/**
 * Escala propia de Ahú, inspirada en el método de la mano y en el plato saludable (no es la de Precision Nutrition): palma = proteína,
 * puño = carbohidrato, mitad del plato = vegetales, pulgar = grasa. Cifras de referencia para un plato normal; R-01 (2026-12-06) pidió
 * la palma magra en 25 g y 150 kcal (antes 30 g y 200 kcal). Un solo lugar: lo usan «Tu plato, con tu mano» y las pruebas.
 */
export const HAND_REFERENCE = {
  palma: { g: 25, kcal: 150 }, puño: { g: 40, kcal: 180 }, pulgar: { g: 10, kcal: 90 }, vegetales: { kcal: 50 },
} as const;
export const HAND_SCALE_NOTE = "Escala de Ahú, inspirada en el método de la mano. Cifras de referencia para un plato normal.";
