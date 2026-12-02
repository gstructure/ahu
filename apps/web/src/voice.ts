/** La voz de Ahú: español ecuatoriano, tuteo, y el género gramatical de la persona (nada de frases torcidas para esquivarlo). */
export interface Persona { sex?: "female" | "male" | null; name?: string | null }

/** `g(persona, "bienvenido", "bienvenida")`. Sin dato, el masculino (nunca se adivina por el nombre). */
export const g = (p: Persona | null | undefined, masc: string, fem: string): string => (p?.sex === "female" ? fem : masc);

/** Saludo según la hora de America/Guayaquil (UTC−5, sin horario de verano). */
export function saludo(now: Date = new Date(), name?: string | null): string {
  const h = new Date(now.getTime() - 5 * 3600_000).getUTCHours();
  const s = h < 12 ? "Buenos días" : h < 19 ? "Buenas tardes" : "Buenas noches";
  return name ? `${s}, ${name}.` : `${s}.`;
}
