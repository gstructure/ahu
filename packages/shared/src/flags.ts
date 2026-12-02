/**
 * Banderas de funciones (encargo v2). Los valores por defecto viven aquí; se pueden cambiar SIN volver a desplegar el código
 * con la variable de entorno `AHU_FLAGS` (JSON, p. ej. `{"priceTest":false}`) y reiniciando el servicio.
 * Los textos de SEGURIDAD nunca dependen de estas banderas.
 */
export const DEFAULT_FLAGS = {
  /** Fichas de ejercicio con instrucciones escritas aunque falten los recursos visuales (revisión pendiente, con etiqueta). */
  exerciseTextOnly: true,
  /** Fichas de plato nuevas con la etiqueta «en revisión» aunque R-01 aún no las apruebe. */
  nutritionShowPendingDishes: true,
  /** Nivel intermedio (I1) para quien entrena hace 6 meses o más. Apagado: esas personas empiezan en A1. */
  intermediateLevel: true,
  /** «Versión de 15 minutos» en Hoy. */
  minimalSession: true,
  /** Prueba de precio A/B (4,99 / 9,99 / 14,99). Apagada por defecto en el Alfa: todas las personas ven 14,99 como hipótesis; el precio se explora con la encuesta de precio. */
  priceTest: false,
  /** Guía de porciones con la mano en el modo visual (brújula sin conteo). */
  handGuide: true,
} as const;
export type Flags = { -readonly [K in keyof typeof DEFAULT_FLAGS]: boolean };
export type FlagName = keyof Flags;

/** Estado vivo: el servidor lo fija al arrancar; la web lo recibe de `/meta`. */
export const FLAGS: Flags = { ...DEFAULT_FLAGS };

/** Aplica los cambios de un JSON; ignora claves desconocidas y valores que no son booleanos. Nunca lanza. */
export function parseFlags(raw: string | undefined | null): Flags {
  const out: Flags = { ...DEFAULT_FLAGS };
  if (!raw) return out;
  try {
    const j = JSON.parse(raw) as Record<string, unknown>;
    for (const k of Object.keys(DEFAULT_FLAGS) as FlagName[]) if (typeof j[k] === "boolean") out[k] = j[k] as boolean;
  } catch { /* JSON inválido: se queda con los valores por defecto */ }
  return out;
}
export function setFlags(f: Partial<Flags>): void { Object.assign(FLAGS, f); }
