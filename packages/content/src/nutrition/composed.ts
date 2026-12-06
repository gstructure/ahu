import { COMPONENTS } from "./components";
import type { MdDish } from "./data.generated";
import type { Citation } from "./audit.generated";
import type { SizeCode } from "./types";

/**
 * Platos COMPUESTOS: no tienen fila propia en la base (`base_datos_nutricional_ecuador.md`), así que su referencia se arma
 * sumando componentes de la misma fuente auditada (arroz, menestra, maduro, pechuga de pollo, carne asada).
 * Cada tamaño suma SUS componentes; no hay multiplicador uniforme. Todos nacen `pending` (ver review.ts) y se rotulan «en revisión».
 * La ensalada con su aliño suma un valor provisional (R-01, v7.3); los embutidos de la parrillada, también.
 */
export interface ComposedDef {
  mdId: number; name: string; base: string;
  /** Cantidades por componente y tamaño [P, M, G, XG], en la unidad del componente. */
  parts: Record<string, readonly [number, number, number, number]>;
  visual: readonly [string, string, string, string];
}
const order: SizeCode[] = ["P", "M", "G", "XG"];

/** Segundos del almuerzo ejecutivo y cómo «venían» (la preparación cambia la proteína, no el resto del plato). */
export type PrepKey = "fried" | "stew" | "grilled" | "plancha";
export const PREP_LABEL: Record<PrepKey, string> = { fried: "Frito o apanado", stew: "En seco", grilled: "Asado", plancha: "A la plancha" };
export const EJECUTIVO_SEGUNDOS: { segundo: "pollo" | "carne" | "chuleta"; label: string; preps: { prep: PrepKey; protein: string; slug: string; name: string }[] }[] = [
  { segundo: "pollo", label: "Pollo", preps: [
    { prep: "fried", protein: "pollo_apanado", slug: "apanado", name: "pollo apanado" }, { prep: "stew", protein: "pollo_seco", slug: "seco", name: "seco de pollo" },
    { prep: "grilled", protein: "pollo_asado", slug: "asado", name: "pollo asado" }, { prep: "plancha", protein: "pollo", slug: "plancha", name: "pollo a la plancha" } ] },
  { segundo: "carne", label: "Carne", preps: [
    { prep: "fried", protein: "carne_frita", slug: "frita", name: "carne frita" }, { prep: "stew", protein: "carne_seca", slug: "seca", name: "carne en seco" },
    { prep: "grilled", protein: "carne", slug: "asada", name: "carne asada" } ] },
  { segundo: "chuleta", label: "Chuleta", preps: [
    { prep: "fried", protein: "chuleta_frita", slug: "frita", name: "chuleta frita" }, { prep: "plancha", protein: "chuleta_plancha", slug: "plancha", name: "chuleta a la plancha" } ] },
];
export interface EjecutivoMeta { segundo: "pollo" | "carne" | "chuleta"; prep: PrepKey }
/** id de plato por (segundo, preparación): `ej_pollo_apanado`… */
export const ejecutivoId = (segundo: string, slug: string) => `ej_${segundo}_${slug}`;

// R-01 (bloque 2): la ensalada con su aliño típico suma lo suyo (valor provisional); antes «acompañaba sin sumar energía».
const SIDES = { arroz: [1, 2, 3, 4], menestra: [1, 2, 2, 3], maduro: [0, 1, 1, 2], ensalada: [1, 1, 1, 1], alino: [0.5, 0.5, 0.5, 0.5] } as const;
const PROTEIN_QTY = [2, 3, 4, 5] as const;
const EJ_DEFS: (ComposedDef & { id: string; meta: EjecutivoMeta })[] = EJECUTIVO_SEGUNDOS.flatMap((sg, si) => sg.preps.map((pr, pi) => ({
  id: ejecutivoId(sg.segundo, pr.slug), meta: { segundo: sg.segundo, prep: pr.prep }, mdId: 110 + si * 10 + pi,
  name: `Almuerzo ejecutivo · ${pr.name} (sopa + segundo + jugo)`,
  base: `${pr.name[0]!.toUpperCase()}${pr.name.slice(1)} con arroz, menestra, maduro y ensalada con su aliño. La sopa y el jugo se eligen aparte`,
  parts: { [pr.protein]: PROTEIN_QTY, ...SIDES } as ComposedDef["parts"],
  visual: ["120 g de proteína + ½ taza de arroz + ½ cucharón de menestra", "180 g de proteína + 1 taza de arroz + 1 cucharón de menestra + ½ maduro", "240 g de proteína + 1½ tazas de arroz + 1 cucharón de menestra + ½ maduro", "300 g de proteína + 2 tazas de arroz + 1½ cucharones de menestra + 1 maduro"] as const,
})));
export const EJECUTIVO_DEFS = EJ_DEFS;

