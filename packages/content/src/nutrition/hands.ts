/**
 * Qué lleva «el resto del plato» (la ficha de referencia) de cada plato, en familias de la mano. Es lo que el servidor no separa en componentes:
 * sin esto la guía de Mano mostraba solo el arroz y el maduro y omitía el pollo, la carne o el pescado.
 * Es enseñanza de nutrición (referencia visual, sin cifras): queda `pending` en docs/REVISION_CONOCIMIENTO.md (R-01).
 */
export type HandFamily = "palma" | "puño" | "pulgar";
export interface CoreHand { hand: HandFamily; label: string }
export const CORE_HANDS_REVIEW = { id: "R-01-manos-plato", status: "pending" as const };

const P = (label: string): CoreHand => ({ hand: "palma", label });
const U = (label: string): CoreHand => ({ hand: "puño", label });
const G = (label: string): CoreHand => ({ hand: "pulgar", label });

export const CORE_HANDS: Record<string, readonly CoreHand[]> = {
  ej_pollo_apanado: [P("Pollo apanado")], ej_pollo_seco: [P("Seco de pollo")], ej_pollo_asado: [P("Pollo asado")], ej_pollo_plancha: [P("Pollo a la plancha")],
  ej_carne_frita: [P("Carne frita")], ej_carne_seca: [P("Carne en seco")], ej_carne_asada: [P("Carne asada")],
  ej_chuleta_frita: [P("Chuleta frita")], ej_chuleta_plancha: [P("Chuleta a la plancha")],
  arroz_con_pollo: [P("Pollo")],
  pollo_asado: [P("Pollo asado")],
  parrillada: [P("Carne de res y pollo")],
  bolon: [U("Verde majado"), P("Queso fresco")],
  bolon_chicharron: [U("Verde majado"), P("Chicharrón")], bolon_mixto: [U("Verde majado"), P("Queso y chicharrón")],
  caldo_salchicha: [P("Salchicha"), U("Papa y fideo")], pastel_carne: [P("Carne"), U("Masa")],
  empanada_verde: [U("Masa de verde"), P("Relleno de queso o carne")], empanada_viento: [U("Masa"), P("Queso")], tortilla_verde: [U("Masa de verde")],
  tigrillo: [U("Verde majado")],
  encebollado: [P("Pescado (albacora)"), U("Yuca")],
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
