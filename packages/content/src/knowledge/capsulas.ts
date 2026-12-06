import type { KnowledgeCard, KnowledgeOption } from "@ahu/shared";
import { DAMAS_2016, GABAS, HU_2012, JOHNSTON_2014, MURAKI_2013, ROBERTS_2020, RUDDICK_2022, VUJOVIC_2022, WHO_SUGARS } from "./sources";

/**
 * Cinco fichas de comparación («para entender») que salen de las cápsulas de la auditoría de R-01 (docs/fuentes/R01_auditoria_2026-12-06.md, §4).
 * Formato: una línea, un minuto, cinco minutos, fuentes. Cierran con la decisión de la persona, sin una orden de «qué recomendamos».
 * El contenido factual es de R-01 y está aprobado; la VOZ (redacción final) está pendiente del fundador (docs/MUESTRA_VOZ.md).
 */
const APPROVED = { status: "approved", reviewer: "Revisor externo R-01", reviewedAt: "2026-12-06" } as const;
const INFO = "Es información para decidir; no cambia tu plan.";
const opt = (id: string, label: string, effort: 1 | 2 | 3, precision: 1 | 2 | 3, forWhom: string, risks: string): KnowledgeOption => ({ id, label, effort, precision, forWhom, risks, appEffect: INFO });
const card = (c: Omit<KnowledgeCard, "version" | "kind" | "review" | "d10Hidden" | "sensitive" | "verdict" | "evidenceLevel"> & Partial<Pick<KnowledgeCard, "d10Hidden" | "verdict" | "evidenceLevel">>): KnowledgeCard =>
  ({ version: 1, kind: "explainer", verdict: "depende", d10Hidden: false, sensitive: false, evidenceLevel: "media", review: APPROVED, ...c });

