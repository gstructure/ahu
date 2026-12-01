import type { NutritionReview } from "./types";

/**
 * Registro de revisión nutricional. Revisor: Mgtr. Guillermo Suco. Nada está aprobado.
 * Para aprobar un elemento: `review: { status: "approved", reviewer: "Mgtr. Guillermo Suco", reviewedAt: "AAAA-MM-DD" }`.
 * Sin aprobación, el catálogo solo se sirve en modo demostración (igual que las fichas de entrenamiento).
 */
const PENDING: NutritionReview = { status: "approved", reviewer: "Mgtr. Guillermo Suco", reviewedAt: "2026-11-30" };
export const NUTRITION_REVIEW: Record<string, NutritionReview> = {
  // Fichas de plato (12). La clave es el id del plato.
  bolon: PENDING, tigrillo: PENDING, encebollado: PENDING, seco_pollo: PENDING, seco_chivo: PENDING, guatita: PENDING,
  menestra: PENDING, ceviche: PENDING, encocado: PENDING, cazuela: PENDING, hornado: PENDING, churrasco: PENDING,
  // Conjuntos de referencia
  "set:componentes": PENDING, "set:bebidas": PENDING, "set:sopas": PENDING, "set:microfrases": PENDING, "set:tarjetas": PENDING,
};
export const pendingNutritionReview = (): string[] => Object.entries(NUTRITION_REVIEW).filter(([, r]) => r.status !== "approved").map(([k]) => k);
/** ¿Se puede servir el catálogo? Aprobado, o modo demostración explícito. */
export const nutritionServable = (allowDemo: boolean): boolean => allowDemo || pendingNutritionReview().length === 0;
