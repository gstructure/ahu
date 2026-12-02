/**
 * Banderas de funciones (encargo v2, principio 8: un contenido con revisión pendiente se muestra con etiqueta, no se oculta).
 * Se cambian aquí, en un solo lugar. Los textos de SEGURIDAD nunca dependen de estas banderas.
 */
export const FLAGS = {
  /** Muestra las fichas de ejercicio con instrucciones escritas aunque falten los recursos visuales y la revisión esté pendiente. */
  exerciseTextOnly: true,
  /** Muestra las fichas de plato nuevas con la etiqueta «en revisión» aunque R-01 aún no las apruebe (los conjuntos de referencia siguen siendo la compuerta). */
  nutritionShowPendingDishes: true,
} as const;
export type FlagName = keyof typeof FLAGS;
