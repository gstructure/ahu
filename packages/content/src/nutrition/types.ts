/** Modelo del Constructor de Plato (Doc 01 §4, Doc 06 §8). Todo cálculo parte de cantidades FINALES de componentes. */
export interface Nutrients { kcal: number; protein_g: number; carbs_g: number; fat_g: number }
export type SizeCode = "P" | "M" | "G" | "XG";
export const SIZES: readonly SizeCode[] = ["P", "M", "G", "XG"];
export const SIZE_LABEL: Record<SizeCode, string> = { P: "Pequeña", M: "Regular", G: "Grande", XG: "Extra grande" };

/** Procedencia del valor. NINGUNA está validada: la revisión del responsable es una compuerta aparte. */
export type Source = "delta-v1" | "md-derived" | "demo-assumption" | "derived-v3";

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

export interface NutritionReview { status: "pending" | "approved"; reviewer: string | null; reviewedAt: string | null }
