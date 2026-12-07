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
const RAW: readonly Omit<ExerciseCard, "restTips">[] = [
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
  { ...base, id: "AHU-E20", name: "Peso muerto rumano con mancuernas", pattern: "hip", requires: ["dumbbells"],
    provenance: "Añadir (v2): bisagra de cadera con mancuernas",
    instruction: "Mancuernas pegadas a los muslos y rodillas un poco flojas: lleva la cadera hacia atrás hasta sentir estirar atrás del muslo y sube. Detén la bajada cuando tu cadera deje de ir hacia atrás, antes de que la espalda se redondee.",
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
  { ...base, id: "AHU-E27", name: "Remo con toalla en la puerta", pattern: "pull", requires: ["firm_door"],
    provenance: "Añadir (v8.1): casa sin equipo; reemplaza al remo bajo la mesa (R-01, 2026-12-06)",
    instruction: "Una toalla anudada pasa por encima de una puerta cerrada; sujeta los dos extremos, inclínate hacia atrás con los brazos estirados y tira llevando los codos hacia atrás. Tira siempre hacia el lado en que la puerta cierra contra el marco.",
    stopRule: "Detente ante dolor o molestia preocupante.", doses: { A0: { sets: 1, repMin: 8, repMax: 12 }, A1: { sets: 2, repMin: 8, repMax: 12 }, I1: { sets: 3, repMin: 8, repMax: 12 } }, restSeconds: REST_UPPER },
  { ...base, id: "AHU-E28", name: "Remo a una mano con mochila", pattern: "pull", requires: ["stable_support"],
    provenance: "Añadir (v8.1): casa sin equipo; reemplaza al remo bajo la mesa (R-01, 2026-12-06)",
    instruction: "Inclinado con una mano apoyada en una silla o en la cama, sujeta una mochila con peso (o un botellón de agua) con la otra mano y llévala hacia la cadera; baja despacio.",
    stopRule: "Detente ante dolor o molestia preocupante.", doses: { A0: { sets: 1, repMin: 8, repMax: 12 }, A1: { sets: 2, repMin: 8, repMax: 12 }, I1: { sets: 3, repMin: 8, repMax: 12 } }, restSeconds: REST_UPPER },
];

/** Durante el descanso, la sesión enseña: por qué este ejercicio, qué se siente bien hecho y por qué este rango. */
const REST_TIPS: Record<string, string[]> = {
  "AHU-E01": ["Por qué la sentadilla goblet: la mancuerna al frente te ayuda a mantener el torso derecho y a bajar con equilibrio.", "Bien hecha se siente el trabajo en muslos y glúteos, no en la espalda baja.", "Un rango de 10–15 repeticiones te deja aprender el movimiento sin llegar al límite."],
  "AHU-E02": ["La trap bar reparte la carga y es una forma cómoda de aprender la bisagra de cadera.", "Bien hecho se siente en glúteos y parte de atrás del muslo, con la espalda larga.", "Pocas repeticiones con control valen más que muchas con prisa."],
  "AHU-E03": ["La prensa te deja entrenar piernas con la espalda apoyada: ideal para aprender sin cargar la columna.", "Baja hasta donde sientas control y sube sin bloquear las rodillas de golpe.", "Las repeticiones medias dan estímulo sin cansar las articulaciones."],
  "AHU-E04": ["El press inclinado trabaja pecho y hombro a la vez y es más amable con el hombro que el plano pesado.", "Bien hecho se siente el pecho trabajar y los codos bajan a un ángulo cómodo.", "El rango de 10–12 repeticiones permite técnica limpia con una carga que puedas controlar."],
  "AHU-E05": ["En el suelo el recorrido se limita solo: es una forma segura de empujar con mancuernas en casa.", "Baja hasta que los codos toquen suave el suelo y sube sin rebotar.", "Con margen de 2–3 repeticiones aprendes el movimiento sin llegar al agotamiento."],
  "AHU-E06": ["El jalón trabaja la espalda ancha y te prepara para las dominadas.", "Bien hecho se siente la espalda tirar, no el cuello ni los brazos solamente.", "Un rango medio te deja sentir el músculo en cada repetición."],
  "AHU-E07": ["El remo a un brazo trabaja espalda y deja el torso apoyado y estable.", "Lleva el codo hacia la cadera y siente el omóplato moverse; el torso no gira.", "El rango de 10–12 repeticiones es suficiente para progresar sin perder la técnica."],
  "AHU-E08": ["El press sentado trabaja los hombros con la espalda apoyada, que ayuda a estabilizarte.", "Bien hecho se siente el hombro y el pecho no se arquea; el rango es cómodo, sin forzar arriba.", "Pesos moderados y más repeticiones cuidan el hombro."],
  "AHU-E09": ["Las pantorrillas responden a más repeticiones; por eso este ejercicio usa un rango más alto.", "Sube lento hasta la punta y baja estirando, sin rebotes.", "Un apoyo estable te deja concentrarte en el movimiento."],
  "AHU-E10": ["El curl sentado quita el balanceo y deja el trabajo en el bíceps.", "Bien hecho se siente en el brazo; los codos se quedan cerca del cuerpo.", "Rangos de 10–12 repeticiones son suficientes para un brazo pequeño."],
  "AHU-E11": ["La extensión en polea trabaja el tríceps, que empuja casi todo lo que haces en press.", "Los codos quedan pegados al cuerpo y solo se mueve el antebrazo.", "Un peso que puedas controlar vale más que uno que te haga balancearte."],
  "AHU-E12": ["Sentarse y levantarse de una silla es la base de la sentadilla y una función del día a día.", "Sube empujando con los pies al piso y baja controlando; sin dejarte caer.", "Un rango amplio de repeticiones te deja practicar el movimiento con seguridad."],
  "AHU-E13": ["La máquina asistida te deja practicar la dominada con una ayuda que vas reduciendo.", "Tira llevando los codos hacia abajo; la barbilla pasa la barra sin encoger los hombros.", "Un rango de 6–10 repeticiones con ayuda construye la fuerza para quitar la asistencia."],
  "AHU-E14": ["La dominada es de los mejores ejercicios de espalda y brazo con el propio peso.", "Bien hecha se siente la espalda tirar y el cuerpo sube sin balancearse.", "Pocas repeticiones buenas valen más que muchas con impulso."],
  "AHU-E15": ["Los fondos trabajan pecho, hombro y tríceps; por eso piden hombros sanos y buen control.", "Baja hasta que tus codos formen un ángulo recto; no más. Si el hombro molesta, para y cambia al press cerrado.", "Rango corto de repeticiones: la técnica manda."],
  "AHU-E16": ["Las flexiones inclinadas bajan la carga del empuje para aprender el movimiento sin pesas.", "Cuerpo en línea de la cabeza a los talones y pecho hacia el apoyo.", "A medida que te sea fácil, baja la inclinación del apoyo."],
  "AHU-E17": ["La sentadilla con tu peso es la mejor forma de aprender el patrón antes de cargar.", "Rodillas siguiendo la dirección de los pies y talones apoyados.", "Más repeticiones con buen control entrenan resistencia y técnica."],
  "AHU-E18": ["El puente de glúteos activa el glúteo sin cargar la espalda.", "Aprieta arriba un segundo; deberías sentirlo en el glúteo, no en la zona lumbar.", "Rangos altos de repeticiones funcionan bien para este ejercicio."],
  "AHU-E20": ["El peso muerto rumano enseña la bisagra de cadera, base de levantar bien del suelo.", "Bien hecho se siente estirar atrás del muslo y la espalda se queda larga y neutra.", "Un rango de 8–12 repeticiones con peso moderado cuida la espalda."],
  "AHU-E21": ["La zancada estática trabaja una pierna a la vez y mejora el equilibrio.", "El torso queda derecho y la rodilla de adelante sigue la dirección del pie.", "Un rango medio te deja aprender sin cansar la rodilla."],
  "AHU-E22": ["La elevación lateral aísla el hombro lateral y se hace con poco peso.", "Sube hasta la altura de los hombros sin encogerlos; el control manda sobre el peso.", "Más repeticiones con carga ligera protegen la articulación."],
  "AHU-E23": ["El press cerrado carga el tríceps y es una alternativa a los fondos cuando el hombro no está listo.", "Codos cerca del cuerpo; baja hasta que toquen suave el suelo.", "Rango medio con peso que controles."],
  "AHU-E24": ["La zancada con mancuernas suma trabajo de piernas con equilibrio.", "Paso largo, torso derecho y rodilla de adelante sobre el pie.", "Rango medio para cuidar las rodillas."],
  "AHU-E25": ["El bicho muerto entrena el core sin cargar la columna.", "La zona baja de la espalda se mantiene pegada al suelo mientras mueves brazo y pierna.", "Movimientos lentos valen más que rápidos."],
  "AHU-E27": ["El remo con toalla es una tracción horizontal que usa tu propio peso y una puerta firme.", "Tira siempre hacia el lado en que la puerta cierra contra el marco; con los pies cerca de la puerta es más fácil.", "Codos hacia atrás y pecho abierto; baja despacio."],
  "AHU-E28": ["El remo a una mano con mochila trabaja la espalda con un peso que ya tienes en casa.", "Lleva el codo hacia la cadera, sin girar el torso; la mano libre te sostiene.", "Si pesa poco, sube las repeticiones; si pesa mucho, cambia por una mochila más ligera."],
  "AHU-E26": ["La elevación en T trabaja los músculos que sostienen los hombros hacia atrás.", "Sube pocos centímetros juntando los omóplatos; no hace falta subir mucho.", "Un rango medio y control bastan para este ejercicio."],
};

export const EXERCISES: readonly ExerciseCard[] = RAW.map((c) => ({ ...c, restTips: REST_TIPS[c.id] ?? [] }));

export const byId = (id: string): ExerciseCard | undefined => EXERCISES.find((e) => e.id === id);
export * from "./safety";
export * from "./consent";
export * from "./coach";
export * from "./coach-eval-cases";
export * from "./coach-moments";
export * from "./nutrition/types";
export * from "./nutrition/components";
export * from "./nutrition/curation";
export * from "./nutrition/colors";
export * from "./nutrition/beverages";
export * from "./nutrition/copy";
export * from "./nutrition/review";
export * from "./nutrition/catalog";
export * from "./nutrition/hands";
export * from "./nutrition/part-meta";
export { MD_SOURCE } from "./nutrition/data.generated";
export { AUDIT_SOURCE, ADJUSTED_ITEMS } from "./nutrition/audit.generated";
export * from "./weekly";
export * from "./knowledge";
export * from "./privacy";
export * from "./exercises/poses";
export * from "./exercises/sheets";
export * from "./tu-plan";
export * from "./r01-approvals";
