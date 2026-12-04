/** Textos de la sesión: cuestionario «Algo me duele» y «Cambiar ejercicio». Los de dolor quedan `pending` de revisión (REVISION_TEXTOS_SEGURIDAD.md). */
export const PAIN_ZONES: [string, string][] = [["foot_ankle", "Pie o tobillo"], ["knee", "Rodilla"], ["hip", "Cadera"], ["low_back", "Espalda baja"], ["neck_upper_back", "Cuello o espalda alta"], ["shoulder", "Hombro"], ["elbow_wrist", "Codo o muñeca"], ["other", "Otra zona"]];
export const PAIN_KINDS: [string, string, string][] = [
  ["cansancio", "Cansancio o ardor del músculo", "Se siente como trabajo, no como daño"],
  ["punzante", "Punzante o pellizco", "Un dolor puntual, agudo"],
  ["articulacion", "En una articulación", "Rodilla, hombro, cadera, tobillo…"],
  ["hinchazon", "Con hinchazón", "Se ve o se siente inflamado"],
  ["fuerte", "Fuerte, de golpe o con otros síntomas", "Mareo, hormigueo, no puedo mover…"],
];
export const zoneLabel = (z: string) => PAIN_ZONES.find(([k]) => k === z)?.[1] ?? "esa zona";
export const SWAP_REASONS: [string, string][] = [["no_equipment", "No hay el equipo"], ["busy", "Está ocupado"], ["dislike", "No me gusta"]];
/** Después de sacar el ejercicio: qué pasa (descriptivo, sin elogios y sin diagnosticar). */
export const painNote = (name: string, zone: string) =>
  `Dejo «${name}» fuera por hoy y anoto la molestia (${zoneLabel(zone).toLowerCase()}). El cansancio de los días siguientes es normal; un dolor punzante, en una articulación, con hinchazón o que empeora, no. Si sigue en un par de días o te duele al caminar, consúltalo con un profesional.`;
