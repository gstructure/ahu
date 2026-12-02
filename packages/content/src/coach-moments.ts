import type { Review } from "./safety";

/**
 * Banco de los seis momentos en que el coach habla primero (Manual del Coach v0.2 §7).
 * Los textos los elige el MOTOR de forma determinista (sin llamar al modelo): predecibles, baratos y seguros.
 * Ninguno es una notificación (aparecen cuando la persona abre la app), ninguno habla de ausencia, rachas ni mensajes de nostalgia por la ausencia.
 * `foodLinked`: habla de comida, peso o conteo; bajo protección D10 solo salen las variantes sin ese vínculo.
 * Todas están `pending` hasta que Guillermo las revise (docs/REVISION_CONOCIMIENTO.md).
 */
export type CoachMomentId = "minuto" | "lunes" | "regreso" | "complicacion" | "revision" | "piedra";
export interface MomentVariant { id: string; text: string; foodLinked: boolean; review: Review }
const PENDING: Review = { status: "pending", reviewer: null, reviewedAt: null };
const v = (id: string, text: string, foodLinked = false): MomentVariant => ({ id, text, foodLinked, review: PENDING });

export const COACH_MOMENTS: Record<CoachMomentId, { where: string; when: string; variants: MomentVariant[] }> = {
  minuto: {
    where: "Hoy", when: "Una vez al día, como máximo",
    variants: [
      v("minuto_1", "¿Lo vemos en un minuto? Es sobre «{title}».", true),
      v("minuto_2", "Un minuto con tu coach: «{title}». Tú decides si lo abrimos.", true),
      v("minuto_3", "Hoy toca un tema corto: «{title}». Por hoy, solo eso.", true),
      v("minuto_4", "Escuchaste algo sobre «{title}». Veamos qué dice la evidencia, en un minuto.", true),
    ],
  },
  lunes: {
    where: "Hoy, el lunes", when: "Después de un fin de semana con poco registro",
    variants: [
      v("lunes_1", "El fin de semana fue fin de semana. Hoy toca la sesión {letter}, normal."),
      v("lunes_2", "Lunes sin castigo: hoy toca tu sesión {letter}, tal como estaba. Por hoy, solo eso."),
      v("lunes_3", "Empieza la semana. Hoy toca tu sesión {letter}; lo del fin de semana ya pasó."),
      v("lunes_4", "No se cobra el fin de semana. Hoy: sesión {letter}, y listo."),
    ],
  },
  regreso: {
    where: "Progreso y Hoy", when: "Al volver tras 3 días o más sin sesión",
    variants: [
      v("regreso_1", "Volviste. Es tu regreso número {n}: lo que importa es volver."),
      v("regreso_2", "Regreso número {n}. No empiezas de cero: retomas con lo que ya hiciste."),
      v("regreso_3", "Volviste, y eso es lo que cuenta. Van {n} regresos."),
      v("regreso_4", "Otro regreso, el {n}. Hoy, solo la sesión; lo demás puede esperar."),
    ],
  },
  complicacion: {
    where: "Hoy", when: "Cuando la persona toca un chip de «Se me complicó el día»",
    variants: [
      v("complicacion_1", "Salir tarde pasa. Hoy va la versión de 15 minutos y cuenta como día cumplido."),
      v("complicacion_2", "Un día complicado no es un día perdido. Hoy elegimos lo que sí cabe."),
      v("complicacion_3", "Se complicó, y está bien. Lo que sí cabe hoy cuenta."),
      v("complicacion_4", "Hay días así. Hacemos lo pequeño y mañana sigue el plan normal."),
    ],
  },
  revision: {
    where: "Revisión", when: "Una vez por semana",
    variants: [
      v("revision_1", "Esta semana aprendiste {learned} y elegiste {decided}. ¿Te funcionó?", true),
      v("revision_2", "Mirando la semana: aprendiste {learned}; decidiste {decided}. ¿Lo mantenemos o lo cambiamos?", true),
      v("revision_3", "Aprendiste {learned}. Decidiste {decided}. Tú dices si seguimos así o probamos otra opción dos semanas.", true),
    ],
  },
  piedra: {
    where: "Progreso · Tu base", when: "Al tomar una decisión o resolver un mito",
    variants: [
      v("piedra_1", "Una piedra más en tu base. Van {n} de {total}."),
      v("piedra_2", "Sumaste una piedra. {n} de {total}."),
      v("piedra_3", "Tu base crece: {n} de {total} piedras."),
      v("piedra_4", "Otra piedra, la {n} de {total}. Sin prisa."),
    ],
  },
};

const hash = (s: string): number => { let h = 0x811c9dc5; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 0x01000193) >>> 0; } return h; };

/** Elige una variante de forma determinista: misma persona y mismo día, mismo texto. Bajo D10 (`d10`) solo variantes sin vínculo con comida o peso. */
export function momentText(id: CoachMomentId, opts: { seed: string; d10?: boolean; vars?: Record<string, string | number> }): string | null {
  const pool = COACH_MOMENTS[id].variants.filter((x) => !(opts.d10 && x.foodLinked));
  if (!pool.length) return null;
  const pick = pool[hash(`${opts.seed}|${id}`) % pool.length]!;
  return pick.text.replace(/\{(\w+)\}/g, (_, k: string) => String(opts.vars?.[k] ?? ""));
}
