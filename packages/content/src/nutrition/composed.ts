import { COMPONENTS } from "./components";
import type { MdDish } from "./data.generated";
import type { Citation } from "./audit.generated";
import type { SizeCode } from "./types";

/**
 * Platos COMPUESTOS: no tienen fila propia en la base (`base_datos_nutricional_ecuador.md`), así que su referencia se arma
 * sumando componentes de la misma fuente auditada (arroz, menestra, maduro, pechuga de pollo, carne asada).
 * Cada tamaño suma SUS componentes; no hay multiplicador uniforme. Todos nacen `pending` (ver review.ts) y se rotulan «en revisión».
 * La ensalada no suma energía: no hay dato auditado y su aporte es pequeño (se indica en las notas del plato).
 */
export interface ComposedDef {
  mdId: number; name: string; base: string;
  /** Cantidades por componente y tamaño [P, M, G, XG], en la unidad del componente. */
  parts: Record<string, readonly [number, number, number, number]>;
  visual: readonly [string, string, string, string];
}
const order: SizeCode[] = ["P", "M", "G", "XG"];

export const COMPOSED_DEFS: readonly ComposedDef[] = [
  {
    mdId: 101, name: "Almuerzo ejecutivo con pollo (sopa + segundo + jugo)",
    base: "Pechuga de pollo a la plancha o asada con arroz, menestra y maduro; la ensalada acompaña sin sumar energía. La sopa y el jugo se eligen aparte",
    parts: { pollo: [2, 3, 4, 5], arroz: [1, 2, 3, 4], menestra: [1, 2, 2, 3], maduro: [0, 1, 1, 2] },
    visual: ["120 g de pollo + ½ taza de arroz + ½ cucharón de menestra", "180 g de pollo + 1 taza de arroz + 1 cucharón de menestra + ½ maduro", "240 g de pollo + 1½ tazas de arroz + 1 cucharón de menestra + ½ maduro", "300 g de pollo + 2 tazas de arroz + 1½ cucharones de menestra + 1 maduro"],
  },
  {
    mdId: 102, name: "Almuerzo ejecutivo con carne asada (sopa + segundo + jugo)",
    base: "Carne de res asada magra con arroz, menestra y maduro; la ensalada acompaña sin sumar energía. La sopa y el jugo se eligen aparte",
    parts: { carne: [2, 3, 4, 5], arroz: [1, 2, 3, 4], menestra: [1, 2, 2, 3], maduro: [0, 1, 1, 2] },
    visual: ["120 g de carne + ½ taza de arroz + ½ cucharón de menestra", "180 g de carne + 1 taza de arroz + 1 cucharón de menestra + ½ maduro", "240 g de carne + 1½ tazas de arroz + 1 cucharón de menestra + ½ maduro", "300 g de carne + 2 tazas de arroz + 1½ cucharones de menestra + 1 maduro"],
  },
  {
    mdId: 103, name: "Arroz con pollo",
    base: "Arroz con presas de pollo y un acompañante de maduro",
    parts: { pollo: [2, 3, 4, 5], arroz: [2, 3, 4, 5], maduro: [0, 1, 1, 1] },
    visual: ["120 g de pollo + 1 taza de arroz", "180 g de pollo + 1½ tazas de arroz + ½ maduro", "240 g de pollo + 2 tazas de arroz + ½ maduro", "300 g de pollo + 2½ tazas de arroz + ½ maduro"],
  },
  {
    mdId: 104, name: "Pollo asado con arroz y maduro",
    base: "Pollo asado (sin freír) con arroz y maduro. El pollo broaster (frito) no tiene ficha propia",
    parts: { pollo: [3, 4, 5, 6], arroz: [1, 1, 2, 2], maduro: [0, 1, 1, 2] },
    visual: ["180 g de pollo asado + ½ taza de arroz", "240 g de pollo asado + ½ taza de arroz + ½ maduro", "300 g de pollo asado + 1 taza de arroz + ½ maduro", "360 g de pollo asado + 1 taza de arroz + 1 maduro"],
  },
  {
    mdId: 105, name: "Parrillada individual",
    base: "Carne de res asada y pollo a la parrilla con arroz y maduro. Chorizo, morcilla y chinchulín no suman porque no tienen dato auditado",
    parts: { carne: [2, 3, 4, 5], pollo: [1, 2, 3, 4], arroz: [1, 2, 3, 4], maduro: [0, 1, 2, 2] },
    visual: ["120 g de carne + 60 g de pollo + ½ taza de arroz", "180 g de carne + 120 g de pollo + 1 taza de arroz + ½ maduro", "240 g de carne + 180 g de pollo + 1½ tazas de arroz + 1 maduro", "300 g de carne + 240 g de pollo + 2 tazas de arroz + 1 maduro"],
  },
];

const sumParts = (def: ComposedDef, i: number) => {
  let kcal = 0, p = 0, c = 0, f = 0;
  for (const [id, q] of Object.entries(def.parts)) { const u = COMPONENTS[id]!.perUnit; const n = q[i]!; kcal += u.kcal * n; p += u.protein_g * n; c += u.carbs_g * n; f += u.fat_g * n; }
  return { kcal: Math.round(kcal), protein_g: Math.round(p * 10) / 10, carbs_g: Math.round(c * 10) / 10, fat_g: Math.round(f * 10) / 10 };
};

export const COMPOSED_MD: Record<number, MdDish> = Object.fromEntries(COMPOSED_DEFS.map((d) => [d.mdId, {
  mdId: d.mdId, name: d.name, base: d.base,
  // fiber_g: no hay dato por componente; no se muestra en ninguna pantalla.
  sizes: Object.fromEntries(order.map((s, i) => [s, { visual: d.visual[i]!, ...sumParts(d, i), fiber_g: 0, line: 0 }])),
} as MdDish]));

export const COMPOSED_CITATION: Citation = {
  source: "Composición de componentes de la base auditada v2 (modificadores de Smart Swaps)",
  detail: "Suma de pechuga de pollo (60 g), carne asada (60 g), arroz, menestra y maduro; no es una fila de la base de datos.",
  confidence: "derivado", auditStatus: "PENDIENTE",
};
export const isComposed = (mdId: number) => mdId in COMPOSED_MD;
