/**
 * Lo que Ahú le dice a la persona sobre sus datos (pantalla «Yo › Privacidad y datos»).
 * `COACH_SENDS` describe, grupo por grupo, el contexto que `buildContext` (apps/api/src/coach.ts) arma para el coach;
 * una prueba fija que cada campo del contexto real aparezca en exactamente un grupo, así el texto no puede quedar desactualizado.
 */
export const PRIVACY_NOTICE_VERSION = "privacidad-1.0";

export const PRIVACY_NOTICE: readonly { title: string; text: string }[] = [
  { title: "Qué datos pedimos", text: "Nombre, sexo, edad, estatura (opcional), tu experiencia con el ejercicio, dónde y cuánto entrenas, quién cocina, unas preguntas de salud y, si quieres, peso y cintura." },
  { title: "Para qué", text: "El sexo y la edad sirven para hablarte con el género correcto y para decidir qué preguntas de salud aplican (por ejemplo, embarazo). Las respuestas de salud solo sirven para elegir tu plan y cuidarte." },
  { title: "Quién lo ve", text: "Solo tú y el equipo responsable del piloto. Tus mensajes, síntomas y medidas no se usan en estadísticas generales ni se comparten con terceros." },
  { title: "Tus derechos", text: "Puedes descargar una copia de tus datos o borrar tu cuenta cuando quieras, aquí mismo." },
];

/** Cada grupo lista los campos de primer nivel del contexto del coach que describe. */
export const COACH_SENDS: readonly { label: string; keys: readonly string[] }[] = [
  { label: "Tu nombre, tu género gramatical, tu nivel de experiencia y los intentos anteriores que contaste.", keys: ["persona"] },
  { label: "Tu plan: días por semana, minutos, dónde entrenas, quién cocina y si ya aceptaste el plan.", keys: ["plan"] },
  { label: "Lo último que hiciste (por ejemplo, que volviste o que hiciste la versión corta), el experimento que elegiste para la semana y cuándo dijiste que se te cae el plan.", keys: ["behavior"] },
  { label: "Qué te toca hoy: la sesión, sus ejercicios, la semana de tu base, tu última sesión, si hay una molestia sin cerrar, la línea de «qué sigue» que ves en Hoy y cuántos platos guardaste esta semana.", keys: ["today"] },
  { label: "Cuántas sesiones hiciste, dejaste a medias o no hiciste en las últimas dos semanas, y tus regresos.", keys: ["recentSessions", "returns"] },
  { label: "Cómo prefieres manejar la comida, las decisiones que ya tomaste y las creencias que dijiste haber escuchado.", keys: ["foodMode", "decisionsMade", "heardBeliefs", "beliefDetected"] },
  { label: "Las fichas de «Aprender» que se relacionan con tu mensaje y, si elegiste contar, la referencia que calcula el motor.", keys: ["knowledge", "engineReference"] },
  { label: "El plato que el servidor reconoció en tu mensaje.", keys: ["plate"] },
  { label: "Lo que le pediste al coach que recuerde, solo si diste permiso.", keys: ["memory"] },
  { label: "Si hay una protección activa, y los datos del catálogo (días, minutos y ejercicios posibles) que no son personales.", keys: ["protectionActive", "relationshipStage", "availableDays", "availableMinutes", "knownSourceIds"] },
];
