import { QUICK_CITATIONS } from "./audit.generated";
import type { Citation, Nutrients, Source } from "./types";

/**
 * Bebidas y sopas de referencia (archivo delta v1, «quick_catalog_additions»). Cada una con volumen visible.
 * El tamaño del plato NO escala la bebida. Todo `pending` hasta que el responsable lo apruebe.
 */
export interface Beverage {
  id: "agua" | "cola_zero" | "jugo" | "cola";
  label: string; volumeMl: number; unit: string; visual: string;
  n: Nutrients; marginPct: number; source: Source; sourceRef: string; citation?: Citation;
  /** Solo el jugo: separación del azúcar añadido, necesaria para la stevia. SUPUESTO derivado del texto del archivo. */
  sweetener?: { sugar: Nutrients; sugarNote: string; stevia: Nutrients; steviaNote: string };
}
const DELTA = "ahu_nutricion_delta_v1.json";
const AUD = "ahu_base_nutricional_auditada_v2.json";
const q = (id: number): { citation?: Citation } => { const c = QUICK_CITATIONS[id]; return c ? { citation: c } : {}; };
const nn = (kcal: number, protein_g: number, carbs_g: number, fat_g: number): Nutrients => ({ kcal, protein_g, carbs_g, fat_g });

export const BEVERAGES: readonly Beverage[] = [
  { id: "agua", label: "Agua", volumeMl: 250, unit: "1 vaso (250 ml)", visual: "Un vaso estándar", n: nn(0, 0, 0, 0), marginPct: 0, source: "delta-v1", sourceRef: `${DELTA}: dish_id 61`, ...q(61) },
  { id: "cola_zero", label: "Cola Zero", volumeMl: 300, unit: "1 vaso grande o botella personal (300 ml)", visual: "Un vaso grande o botella personal", n: nn(0, 0, 0, 0), marginPct: 0, source: "delta-v1", sourceRef: `${DELTA}: dish_id 62`, ...q(62) },
  {
    // Auditado v2: 126 kcal = pulpa de fruta (60 g) + azúcar 24 g (2 cdas, ajuste del proveedor, antes 108 kcal).
    // Azúcar = 24 g → 96 kcal / 24 g carbohidratos; el resto (fruta) = total − azúcar. La separación es del revisor a confirmar.
    id: "jugo", label: "Jugo con azúcar", volumeMl: 250, unit: "1 vaso de almuerzo (250 ml)", visual: "Un vaso estándar de almuerzo",
    n: nn(30, 0.6, 6.5, 0.2), marginPct: 12, source: "delta-v1", sourceRef: `${AUD}: dish_id 63 (126 kcal = fruta + 24 g de azúcar; ajuste del proveedor, antes 108)`, ...q(63),
    sweetener: {
      sugar: nn(96, 0, 24, 0), sugarNote: "24 g de azúcar (2 cucharadas) según la receta del archivo auditado; separación del total hecha aquí.",
      stevia: nn(4, 0, 1, 0), steviaNote: "Supuesto de trabajo: 1 sobre de endulzante (~4 kcal, 1 g de carbohidratos); falta ficha del producto.",
    },
  },
  { id: "cola", label: "Cola normal", volumeMl: 300, unit: "1 vaso grande o botella personal (300 ml)", visual: "Un vaso grande o botella personal", n: nn(126, 0, 31.5, 0), marginPct: 8, source: "delta-v1", sourceRef: `${DELTA}: dish_id 64`, ...q(64) },
];