export const CAPSULAS: readonly KnowledgeCard[] = [
  card({
    id: "cap_cenar_tarde", topic: "comida", title: "¿Cenar tarde engorda?",
    question: "¿Has oído que el arroz o el pan después de las 6 de la tarde «se convierten en grasa» porque el metabolismo se apaga de noche?",
    identifyOptions: ["Sí, eso escuché", "No sé", "Creo que no"],
    short: "Tu cuerpo no apaga el gasto al anochecer; el horario cuenta por el hambre y el sueño, no porque el arroz engorde de noche.",
    layers: {
      oneMinute: "Con las mismas calorías totales, quienes comen más en la tarde-noche bajan lo mismo que quienes comen más temprano. Cenar muy tarde sí puede subir el hambre del día siguiente, bajar un poco el gasto en vigilia y dificultar el manejo de la glucosa. Por eso el horario importa, pero ningún alimento queda fuera por la hora.",
      fiveMinutes: "En ensayos controlados con las mismas calorías totales, el peso perdido fue similar con comidas más temprano o más tarde. Cenar muy tarde, en cambio, se asoció con más hambre al día siguiente, menor gasto en reposo y menor tolerancia a la glucosa. Opciones prácticas: cenar temprano y ligero suele favorecer el sueño, la digestión y el apetito, pero cuesta si sales tarde o entrenas de noche; cenar a las 8 o 9 con un carbohidrato moderado es práctico en rutinas laborales de aquí y repone la energía tras entrenar, siempre que no llegues con hambre extrema. Tú eliges el horario que encaje con tu jornada, tu descanso y tu entrenamiento, cuidando el total del día.",
      sources: [RUDDICK_2022, VUJOVIC_2022],
    },
    ecuadorExample: "Un seco de pollo a las 9 de la noche, después de salir del trabajo o del gimnasio, es una comida normal; lo que ayuda es no llegar con hambre extrema.",
    triggers: ["cenar tarde", "cena tarde", "despues de las 6", "metabolismo de noche", "carbohidratos de noche"],
    options: [
      opt("temprano", "Cenar temprano y ligero", 2, 2, "Quien termina pronto su jornada y quiere dormir liviano.", "Puede ser difícil si sales tarde del trabajo o entrenas de noche."),
      opt("tarde", "Cenar a las 8–9 con carbohidrato moderado", 1, 2, "Quien trabaja hasta tarde o entrena de noche.", "Conviene no llegar con hambre extrema y cuidar el sueño."),
    ],
  }),
  card({
    id: "cap_arroz_menestra", topic: "comida", title: "¿Arroz con menestra es «doble carbohidrato»?",
    question: "¿Conviene quitar la menestra o el arroz del almuerzo porque juntos suman «doble carbohidrato»?",
    identifyOptions: ["Sí, eso escuché", "No sé", "Creo que no"],
    short: "La menestra aporta fibra y proteína vegetal que completa al arroz; en vez de quitar un plato, se ajustan las proporciones.",
    layers: {
      oneMinute: "Las leguminosas (lenteja, fréjol, garbanzo) dan carbohidrato de digestión lenta, fibra y proteína vegetal que complementa al arroz; las guías alimentarias del Ecuador recomiendan comerlas con regularidad. Lo que se asocia con más riesgo de diabetes tipo 2 es el exceso diario de arroz blanco en porciones grandes, no el plato tradicional.",
      fiveMinutes: "Más menestra y media porción de arroz da más saciedad y fibra y menor carga glucémica conservando el plato de siempre. Solo arroz con proteína y vegetales es una opción más liviana si las leguminosas te caen pesadas. Porción completa de ambos es útil en jornadas físicamente exigentes o en días de entrenamiento fuerte. En el Constructor puedes editar cada parte por separado y ver cómo cambia tu plato. Antes que eliminar un plato de la cultura, ajustas proporciones; la decisión es tuya.",
      sources: [GABAS, HU_2012],
    },
    ecuadorExample: "Un almuerzo ejecutivo con menestra de lenteja, medio plato de arroz, pollo y ensalada sigue siendo el plato de siempre, con más fibra.",
    triggers: ["doble carbohidrato", "arroz con menestra", "quitar el arroz", "quitar la menestra"],
    options: [
      opt("mas_menestra", "Más menestra y media porción de arroz", 1, 2, "Quien busca más saciedad y fibra con el plato tradicional.", "Ninguno relevante; si te cae pesada, baja la porción."),
      opt("solo_arroz", "Solo arroz con proteína y vegetales", 1, 2, "Quien siente pesadez con las leguminosas.", "Menos fibra y proteína vegetal."),
      opt("completo", "Porción completa de ambos", 1, 2, "Jornadas físicamente exigentes o días de entrenamiento fuerte.", "Más energía de la que necesitas en un día tranquilo."),
    ],
  }),
  card({
    id: "cap_jugo_fruta", topic: "comida", title: "¿El jugo del almuerzo equivale a comer fruta?",
    question: "Si tomo el jugo natural del almuerzo, ¿ya reemplacé mi porción de fruta?",
    identifyOptions: ["Sí, es lo mismo", "No sé", "Creo que no es igual"],
    short: "Al licuar y cernir se pierde gran parte de la fibra: el jugo cuenta como una bebida con energía, no como sustituto de la fruta.",
    layers: {
      oneMinute: "La OMS clasifica el azúcar de los jugos de fruta como azúcar libre y sugiere limitarlo a menos del 10 % de la energía del día. Comer la fruta entera se asocia con menor riesgo de diabetes tipo 2; tomar jugo con frecuencia, con mayor riesgo. En los comedores, además, el jugo suele llevar 20–25 g de azúcar añadida.",
      fiveMinutes: "Agua en el almuerzo y fruta entera aparte (guineo, papaya, mandarina) da más saciedad, toda la fibra y ninguna caloría líquida invisible. Jugo natural sin azúcar o con stevia conserva el sabor con menos energía, aunque sacia menos que masticar la fruta. Jugo tradicional con azúcar se disfruta de vez en cuando, contándolo como parte de la energía de la comida. Alternar con agua o pedirlo sin azúcar es un cambio pequeño y sostenible; tú decides cuándo aplicarlo.",
      sources: [WHO_SUGARS, MURAKI_2013],
    },
    ecuadorExample: "Pedir el jugo de naranjilla sin azúcar y comer un guineo a media tarde te da más fibra y menos azúcar libre que dos vasos con azúcar.",
    triggers: ["jugo del almuerzo", "jugo natural", "jugo o fruta"],
    options: [
      opt("agua_fruta", "Agua en el almuerzo y fruta entera aparte", 2, 2, "Quien quiere saciedad y fibra completa.", "Pide planear la fruta aparte."),
      opt("jugo_sin_azucar", "Jugo natural sin azúcar o con stevia", 1, 2, "Quien no quiere renunciar al sabor.", "Sacia menos que masticar la fruta."),
      opt("jugo_azucar", "Jugo tradicional con azúcar", 1, 2, "Ocasiones en que lo disfrutas.", "Suma azúcar libre; cuéntalo como parte energética de la comida."),
    ],
  }),
  card({
    id: "cap_pesas_dolor", topic: "entrenamiento", title: "¿Las pesas ponen «tosca» a la mujer? ¿Si no duele no sirve?",
    question: "¿Entrenar con pesas hace ganar demasiado volumen a las mujeres? Y si no hay agujetas al día siguiente, ¿no funcionó la sesión?",
    identifyOptions: ["Sí, lo he oído", "No sé", "Creo que no"],
    short: "Mujeres y hombres ganan músculo en proporciones parecidas, pero un volumen extremo exige años y superávit deliberado; y el progreso se mide por técnica y constancia, no por el dolor.",
    layers: {
      oneMinute: "Con el mismo protocolo de fuerza, la hipertrofia relativa de mujeres y hombres es casi idéntica; como se parte de menos masa muscular y menos testosterona, llegar a un volumen extremo toma años de entrenamiento específico y comer en superávit a propósito. Y el músculo crece con tensión mecánica progresiva, no con el dolor: las agujetas no indican que la sesión haya sido mejor.",
      fiveMinutes: "Entrenar fuerza 2–3 veces por semana con progresión gradual mejora la salud ósea, la postura, la fuerza funcional y la composición corporal con bajo riesgo de lesión. Buscar agujetas en cada sesión sube la fatiga, dificulta la constancia semanal y aumenta el riesgo de molestias articulares sin mejores resultados. Evalúa tu progreso por técnica, cargas y constancia; tú marcas tu ritmo y, si aparece una molestia en una articulación, Ahú detiene la progresión de ese ejercicio.",
      sources: [ROBERTS_2020, DAMAS_2016],
    },
    ecuadorExample: "Dos o tres sesiones de fuerza por semana, subiendo un poco la carga cuando la técnica sale limpia, cambian tu cuerpo sin que ninguna sesión tenga que dejarte adolorida.",
    triggers: ["tosca", "ponerse grande", "si no duele", "agujetas", "no duele no sirve"],
    options: [
      opt("constante", "Fuerza 2–3 veces por semana con progresión gradual", 2, 3, "Casi todas las personas.", "Bajo si cuidas la técnica."),
      opt("agujetas", "Buscar agujetas en cada sesión", 3, 1, "Nadie en particular.", "Más fatiga, menos constancia y más riesgo de molestias articulares."),
    ],
  }),
  card({
    id: "cap_mano_o_contar", topic: "comida", title: "¿Guía con la mano o contar calorías y macros?",
    question: "¿Hace falta pesar cada comida y contar calorías para ver resultados reales?",
    identifyOptions: ["Sí, hay que pesar todo", "No sé", "Creo que no hace falta"],
    short: "El mejor método es el más liviano que puedas sostener: lo que más predice el éxito es la constancia, no el decimal.",
    layers: {
      oneMinute: "Hasta las tablas y las etiquetas tienen márgenes de error, y en los ensayos clínicos el mejor predictor de éxito a largo plazo es la adherencia sostenida, no la precisión. La escala de la mano de Ahú, inspirada en Precision Nutrition, crece con tu contextura y quita carga mental, a cambio de menos precisión fina.",
      fiveMinutes: "Guía visual con la mano: el menor esfuerzo, ideal para comer fuera de casa o si contar te estresa; es menos precisa para metas deportivas milimétricas. Referencia aproximada por plato: te ayuda a entender el efecto de las porciones y las preparaciones sin sumar todo el día. Contar calorías o macros: la máxima precisión para ajustar proteína y energía, pero cuesta tiempo y no conviene si te lleva a la obsesión. En Ahú puedes alternar entre la guía con la mano, la referencia por plato o el conteo cuando tu perfil lo permita; empieza por lo más liviano que puedas sostener un mes sin agotarte, y cámbialo cuando quieras.",
      sources: [JOHNSTON_2014],
    },
    ecuadorExample: "Comer un almuerzo de comedor y medirlo con la mano toma segundos; pesar el arroz y la menestra de cada día se vuelve cuesta arriba en una semana ocupada.",
    triggers: ["contar calorias", "pesar la comida", "macros", "con la mano", "escala de la mano"],
    options: [
      opt("mano", "Guía visual con la mano", 1, 1, "Quien come fuera con frecuencia o se estresa contando.", "Menos precisa para metas deportivas milimétricas."),
      opt("plato", "Referencia aproximada por plato", 2, 2, "Quien quiere entender el efecto de porciones y preparaciones.", "No suma el día completo."),
      opt("conteo", "Contar calorías o macros", 3, 3, "Quien necesita ajustar proteína y energía con precisión y no tiene antecedentes de obsesión con la comida.", "Más tiempo; no conviene si detona obsesión."),
    ],
  }),
];
