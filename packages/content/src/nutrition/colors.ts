/**
 * Los tres colores con que se dibuja cada plato en Comer (visto desde arriba: lo principal, el acompañante y el toque).
 * Es solo apariencia: no afecta ninguna cifra ni requiere revisión nutricional. Los platos sin colores propios usan una
 * paleta de seis variantes elegida por su id, sin repetir la del plato anterior de la lista.
 */
export type DishColors = readonly [string, string, string];

export const DISH_COLORS: Readonly<Record<string, DishColors>> = {
  bolon: ["#F2C46B", "#F6E7B4", "#7CC6A0"],
  bolon_chicharron: ["#F2C46B", "#B5562B", "#7CC6A0"],
  bolon_mixto: ["#F2C46B", "#E9B8A0", "#B5562B"],
  tigrillo: ["#F2C46B", "#F6E7B4", "#8B5A2B"],
  encebollado: ["#E9A27B", "#C9A7E8", "#7CC6A0"],
  seco_pollo: ["#F6E7B4", "#C25B3A", "#7CC6A0"],
  seco_chivo: ["#8B5A2B", "#F6E7B4", "#C25B3A"],
  guatita: ["#E0B07A", "#F2C46B", "#7CC6A0"],
  menestra: ["#8B5A2B", "#F6E7B4", "#F2C46B"],
  ceviche: ["#FFA07A", "#C9A7E8", "#7CC6A0"],
  encocado: ["#F6E7B4", "#E08A5B", "#7CC6A0"],
  cazuela: ["#E0B07A", "#7CC6A0", "#F2C46B"],
  hornado: ["#B5562B", "#F6E7B4", "#F2C46B"],
  churrasco: ["#8B5A2B", "#F2C46B", "#7CC6A0"],
  chaulafan: ["#F2C46B", "#E08A5B", "#7CC6A0"],
  fritada: ["#E0B07A", "#F2C46B", "#7CC6A0"],
  llapingachos: ["#F2C46B", "#E9B8A0", "#7CC6A0"],
  caldo_salchicha: ["#E0B07A", "#C25B3A", "#F6E7B4"],
  pastel_carne: ["#E0B07A", "#8B5A2B", "#F6E7B4"],
  empanada_verde: ["#A8DDBF", "#F2C46B", "#E08A5B"],
  empanada_viento: ["#F6E7B4", "#F2C46B", "#E0B07A"],
  tortilla_verde: ["#A8DDBF", "#F6E7B4", "#F2C46B"],
};

export const FALLBACK_PALETTE: readonly DishColors[] = [
  ["#F2C46B", "#B5562B", "#7CC6A0"],
  ["#A8DDBF", "#E08A5B", "#F6E7B4"],
  ["#E9B8A0", "#8B5A2B", "#7CC6A0"],
  ["#F6E7B4", "#C25B3A", "#A8DDBF"],
  ["#C9A7E8", "#F2C46B", "#7CC6A0"],
  ["#FFA07A", "#F6E7B4", "#8B5A2B"],
];

const hash = (id: string): number => { let h = 0; for (const ch of id) h = (h * 31 + ch.charCodeAt(0)) >>> 0; return h; };

/** Colores de cada plato de una lista (en su orden): los propios, o la variante de la paleta por id, distinta de la del plato anterior. */
export function assignDishColors(ids: readonly string[]): Record<string, DishColors> {
  const out: Record<string, DishColors> = {};
  let prev = -1;
  for (const id of ids) {
    const own = DISH_COLORS[id];
    if (own) { out[id] = own; prev = -1; continue; }
    let v = hash(id) % FALLBACK_PALETTE.length;
    if (v === prev) v = (v + 1) % FALLBACK_PALETTE.length;
    out[id] = FALLBACK_PALETTE[v]!; prev = v;
  }
  return out;
}
