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
/** «MARTES · SEMANA 2 DE BASE»: la semana cuenta desde el día en que aceptó su plan. */
export function dayLabel(now: Date, acceptedAt: string | null | undefined): string {
  const week = acceptedAt ? Math.max(1, Math.floor((Date.parse(`${weekStart(now)}T00:00:00Z`) - Date.parse(`${weekStart(new Date(acceptedAt))}T00:00:00Z`)) / (7 * 86_400_000)) + 1) : 1;
  return `${DIAS[gye(now).getUTCDay()]} · SEMANA ${week} DE BASE`;
}

export interface DaySession { letter: "A" | "B"; status: string; startedAt: string }
/**
 * Una línea armada con datos, sin modelo: lo que la persona hizo y lo que toca hoy.
 * Nunca culpa; una semana sin sesiones se cuenta como punto de partida.
 */
export function coachLine(p: { name?: string | null | undefined; now: Date; sessions: readonly DaySession[]; nextLetter: "A" | "B"; hasOpen: boolean; mondayQuiet?: boolean }): string {
  if (p.mondayQuiet && !p.hasOpen) return `El fin de semana fue fin de semana. Hoy toca la sesión ${p.nextLetter}, normal.`;
  if (p.hasOpen) return `Tu sesión ${p.nextLetter} sigue abierta. Puedes retomarla donde la dejaste.`;
  const done = p.sessions.filter((s) => s.status === "completed" || s.status === "partial").sort((a, b) => b.startedAt.localeCompare(a.startedAt));
  const last = done[0];
  const today = localDay(p.now);
  if (!last) return `Hoy toca la sesión ${p.nextLetter}${p.name ? `, ${p.name}` : ""}. Si hoy no se puede, también cuenta decidirlo.`;
  const when = localDay(new Date(last.startedAt));
  const dayTxt = when === today ? "Hoy" : `El ${weekdayName(new Date(last.startedAt))}`;
  const what = last.status === "completed" ? `hiciste la sesión ${last.letter} completa` : `hiciste una parte de la sesión ${last.letter}`;
  return when === today ? `Hoy ya ${what}. Eso cuenta. La ${p.nextLetter} te espera cuando quieras.` : `${dayTxt} ${what}. Hoy toca la ${p.nextLetter}.`;
}
