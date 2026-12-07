/** Momentos de comida (v8). Se preseleccionan por la hora de Guayaquil (UTC-5, sin horario de verano). */
export const MOMENTS = ["desayuno", "almuerzo", "merienda", "piqueo"] as const;
export type Moment = (typeof MOMENTS)[number];
export const MOMENT_LABEL: Record<Moment, string> = { desayuno: "Desayuno", almuerzo: "Almuerzo", merienda: "Merienda", piqueo: "Piqueo" };
/** «Tu desayuno de hoy», «Guardar desayuno»… */
export const MOMENT_LOWER: Record<Moment, string> = { desayuno: "desayuno", almuerzo: "almuerzo", merienda: "merienda", piqueo: "piqueo" };
export const guayaquilHour = (d: Date): number => new Date(d.getTime() - 5 * 3_600_000).getUTCHours();
/** Antes de las 11, desayuno; de 11 a 16, almuerzo; de 16 a 22, merienda; después, piqueo. */
export const momentAt = (d: Date): Moment => { const h = guayaquilHour(d); return h < 11 ? "desayuno" : h < 16 ? "almuerzo" : h < 22 ? "merienda" : "piqueo"; };
export const isMoment = (x: unknown): x is Moment => typeof x === "string" && (MOMENTS as readonly string[]).includes(x);
