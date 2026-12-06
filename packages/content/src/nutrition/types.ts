/** Modelo del Constructor de Plato (Doc 01 §4, Doc 06 §8). Todo cálculo parte de cantidades FINALES de componentes. */
export interface Nutrients { kcal: number; protein_g: number; carbs_g: number; fat_g: number }
export type SizeCode = "P" | "M" | "G" | "XG";
export const SIZES: readonly SizeCode[] = ["P", "M", "G", "XG"];
export const SIZE_LABEL: Record<SizeCode, string> = { P: "Pequeña", M: "Regular", G: "Grande", XG: "Extra grande" };

/** Procedencia del valor. NINGUNA está validada: la revisión del responsable es una compuerta aparte. */
export type Source = "delta-v1" | "md-derived" | "demo-assumption" | "derived-v3";

/** Estado en que se pesa o mide la parte (FAO/INFOODS): sin esto un peso no se puede auditar. */
export type WeightState = "crudo" | "cocido" | "escurrido" | "frito" | "listo_para_consumir";
export const WEIGHT_STATES: readonly WeightState[] = ["crudo", "cocido", "escurrido", "frito", "listo_para_consumir"];
/** Gobernanza de datos (R-01): todo componente declara su peso o volumen, en qué estado, su alcohol y si el valor es provisional. */
export interface ComponentMeta {
  /** Peso final de la porción (g). Exactamente uno de `weightG` o `volumeMl`. */
  weightG?: number; volumeMl?: number;
  weightState: WeightState;
  /** Gramos de etanol de la porción (7 kcal/g). */
  alcoholG?: number;
  /** true = sin dato auditado: valor de trabajo que R-01 todavía no confirma. */
  provisional: boolean;
  /** Única excepción a «lo que se come no vale 0 kcal»: agua, té o café sin azúcar, bebida sin energía por composición o aliño sin aceite. */
  zeroKcalReason?: string;
}

export type { Citation } from "./audit.generated";
import type { Citation } from "./audit.generated";

export interface Component {
  id: string;
  label: string;
  /** Unidad de referencia visible (p. ej. «½ taza (100 g)»). */
  unit: string;
  perUnit: Nutrients;
  /** Margen asumido de variación (%). NO es un intervalo estadístico: ver Doc 06 §8.2. */
  marginPct: number;
  source: Source;
  sourceRef: string;
  /** Máximo de «yapa» (porciones extra) que se ofrece. */
  yapaMax: number;
  /** Cita del proveedor por valor (insumo, no aprobación). El chifle deriva de la base y no la tiene. */
  citation?: Citation;
}
export type FullComponent = Component & ComponentMeta;

export interface NutritionReview { status: "pending" | "approved"; reviewer: string | null; reviewedAt: string | null }
