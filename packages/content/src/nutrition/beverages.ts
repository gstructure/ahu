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
      stevia: nn(4, 0, 1, 0), steviaNote: "Supuesto de demostración: 1 sobre de endulzante (~4 kcal, 1 g de carbohidratos); falta ficha del producto.",
    },
  },
  { id: "cola", label: "Cola normal", volumeMl: 300, unit: "1 vaso grande o botella personal (300 ml)", visual: "Un vaso grande o botella personal", n: nn(126, 0, 31.5, 0), marginPct: 8, source: "delta-v1", sourceRef: `${DELTA}: dish_id 64`, ...q(64) },
];

export interface Soup { id: "sopa_almuerzo" | "consome"; label: string; volumeMl: number; unit: string; visual: string; n: Nutrients; marginPct: number; source: Source; sourceRef: string; citation?: Citation }
export const SOUPS: readonly Soup[] = [
  { id: "sopa_almuerzo", label: "Sopa del almuerzo (verduras, fideo o papa)", volumeMl: 300, unit: "1 plato hondo mediano (300 ml)", visual: "Un plato hondo mediano, 1½ cucharones", n: nn(142, 4.5, 22, 4), marginPct: 12, source: "delta-v1", sourceRef: `${DELTA}: dish_id 65`, ...q(65) },
  { id: "consome", label: "Consomé o caldo de pollo ligero", volumeMl: 300, unit: "1 plato hondo mediano (300 ml)", visual: "Una taza grande o plato hondo mediano", n: nn(87, 7, 8, 3), marginPct: 12, source: "delta-v1", sourceRef: `${DELTA}: dish_id 66`, ...q(66) },
];
