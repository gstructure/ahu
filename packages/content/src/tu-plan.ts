import { PLAN_BREAKS_LABEL, type PlanBreaks } from "@ahu/shared";

/**
 * «Tu plan» (v8): lo que el plan hace por el punto difícil que la persona contó en el onboarding («¿Cuándo se te suele caer el plan?»).
 * Textos del producto; la voz queda para revisión del fundador (docs/REVISION_VOZ.md si existe, si no, DECISIONES).
 */
export const PLAN_BREAK_PLAN: Record<PlanBreaks, { title: string; why: string }> = {
  salgo_tarde: { title: PLAN_BREAKS_LABEL.salgo_tarde, why: "Por eso cada sesión tiene una versión corta de unos 15 minutos para los días en que sales tarde, y no pasa nada por usarla." },
  fines_de_semana: { title: "Los fines de semana", why: "Por eso tu plan no pone entreno el sábado temprano, y el domingo revisas la semana en 2 minutos." },
  como_fuera: { title: PLAN_BREAKS_LABEL.como_fuera, why: "Por eso en Comer están los platos de aquí y registrar lo que comiste fuera toma un par de toques, sin pesar nada." },
  sin_resultados: { title: PLAN_BREAKS_LABEL.sin_resultados, why: "Por eso tu base cuenta lo que haces (entrenos, regresos, decisiones) y no solo lo que marca la báscula." },
  me_salto_un_dia: { title: PLAN_BREAKS_LABEL.me_salto_un_dia, why: "Por eso un día perdido no borra la semana: hay versión corta, y si pasas varios días, regresas con 10 minutos." },
};
/** Si la persona no contó nada, la tarjeta lleva a la pregunta. */
export const PLAN_BREAK_ASK = { title: "Cuéntanos cuándo se te cae", why: "Con eso ajustamos el plan a tu punto difícil." };

/** R-01, v8.1: se muestra debajo de «Calorías y macros» (onboarding) y una vez en la tarjeta COMIDA de Tu plan. Texto tal como lo da R-01. */
export const ENERGY_CARE_LINE = "Estas referencias son para adultos sanos. Si tienes enfermedad de los riñones, diabetes con insulina u otra condición médica, sigue las metas de tu médico o nutricionista.";
/** Tu plan, cuando el conteo está apagado por embarazo, posparto o lactancia (una línea, sin juicio). */
export const PREGNANCY_COUNT_LINE = "Durante el embarazo, el posparto o la lactancia no contamos calorías ni usamos meta de déficit; tu comida se ve con la mano.";