/** v6: platos de la vida real de Ecuador, con la preparación más común donde se compra. Derivados y pendientes de R-01. */
export const ECUADOR_DEFS: readonly (ComposedDef & { id: string })[] = [
  { id: "bolon_chicharron", mdId: 140, name: "Bolón de chicharrón", base: "Verde majado con chicharrón", parts: { verde_majado: [1, 1, 2, 2], chicharron: [1, 1, 2, 2] },
    visual: ["1 bolón chico con chicharrón", "1 bolón con chicharrón", "2 bolones con chicharrón", "2 bolones grandes con chicharrón"] },
  { id: "bolon_mixto", mdId: 141, name: "Bolón mixto", base: "Verde majado con queso y chicharrón", parts: { verde_majado: [1, 1, 2, 2], queso: [1, 1, 1, 2], chicharron: [1, 1, 2, 2] },
    visual: ["1 bolón chico mixto", "1 bolón mixto", "2 bolones mixtos", "2 bolones mixtos grandes"] },
  { id: "caldo_salchicha", mdId: 142, name: "Caldo de salchicha", base: "Caldo con salchicha, papa y fideo", parts: { caldo_salchicha: [1, 1, 2, 2] },
    visual: ["1 plato mediano", "1 plato hondo", "1½ platos hondos", "2 platos hondos"] },
  { id: "pastel_carne", mdId: 143, name: "Pastel de carne", base: "Pastel frito relleno de carne", parts: { pastel_carne: [1, 2, 3, 4] },
    visual: ["1 pastel", "2 pasteles", "3 pasteles", "4 pasteles"] },
  { id: "empanada_verde", mdId: 144, name: "Empanada de verde", base: "Empanada de masa de verde frita", parts: { empanada_verde: [1, 2, 3, 4] },
    visual: ["1 empanada", "2 empanadas", "3 empanadas", "4 empanadas"] },
  { id: "empanada_viento", mdId: 145, name: "Empanada de viento", base: "Empanada de viento con queso, frita", parts: { empanada_viento: [1, 2, 3, 4] },
    visual: ["1 empanada", "2 empanadas", "3 empanadas", "4 empanadas"] },
  { id: "tortilla_verde", mdId: 146, name: "Tortilla de verde", base: "Tortilla de masa de verde", parts: { tortilla_verde: [1, 2, 3, 4] },
    visual: ["1 tortilla", "2 tortillas", "3 tortillas", "4 tortillas"] },
];

export const COMPOSED_DEFS: readonly ComposedDef[] = [
  ...EJ_DEFS,
  ...ECUADOR_DEFS,
  {
    mdId: 103, name: "Arroz con pollo",
    base: "Arroz con presas de pollo y un acompañante de maduro",
    parts: { pollo: [2, 3, 4, 5], arroz: [2, 3, 4, 5], maduro: [0, 1, 1, 1] },
    visual: ["120 g de pollo + 1 taza de arroz", "180 g de pollo + 1½ tazas de arroz + ½ maduro", "240 g de pollo + 2 tazas de arroz + ½ maduro", "300 g de pollo + 2½ tazas de arroz + ½ maduro"],
  },
  {
    mdId: 104, name: "Pollo asado con arroz y maduro",
    base: "Pollo asado (sin freír) con arroz y maduro. El pollo broaster (frito) no tiene ficha propia",
    parts: { pollo_asado: [3, 4, 5, 6], arroz: [1, 1, 2, 2], maduro: [0, 1, 1, 2] },
    visual: ["180 g de pollo asado + ½ taza de arroz", "240 g de pollo asado + ½ taza de arroz + ½ maduro", "300 g de pollo asado + 1 taza de arroz + ½ maduro", "360 g de pollo asado + 1 taza de arroz + 1 maduro"],
  },
  {
    mdId: 105, name: "Parrillada individual",
    base: "Carne de res asada y pollo a la parrilla con chorizo, morcilla y chinchulín, arroz y maduro",
    parts: { carne: [2, 3, 4, 5], pollo_asado: [1, 2, 3, 4], chorizo: [1, 1, 2, 2], morcilla: [0, 1, 1, 2], chinchulin: [0, 1, 1, 2], arroz: [1, 2, 3, 4], maduro: [0, 1, 2, 2] },
    visual: ["120 g de carne + 60 g de pollo + 1 trozo de chorizo + ½ taza de arroz", "180 g de carne + 120 g de pollo + chorizo, morcilla y chinchulín + 1 taza de arroz + ½ maduro", "240 g de carne + 180 g de pollo + 2 chorizos, morcilla y chinchulín + 1½ tazas de arroz + 1 maduro", "300 g de carne + 240 g de pollo + 2 chorizos, 2 morcillas y 2 chinchulines + 2 tazas de arroz + 1 maduro"],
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
