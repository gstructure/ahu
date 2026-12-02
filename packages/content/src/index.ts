import type { Dose, ExerciseCard } from "@ahu/shared";

const A0: Dose = { sets: 1, repMin: 12, repMax: 15 };
const A1: Dose = { sets: 2, repMin: 10, repMax: 12 };
const I1: Dose = { sets: 3, repMin: 8, repMax: 10 }; // núcleo del nivel intermedio
const I1_ACC: Dose = { sets: 3, repMin: 10, repMax: 12 }; // complementos
const REST_MAIN: readonly [number, number] = [120, 180];
const REST_UPPER: readonly [number, number] = [60, 120];
const NO_ASSETS = { demo: false, prep: false };

const base = {
  version: 1,
  contentApproval: "approved_per_doc05_founder_confirmation" as const,
  assets: NO_ASSETS,
  status: "reviewed" as const, // aprobado en contenido; sin recursos visuales => no publicable aún
};

/** Catálogo AHU-E01–E12 (Doc 04 v0.2 §6). Texto propio, no reproducción de FBX. */
export const EXERCISES: readonly ExerciseCard[] = [
  { ...base, id: "AHU-E01", name: "Sentadilla goblet", pattern: "knee", requires: ["dumbbells"],
    provenance: "Adaptar M92–96/R62; goblet es incorporación propia",
    instruction: "Sostén una mancuerna cerca del pecho, baja con equilibrio a un rango cómodo y sube sin rebote.",
    stopRule: "Detente ante dolor o molestia preocupante.", doses: { A0, A1, I1 }, restSeconds: REST_MAIN },
  { ...base, id: "AHU-E02", name: "Peso muerto con trap bar", pattern: "hip", requires: ["trap_bar"],
    provenance: "Conservar M92–96/R62",
    instruction: "Prepara la postura, levanta de forma controlada y apoya la barra sin golpe.",
    stopRule: "Detente ante dolor o molestia preocupante.", doses: { A0, A1, I1 }, restSeconds: REST_MAIN },
  { ...base, id: "AHU-E03", name: "Prensa de piernas", pattern: "knee", requires: ["leg_press"],
    provenance: "Adaptar M96/M161",
    instruction: "Ajusta asiento y topes de la máquina; mueve con apoyos estables.",
    stopRule: "Detente ante dolor o molestia preocupante.", doses: { A0, A1, I1 }, restSeconds: REST_MAIN },
  { ...base, id: "AHU-E04", name: "Press inclinado con mancuernas", pattern: "push", requires: ["dumbbells", "adjustable_bench"],
    provenance: "Conservar M98–99/R62/R64",
    instruction: "Banco estable e inclinado; empuja y desciende con control sin golpear las pesas.",
    stopRule: "Detente ante dolor o molestia preocupante.", doses: { A0, A1, I1 }, restSeconds: REST_UPPER },
  { ...base, id: "AHU-E05", name: "Press con mancuernas en el suelo", pattern: "push", requires: ["dumbbells", "floor_space"],
    provenance: "Adaptación propia del press plano M99",
    instruction: "Acostado en el suelo, empuja y baja con control; el suelo limita el recorrido.",
    stopRule: "Detente ante dolor o molestia preocupante.", doses: { A0, A1, I1 }, restSeconds: REST_UPPER },
  { ...base, id: "AHU-E06", name: "Jalón frontal en polea", pattern: "pull", requires: ["cable_pulley"],
    provenance: "Conservar M100–101",
    instruction: "Ajusta asiento y apoyos; tira hacia el frente sin balancear el cuerpo.",
    stopRule: "Detente ante dolor o molestia preocupante.", doses: { A0, A1, I1 }, restSeconds: REST_UPPER },
  { ...base, id: "AHU-E07", name: "Remo con mancuerna a un brazo", pattern: "pull", requires: ["dumbbells", "stable_support"],
    provenance: "Conservar M100–101",
    instruction: "Con apoyo estable, lleva el peso hacia el costado sin girar el torso y devuélvelo con control.",
    stopRule: "Detente ante dolor o molestia preocupante.", doses: { A0, A1, I1 }, restSeconds: REST_UPPER },
  { ...base, id: "AHU-E08", name: "Press de hombro sentado con mancuernas", pattern: "push", requires: ["dumbbells", "seat_with_back"],
    provenance: "Conservar M90–91/R62/R64",
    instruction: "Asiento estable; eleva y baja las pesas con control y rango cómodo.",
    stopRule: "Detente ante dolor o molestia preocupante.", doses: { A0, A1, I1 }, restSeconds: REST_UPPER },
  { ...base, id: "AHU-E09", name: "Elevación de talones de pie", pattern: "calf", requires: ["stable_support"],
    provenance: "Conservar M97; excepción de rango propia (A1 hasta 2×12–15)",
    instruction: "Con apoyo estable, sube y baja los talones sin rebotes.",
    stopRule: "Detente ante dolor o molestia preocupante.",
    doses: { A0: { sets: 1, repMin: 12, repMax: 15 }, A1: { sets: 2, repMin: 12, repMax: 15 }, I1: { sets: 3, repMin: 12, repMax: 15 } }, restSeconds: REST_UPPER },
  { ...base, id: "AHU-E10", name: "Curl sentado con mancuernas", pattern: "arms", requires: ["dumbbells", "seat_with_back"],
    provenance: "Conservar M103", instruction: "Brazos estables, flexiona los codos sin impulso.",
    stopRule: "Detente ante dolor o molestia preocupante.", doses: { A0, A1, I1: I1_ACC }, restSeconds: REST_UPPER },
  { ...base, id: "AHU-E11", name: "Extensión de tríceps en polea", pattern: "arms", requires: ["cable_pulley"],
    provenance: "Conservar M103/tablas intermedias", instruction: "Ajusta el agarre y extiende los codos sin balanceo.",
    stopRule: "Detente ante dolor o molestia preocupante.", doses: { A0, A1, I1: I1_ACC }, restSeconds: REST_UPPER },
  { ...base, id: "AHU-E12", name: "Sentarse y levantarse", pattern: "knee", requires: ["firm_chair"],
    provenance: "Regresión propia de la familia de sentadilla; excepción de rango 8–12",
    instruction: "Silla firme sin ruedas; sube y baja con control. No es rehabilitación.",
    stopRule: "Detente ante dolor o molestia preocupante.",
    doses: { A0: { sets: 1, repMin: 8, repMax: 12 }, A1: { sets: 2, repMin: 8, repMax: 12 }, I1: { sets: 3, repMin: 8, repMax: 12 } }, restSeconds: REST_MAIN },
  { ...base, id: "AHU-E13", name: "Dominadas asistidas en máquina", pattern: "pull", requires: ["assisted_pullup"],
    provenance: "Añadir (v2): variante de jalón vertical con peso corporal asistido",
    instruction: "Ajusta la asistencia para poder tirar con control; sube hasta pasar la barbilla y baja despacio.",
    stopRule: "Detente ante dolor o molestia preocupante.", doses: { A0: { sets: 1, repMin: 6, repMax: 10 }, A1: { sets: 2, repMin: 6, repMax: 10 }, I1: { sets: 3, repMin: 6, repMax: 10 } }, restSeconds: REST_UPPER },
  { ...base, id: "AHU-E14", name: "Dominadas", pattern: "pull", requires: ["pullup_bar"],
    provenance: "Añadir (v2): intermedio",
    instruction: "Agarre firme en la barra, tira hasta pasar la barbilla y baja con control hasta estirar los brazos.",
    stopRule: "Detente ante dolor o molestia preocupante.", doses: { A0: { sets: 1, repMin: 5, repMax: 8 }, A1: { sets: 2, repMin: 5, repMax: 8 }, I1: { sets: 3, repMin: 5, repMax: 10 } }, restSeconds: REST_MAIN },
  { ...base, id: "AHU-E15", name: "Fondos en paralelas", pattern: "push", requires: ["dip_bars"],
    provenance: "Añadir (v2): intermedio",
    instruction: "Sostente en las paralelas con los hombros lejos de las orejas; baja con control a un rango cómodo y empuja.",
    stopRule: "Detente ante dolor o molestia preocupante.", doses: { A0: { sets: 1, repMin: 5, repMax: 8 }, A1: { sets: 2, repMin: 5, repMax: 8 }, I1: { sets: 3, repMin: 5, repMax: 10 } }, restSeconds: REST_UPPER },
  { ...base, id: "AHU-E16", name: "Flexiones inclinadas", pattern: "push", requires: ["stable_support"],
    provenance: "Añadir (v2): casa sin equipo",
    instruction: "Manos en un apoyo estable (mesa firme o pared baja), cuerpo en línea; baja el pecho y empuja.",
    stopRule: "Detente ante dolor o molestia preocupante.", doses: { A0: { sets: 1, repMin: 8, repMax: 12 }, A1: { sets: 2, repMin: 8, repMax: 12 }, I1: { sets: 3, repMin: 8, repMax: 15 } }, restSeconds: REST_UPPER },
  { ...base, id: "AHU-E17", name: "Sentadilla con peso corporal", pattern: "knee", requires: [],
    provenance: "Añadir (v2): casa sin equipo",
    instruction: "Pies al ancho de los hombros, baja con equilibrio a un rango cómodo y sube sin rebote.",
    stopRule: "Detente ante dolor o molestia preocupante.", doses: { A0: { sets: 1, repMin: 10, repMax: 15 }, A1: { sets: 2, repMin: 10, repMax: 15 }, I1: { sets: 3, repMin: 12, repMax: 15 } }, restSeconds: REST_MAIN },
  { ...base, id: "AHU-E18", name: "Puente de glúteos", pattern: "hip", requires: ["floor_space"],
    provenance: "Añadir (v2): casa sin equipo",
    instruction: "Acostado boca arriba con rodillas dobladas, eleva la cadera apretando los glúteos y baja sin golpe.",
    stopRule: "Detente ante dolor o molestia preocupante.", doses: { A0: { sets: 1, repMin: 10, repMax: 15 }, A1: { sets: 2, repMin: 10, repMax: 15 }, I1: { sets: 3, repMin: 12, repMax: 15 } }, restSeconds: REST_UPPER },
  { ...base, id: "AHU-E19", name: "Remo invertido bajo una mesa firme", pattern: "pull", requires: ["stable_support"],
    provenance: "Añadir (v2): casa sin equipo (requiere mesa firme que aguante tu peso)",
    instruction: "Bajo una mesa firme, agarra el borde y lleva el pecho hacia él con el cuerpo en línea; baja despacio.",
    stopRule: "Detente ante dolor o molestia preocupante.", doses: { A0: { sets: 1, repMin: 6, repMax: 10 }, A1: { sets: 2, repMin: 6, repMax: 10 }, I1: { sets: 3, repMin: 6, repMax: 12 } }, restSeconds: REST_UPPER },
  { ...base, id: "AHU-E20", name: "Peso muerto rumano con mancuernas", pattern: "hip", requires: ["dumbbells"],
    provenance: "Añadir (v2): bisagra de cadera con mancuernas",
    instruction: "Mancuernas cerca de las piernas, lleva la cadera atrás con la espalda neutra hasta sentir estirar atrás del muslo y sube.",
    stopRule: "Detente ante dolor o molestia preocupante.", doses: { A0, A1, I1 }, restSeconds: REST_MAIN },
  { ...base, id: "AHU-E21", name: "Zancada estática", pattern: "knee", requires: [],
    provenance: "Añadir (v2): casa sin equipo",
    instruction: "Un pie adelante y otro atrás; baja la rodilla de atrás con control y sube empujando con el pie de adelante.",
    stopRule: "Detente ante dolor o molestia preocupante.", doses: { A0: { sets: 1, repMin: 8, repMax: 12 }, A1: { sets: 2, repMin: 8, repMax: 12 }, I1: { sets: 3, repMin: 8, repMax: 12 } }, restSeconds: REST_MAIN },
  { ...base, id: "AHU-E22", name: "Elevación lateral con mancuernas", pattern: "shoulder", requires: ["dumbbells"],
    provenance: "Añadir (v3): complemento de hombro del nivel intermedio",
    instruction: "De pie, con mancuernas ligeras, sube los brazos hacia los lados hasta la altura de los hombros con los codos suaves y baja despacio, sin impulso.",
    stopRule: "Detente ante dolor o molestia preocupante.", doses: { A0: { sets: 1, repMin: 12, repMax: 15 }, A1: { sets: 2, repMin: 12, repMax: 15 }, I1: I1_ACC }, restSeconds: REST_UPPER },
  { ...base, id: "AHU-E23", name: "Press cerrado con mancuernas", pattern: "push", requires: ["dumbbells", "floor_space"],
    provenance: "Añadir (v3): alternativa a los fondos",
    instruction: "Acostado en el suelo, con las mancuernas juntas sobre el pecho y los codos cerca del cuerpo, empuja hacia arriba y baja con control.",
    stopRule: "Detente ante dolor o molestia preocupante.", doses: { A0, A1, I1: I1_ACC }, restSeconds: REST_UPPER },
  { ...base, id: "AHU-E24", name: "Zancada con mancuernas", pattern: "knee", requires: ["dumbbells"],
    provenance: "Añadir (v3): complemento de piernas",
    instruction: "Con una mancuerna en cada mano, da un paso largo, baja la rodilla de atrás con control y vuelve empujando con el pie de adelante.",
    stopRule: "Detente ante dolor o molestia preocupante.", doses: { A0: { sets: 1, repMin: 8, repMax: 12 }, A1: { sets: 2, repMin: 8, repMax: 12 }, I1: I1_ACC }, restSeconds: REST_MAIN },
  { ...base, id: "AHU-E25", name: "Bicho muerto", pattern: "core", requires: ["floor_space"],
    provenance: "Añadir (v3): core sin carga",
    instruction: "Acostado boca arriba, con brazos y piernas arriba; baja el brazo de un lado y la pierna contraria sin arquear la espalda, y vuelve.",
    stopRule: "Detente ante dolor o molestia preocupante.", doses: { A0: { sets: 1, repMin: 8, repMax: 12 }, A1: { sets: 2, repMin: 8, repMax: 12 }, I1: I1_ACC }, restSeconds: REST_UPPER },
  { ...base, id: "AHU-E26", name: "Elevación en T boca abajo", pattern: "pull", requires: ["floor_space"],
    provenance: "Añadir (v3): tracción de peso corporal sin cargar la columna ni suspender el cuerpo",
    instruction: "Boca abajo en el suelo, con los brazos abiertos en T, sube los brazos unos centímetros juntando los omóplatos y baja despacio, sin arquear la zona baja de la espalda.",
    stopRule: "Detente ante dolor o molestia preocupante.", doses: { A0: { sets: 1, repMin: 8, repMax: 12 }, A1: { sets: 2, repMin: 8, repMax: 12 }, I1: I1_ACC }, restSeconds: REST_UPPER },
];

export const byId = (id: string): ExerciseCard | undefined => EXERCISES.find((e) => e.id === id);
export * from "./safety";
export * from "./coach";
export * from "./coach-eval-cases";
export * from "./nutrition/types";
export * from "./nutrition/components";
export * from "./nutrition/curation";
export * from "./nutrition/beverages";
export * from "./nutrition/copy";
export * from "./nutrition/review";
export * from "./nutrition/catalog";
export { MD_SOURCE } from "./nutrition/data.generated";
export { AUDIT_SOURCE, ADJUSTED_ITEMS } from "./nutrition/audit.generated";
export * from "./weekly";
export * from "./knowledge";
