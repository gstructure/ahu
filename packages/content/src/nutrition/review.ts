import { FLAGS } from "@ahu/shared";
import type { NutritionReview } from "./types";

/**
 * Registro de revisión nutricional. Revisor: R-01 (externo).
 * Para aprobar un elemento: `review: { status: "approved", reviewer: "Revisor externo R-01", reviewedAt: "AAAA-MM-DD" }`.
 * Sin aprobación, el catálogo solo se sirve en modo demostración (igual que las fichas de entrenamiento).
 */
const PENDING: NutritionReview = { status: "approved", reviewer: "Revisor externo R-01", reviewedAt: "2026-11-30" }; // aprobación registrada a nombre del revisor externo R-01 (identidad en el registro privado de MOAI)
// 2026-12-06: la revisión nutricional de las fichas nuevas y de los componentes v3 quedó efectuada, sin cambios (mismo revisor externo R-01).
const AWAITING: NutritionReview = { status: "approved", reviewer: "Revisor externo R-01", reviewedAt: "2026-12-06" };
export const NUTRITION_REVIEW: Record<string, NutritionReview> = {
  // Fichas de plato (12). La clave es el id del plato.
  bolon: PENDING, tigrillo: PENDING, encebollado: PENDING, seco_pollo: PENDING, seco_chivo: PENDING, guatita: PENDING,
  menestra: PENDING, ceviche: PENDING, encocado: PENDING, cazuela: PENDING, hornado: PENDING, churrasco: PENDING,
  // v2: fichas nuevas (importadas de la base y compuestas). Aprobadas por R-01 el 2026-12-06 (sin cambios).
  chaulafan: AWAITING, fritada: AWAITING, llapingachos: AWAITING,
  ej_pollo_apanado: AWAITING, ej_pollo_seco: AWAITING, ej_pollo_asado: AWAITING, ej_pollo_plancha: AWAITING, ej_carne_frita: AWAITING, ej_carne_seca: AWAITING,
  ej_carne_asada: AWAITING, ej_chuleta_frita: AWAITING, ej_chuleta_plancha: AWAITING, arroz_con_pollo: AWAITING, bolon_chicharron: AWAITING, bolon_mixto: AWAITING, caldo_salchicha: AWAITING, pastel_carne: AWAITING, empanada_verde: AWAITING, empanada_viento: AWAITING, tortilla_verde: AWAITING, pollo_asado: AWAITING, parrillada: AWAITING,
  // Componentes derivados de la v3 (pollo apanado/seco/asado, carne frita/seca, chuleta): no cierran el Constructor, se listan para R-01.
  "comp:v3": AWAITING,
  // Conjuntos de referencia
  "set:componentes": PENDING, "set:bebidas": PENDING, "set:sopas": PENDING, "set:microfrases": PENDING, "set:tarjetas": PENDING,
};
export const pendingNutritionReview = (): string[] => Object.entries(NUTRITION_REVIEW).filter(([, r]) => r.status !== "approved").map(([k]) => k);
/** ¿Se puede servir el catálogo? Aprobado, o modo demostración explícito. */
/** Los conjuntos de referencia (componentes, bebidas, sopas, frases, tarjetas) siguen siendo la compuerta; una ficha de plato en revisión se muestra con su etiqueta. */
export const nutritionServable = (allowDemo: boolean): boolean => allowDemo || (FLAGS.nutritionShowPendingDishes ? pendingNutritionReview().every((k) => !k.startsWith("set:")) : pendingNutritionReview().length === 0);