const SOUP_CITATION: Citation = {
  source: "Taza de entrada derivada del plato de la base (tamaño Regular) o del archivo delta, por volumen",
  detail: "Una taza de entrada (≈ 250 ml, sin la guarnición completa) derivada del plato completo. Valor de trabajo provisional: R-01 lo confirma (auditoría del 2026-12-06).",
  confidence: "derivado", auditStatus: "PENDIENTE",
};
export type SoupId = "sopa_almuerzo" | "consome" | "caldo_bolas" | "caldo_patas" | "locro" | "sopa_fideo";
export interface Soup {
  id: SoupId; label: string; volumeMl: number; unit: string; visual: string; n: Nutrients; marginPct: number; source: Source; sourceRef: string; citation?: Citation;
  /** Plato completo del que se deriva la taza (referencia; «Armar mi almuerzo» NO lo suma). */
  fullPlate: { unit: string; n: Nutrients };
  provisional: true; weightState: "listo_para_consumir";
}
/** R-01 (bloque 2): en «Armar mi almuerzo» la sopa es una taza de entrada (≈ 250 ml). Se deriva del plato completo por volumen; el locro pierde antes el aguacate de la guarnición. */
export const ENTRADA_ML = 250;
const entrada = (full: Nutrients, fullMl: number, drop?: Nutrients): Nutrients => {
  const base = drop ? nn(full.kcal - drop.kcal, full.protein_g - drop.protein_g, full.carbs_g - drop.carbs_g, full.fat_g - drop.fat_g) : full;
  const k = ENTRADA_ML / fullMl; const r1 = (x: number) => Math.round(x * k * 10) / 10;
  const protein_g = r1(base.protein_g), carbs_g = r1(base.carbs_g), fat_g = r1(base.fat_g);
  return nn(Math.round(4 * protein_g + 4 * carbs_g + 9 * fat_g), protein_g, carbs_g, fat_g);
};
const cup = (id: SoupId, label: string, fullMl: number, fullUnit: string, full: Nutrients, visual: string, margin: number, ref: string, drop?: Nutrients): Soup =>
  ({ id, label, volumeMl: ENTRADA_ML, unit: "1 taza de entrada (≈ 250 ml)", visual, n: entrada(full, fullMl, drop), marginPct: margin, source: "derived-v3", sourceRef: ref, citation: SOUP_CITATION, fullPlate: { unit: fullUnit, n: full }, provisional: true, weightState: "listo_para_consumir" });
export const SOUPS: readonly Soup[] = [
  cup("sopa_almuerzo", "Sopa del almuerzo (verduras, fideo o papa)", 300, "1 plato hondo mediano (300 ml)", nn(142, 4.5, 22, 4), "Una taza de entrada, 1 cucharón", 15, `${DELTA}: dish_id 65 (plato de 300 ml) × 250/300`),
  cup("consome", "Consomé o caldo de pollo ligero", 300, "1 plato hondo mediano (300 ml)", nn(87, 7, 8, 3), "Una taza", 15, `${DELTA}: dish_id 66 (plato de 300 ml) × 250/300`),
  // v7 (Armar mi almuerzo): sopas de la vida real. Plato completo = tamaño Regular de la base auditada (platos 15, 19, 13).
  cup("caldo_bolas", "Caldo de bolas", 480, "1 plato hondo mediano con 1 bola de verde", nn(448, 24, 52, 16), "Una taza de entrada con media bola", 18, "base_datos_nutricional_ecuador.md: plato 15 (Regular, 480 ml) × 250/480"),
  cup("caldo_patas", "Caldo de patas", 450, "1 plato hondo mediano con mote", nn(378, 24, 38, 14.5), "Una taza de entrada con un poco de mote", 18, "base_datos_nutricional_ecuador.md: plato 19 (Regular, 450 ml) × 250/450"),
  cup("locro", "Locro de papa", 400, "1 plato hondo mediano con queso y aguacate", nn(396, 13.5, 46, 17.5), "Una taza de entrada, sin el aguacate", 18, "base_datos_nutricional_ecuador.md: plato 13 (Regular, 400 ml) menos ¼ de aguacate, × 250/400", nn(71, 0.8, 3.4, 6)),
  cup("sopa_fideo", "Sopa de fideo", 300, "1 plato hondo mediano (300 ml)", nn(142, 4.5, 22, 4), "Una taza de entrada, 1 cucharón", 15, "Igual que la sopa del almuerzo (verduras, fideo o papa): sin fila propia"),
];
