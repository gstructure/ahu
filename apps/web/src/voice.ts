/** La voz de Ahú: español ecuatoriano, tuteo, y el género gramatical de la persona (nada de frases torcidas para esquivarlo). */
export interface Persona { sex?: "female" | "male" | null; name?: string | null }

/**
 * `g(persona, "bienvenido", "bienvenida", "te damos la bienvenida")`. Sin dato de sexo se usa la forma neutra (obligatoria):
 * nunca se adivina por el nombre ni se cae al masculino.
 */
export const g = (p: Persona | null | undefined, masc: string, fem: string, neutral: string): string => (p?.sex === "female" ? fem : p?.sex === "male" ? masc : neutral);

/** Saludo según la hora de America/Guayaquil (UTC−5, sin horario de verano). */
export function saludo(now: Date = new Date(), name?: string | null): string {
  const h = new Date(now.getTime() - 5 * 3600_000).getUTCHours();
  const s = h < 12 ? "Buenos días" : h < 19 ? "Buenas tardes" : "Buenas noches";
  return name ? `${s}, ${name}.` : `${s}.`;
}

const DIAS = ["DOMINGO", "LUNES", "MARTES", "MIÉRCOLES", "JUEVES", "VIERNES", "SÁBADO"];
const DIAS_MIN = ["domingo", "lunes", "martes", "miércoles", "jueves", "viernes", "sábado"];
const gye = (d: Date) => new Date(d.getTime() - 5 * 3600_000);
/** AAAA-MM-DD en America/Guayaquil. */
export const localDay = (d: Date): string => gye(d).toISOString().slice(0, 10);
export const weekdayName = (d: Date): string => DIAS_MIN[gye(d).getUTCDay()]!;
/** Lunes (AAAA-MM-DD) de la semana local de `d`. */
export function weekStart(d: Date): string {
  const g0 = gye(d); const back = (g0.getUTCDay() + 6) % 7;
  return new Date(g0.getTime() - back * 86_400_000).toISOString().slice(0, 10);
}
/** «MARTES · TU PRIMERA SEMANA» durante la primera semana; después, solo el día. */
export function dayLabel(now: Date, acceptedAt: string | null | undefined): string {
  const week = acceptedAt ? Math.max(1, Math.floor((Date.parse(`${weekStart(now)}T00:00:00Z`) - Date.parse(`${weekStart(new Date(acceptedAt))}T00:00:00Z`)) / (7 * 86_400_000)) + 1) : 1;
  return week === 1 ? `${DIAS[gye(now).getUTCDay()]} · TU PRIMERA SEMANA` : DIAS[gye(now).getUTCDay()]!;
}
