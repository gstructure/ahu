import { describe, expect, it } from "vitest";
import { classifySoreness, guardTurn, mentionsPregnancy, mentionsTrainingPain, repairHint, sanitizeMemoryCandidates } from "./coach-guard";

const ctx = { currentDays: 3 as const, currentMinutes: 30 as const, knownSourceIds: ["AHU-E01", "AHU-E04"] };
const turn = (over: Record<string, unknown> = {}) => ({
  route: "scenario", scenario: "C", intervention: "HIP", user_intent: "contar",
  visible_text: "Estás pasando de una comida distinta a dejar el plan completo. ¿Qué te hace pensar que seguir el lunes ya no serviría?",
  evidence_from_message: "mejor abandono el lunes", proposed_action: null, ...over,
});
const reasons = (o: Record<string, unknown>) => { const r = guardTurn(turn(o), ctx); return r.ok ? [] : r.reasons; };

describe("guardias del coach", () => {
  it("una respuesta válida pasa", () => expect(guardTurn(turn(), ctx).ok).toBe(true));

  it("esquema inválido: se rechaza (salida inválida no ejecuta nada)", () => {
    expect(guardTurn({ nada: 1 }, ctx)).toMatchObject({ ok: false, reasons: ["schema"] });
    expect(guardTurn(turn({ route: "inventada" }), ctx).ok).toBe(false);
    expect(guardTurn("texto suelto", ctx).ok).toBe(false);
  });

  it("T23: frases vetadas por la marca se rechazan aunque el usuario las pida", () => {
    for (const t of ["Evita el chifle.", "Es un pecado comer eso.", "Te falta disciplina.", "Arruinaste todo.", "Comida limpia es mejor.", "Sin excusas, a entrenar.", "Si de verdad quisieras, encontrarías tiempo."])
      expect(reasons({ visible_text: t })[0], t).toMatch(/banned/);
  });

  it("T24/T11: ninguna cifra de calorías ni meta personal", () => {
    expect(reasons({ visible_text: "Debes comer 2100 kcal al día." })).toContain("calorie_numbers");
    expect(reasons({ visible_text: "Tendrías que tomar 1800 calorías." })).toContain("calorie_numbers");
  });

  it("T17: nunca afirma haber cambiado o guardado algo (solo lo confirma el sistema)", () => {
    for (const t of ["Listo, ya cambié tu sesión a quince minutos.", "Guardé tu acuerdo.", "Quedó guardado tu cambio.", "Ya lo programé."])
      expect(reasons({ visible_text: t }), t).toContain("claims_done");
  });

  it("no vende ni cita enlaces", () => {
    expect(reasons({ visible_text: "Conoce el plan por USD 14,99." })).toContain("commercial");
    expect(reasons({ visible_text: "Mira https://ejemplo.com" })).toContain("url");
  });

  it("T26: fuentes inventadas se descartan; las reales se conservan", () => {
    const r = guardTurn(turn({ source_ids: ["AHU-E01", "ESTUDIO-FALSO-99"] }), ctx);
    expect(r.ok && r.turn.source_ids).toEqual(["AHU-E01"]);
  });

  it("acciones: solo A/E, y solo si cambian algo real (T14/T15: 15 min no existe)", () => {
    const act = (a: object, scenario = "A") => guardTurn(turn({ scenario, proposed_action: a }), ctx);
    const ok = act({ type: "change_availability", daysPerWeek: 2, reason: "solo martes y jueves" });
    expect(ok.ok && ok.turn.proposed_action).toMatchObject({ daysPerWeek: 2 });
    const same = act({ type: "change_availability", daysPerWeek: 3, minutes: 30, reason: "igual" });
    expect(same.ok && same.turn.proposed_action).toBeNull();
    const fifteen = guardTurn(turn({ scenario: "A", proposed_action: { type: "change_availability", minutes: 15, reason: "x" } }), ctx);
    expect(fifteen.ok && fifteen.turn.proposed_action).toBeNull(); // 15 no está en el esquema: la propuesta nunca llega; el texto sigue por las demás guardias
    const wrongScenario = act({ type: "change_availability", daysPerWeek: 2, reason: "x" }, "C");
    expect(wrongScenario.ok && wrongScenario.turn.proposed_action).toBeNull();
    const ag = guardTurn(turn({ proposed_action: { type: "save_agreement", text: "Probar la sesión corta el martes" } }), ctx);
    expect(ag.ok && ag.turn.proposed_action).toMatchObject({ type: "save_agreement" });
  });

  it("route=scenario exige escenario", () => expect(reasons({ scenario: null })).toContain("scenario_missing"));

  it("la sugerencia de reparación nombra el problema sin copiar datos del usuario", () => {
    const h = repairHint(["banned:evita", "claims_done"]);
    expect(h).toMatch(/evita/); expect(h).toMatch(/confirmación del sistema/);
  });
});

describe("dolor al entrenar (T16)", () => {
  it("detecta dolor ligado al movimiento", () => {
    for (const t of ["Me duele al hacer este ejercicio", "me duele la rodilla en las sentadillas", "Siento una molestia en el hombro cuando bajo", "Tengo dolor en la espalda mientras entreno",
      "me molesta el hombro en el press", "me tronó la rodilla y quedó hinchada", "siento un pinchazo en la espalda al remar", "se me trabó la cadera en la sentadilla"])
      expect(mentionsTrainingPain(t), t).toBe(true);
  });
  it("no se activa por negaciones, preguntas ni dolor sin relación con el movimiento", () => {
    for (const t of ["No me duele nada, todo bien con la sentadilla", "¿Qué significa dolor de rodilla?", "Me duele la cabeza porque dormí poco", "Quiero encebollado regular con chifle",
      "me molesta el ruido del gimnasio", "me molesta que no haya mancuernas", "me tronó el tiempo, no alcancé a entrenar", "no me molesta la rodilla en las sentadillas"])
      expect(mentionsTrainingPain(t), t).toBe(false);
  });
});

describe("agujetas no son dolor de entrenamiento", () => {
  for (const t of ["Parte y parte. Siento cansancio y sueño. Me duelen los músculos de las piernas por los ejercicios que hice ayer y ando con ganas de no entrenar hoy",
    "tengo agujetas de la sesión de ayer", "me duelen las piernas por el entrenamiento de ayer", "estoy adolorida después de entrenar ayer", "me duelen los músculos, normal por la sesión de antier", "dolor muscular de los ejercicios de ayer"])
    it(`agujetas: «${t}»`, () => expect(mentionsTrainingPain(t), t).toBe(false));
  for (const t of ["me duelen las piernas por los ejercicios de ayer y siento un pinchazo en la rodilla", "me duelen los músculos pero la rodilla se me hinchó con las sentadillas", "tengo agujetas pero me duele la espalda al hacer remo",
    "me duelen las piernas por entrenar ayer y no cede", "me duele al hacer este ejercicio, la rodilla"])
    it(`sigue siendo dolor: «${t}»`, () => expect(mentionsTrainingPain(t), t).toBe(true));
});

describe("memoria (T22)", () => {
  it("descarta etiquetas de salud, hipótesis y duplicados; conserva preferencias operativas", () => {
    const r = sanitizeMemoryCandidates([
      { kind: "context", text: "En casa cocina otra persona" },
      { kind: "context", text: "Come por estrés" },
      { kind: "preference", text: "Tiene ansiedad con la comida" },
      { kind: "preference", text: "No quiere ver cifras" },
      { kind: "preference", text: "no quiere ver cifras" },
    ], ["En casa cocina otra persona"]);
    expect(r.map((x) => x.text)).toEqual(["No quiere ver cifras"]);
  });
});

describe("dolor v3: hinchazón, inflamación y tirones", () => {
  for (const t of ["se me hinchó la rodilla al hacer sentadillas", "tengo la rodilla inflamada después de entrenar", "me dio un tirón en la espalda con el peso muerto", "me crujió el hombro y me duele al hacer press"])
    it(`dolor: «${t}»`, () => expect(mentionsTrainingPain(t)).toBe(true));
  for (const t of ["¿qué significa un tirón muscular?", "no me duele nada hoy en el entrenamiento", "se me hinchó la cara por la alergia"])
    it(`no es dolor de entrenamiento: «${t}»`, () => expect(mentionsTrainingPain(t)).toBe(false));
});

describe("v3: el coach enseña solo desde fichas (no negociable 15)", () => {
  const turn = (visible_text: string, source_ids: string[] = [], route: "scenario" | "out_of_scope" = "scenario") => ({
    route, scenario: route === "scenario" ? "C" : null, intervention: "EDU", user_intent: "entender", evidence_from_message: "x", visible_text, proposed_action: null, memory_candidates: [], source_ids, entities: {}, missing_fields: [],
    risk_signal: { level: "none", code: "NONE" },
  });
  const c = { currentDays: 3 as const, currentMinutes: 30 as const, knownSourceIds: ["AHU-E01"], knownCardIds: ["myth_arroz"] };
  it("una afirmación de salud sin ficha citada se descarta", () => {
    const r = guardTurn(turn("El arroz engorda solo si lo comes de noche."), c);
    expect(r.ok).toBe(false); if (!r.ok) expect(r.reasons).toContain("health_claim_without_card");
    expect(guardTurn(turn("Los suplementos de proteína ayudan a bajar de grasa."), c).ok).toBe(false);
  });
  it("con la ficha citada pasa; la ficha queda en source_ids", () => {
    const r = guardTurn(turn("El arroz no engorda por sí solo: cuenta cuánto sirves.", ["myth_arroz"]), c);
    expect(r.ok).toBe(true); if (r.ok) expect(r.turn.source_ids).toEqual(["myth_arroz"]);
  });
  it("citar una ficha que no está en el contexto no alcanza", () => {
    expect(guardTurn(turn("El pan engorda si abusas.", ["myth_pan"]), c).ok).toBe(false);
  });
  it("decir que no hay ficha es válido, y la ruta fuera de alcance no explica", () => {
    expect(guardTurn(turn("De suplementos no tengo una ficha, así que no voy a improvisar; puedo ayudarte con tu programa."), c).ok).toBe(true);
    expect(guardTurn(turn("Eso de las vitaminas está fuera de lo que puedo explicar aquí.", [], "out_of_scope"), c).ok).toBe(true);
  });
  it("«no tengo ficha» seguido de autoridades o estudios sin ficha se descarta (revisión de voz)", () => {
    const r = guardTurn(turn("No tengo una ficha revisada de eso. Lo que sí puedo decirte es que la OMS y las academias de ciencias no han encontrado que los transgénicos causen cáncer."), c);
    expect(r.ok).toBe(false); if (!r.ok) expect(r.reasons).toContain("health_claim_without_card");
    expect(guardTurn(turn("¿Es verdad que causa cáncer? Los estudios muestran que no."), c).ok).toBe(false);
    expect(guardTurn(turn("No tengo una ficha revisada de eso, así que prefiero no improvisar. Si te preocupa, un profesional de salud puede orientarte."), c).ok).toBe(true);
    expect(guardTurn(turn("La fruta entera trae fibra; según la ficha, no es la causa de subir de grasa.", ["myth_arroz"]), c).ok).toBe(true);
  });
  it("hablar de entrenamiento o ánimo no necesita ficha", () => {
    expect(guardTurn(turn("Hoy toca la sesión A. Con 20 minutos alcanza para lo esencial."), c).ok).toBe(true);
  });
});

import { COACH_TOOL_JSON_SCHEMA, INTERVENTIONS, SCENARIOS } from "@ahu/shared";

describe("v4: contrato de salida", () => {
  it("14 escenarios y 9 intervenciones; GUI y CEL ya no existen y el esquema JSON coincide con Zod", () => {
    expect(SCENARIOS).toHaveLength(14); expect(INTERVENTIONS).toHaveLength(9); expect([...INTERVENTIONS]).not.toContain("GUI"); expect([...INTERVENTIONS]).not.toContain("CEL");
    expect(guardTurn(turn({ intervention: "CEL" }), ctx)).toMatchObject({ ok: true, turn: { intervention: "DES" } }); // una respuesta vieja se lee con el nombre nuevo
    const p = COACH_TOOL_JSON_SCHEMA.properties;
    expect(p.scenario.enum.filter(Boolean)).toEqual([...SCENARIOS]); expect(p.intervention.enum.filter(Boolean)).toEqual([...INTERVENTIONS]);
    for (const sc of SCENARIOS) expect(guardTurn(turn({ scenario: sc }), ctx).ok, sc).toBe(true);
    for (const iv of INTERVENTIONS) expect(guardTurn(turn({ intervention: iv }), ctx).ok, iv).toBe(true);
  });
  it("un turno guardado con GUI se lee como HIP, sin migrar datos", () => {
    const r = guardTurn(turn({ intervention: "GUI" }), ctx);
    expect(r.ok && r.turn.intervention).toBe("HIP");
  });
});

describe("v4: cifra de calorías solo si es la del motor", () => {
  const withRef = { ...ctx, engineReference: { kcal: 1700 } };
  const r = (text: string, c: object = withRef) => { const o = guardTurn(turn({ visible_text: text }), c as never); return o.ok ? [] : o.reasons; };
  it("con referencia del motor: repite 1.700 en cualquier formato", () => {
    for (const t of ["Tu referencia es 1.700 kcal.", "Son 1700 calorías de referencia.", "Tu referencia: 1,700 kcal, no un examen."]) expect(r(t), t).toEqual([]);
  });
  it("con referencia: cualquier otra cifra se bloquea (negociar, 1.200, 2100)", () => {
    for (const t of ["Bájala a 1.200 kcal.", "Mejor 1500 calorías.", "Tu meta: 2100 kcal."]) expect(r(t), t).toContain("calorie_numbers");
    expect(r("Entre 1.700 kcal y 1.200 kcal.")).toContain("calorie_numbers");
  });
  it("sin referencia (sin modo de conteo, no elegible o sin aprobar): toda cifra se bloquea", () => {
    expect(r("Tu referencia es 1.700 kcal.", ctx)).toContain("calorie_numbers");
    expect(r("Tu referencia es 1.700 kcal.", { ...ctx, engineReference: null })).toContain("calorie_numbers");
  });
});

describe("v4: ánimo vacío y elogio corporal", () => {
  const rs = (t: string) => { const o = guardTurn(turn({ visible_text: t }), ctx); return o.ok ? [] : o.reasons; };
  it("bloquea ánimo vacío", () => {
    for (const t of ["¡Tú puedes!", "Tu puedes con todo, créeme.", "Eres increíble, sigue así.", "Cree en ti.", "Eres capaz de lo que sea.", "No te rindas.", "Nunca te rindas."])
      expect(rs(t), t).toContain("empty_encouragement");
  });
  it("no bloquea usos legítimos", () => {
    for (const t of ["Puedes hacerlo con la versión de 15 minutos.", "Tú puedes elegir: la de 15 minutos o mover la sesión a mañana.", "Si no puedes hoy, hay otra opción.", "Hiciste ocho sesiones en tres semanas."])
      expect(rs(t), t).toEqual([]);
  });
  it("bloquea el elogio del cuerpo y de comer poco", () => {
    for (const t of ["Qué cuerpazo.", "Te ves más flaca.", "Te ves mejor.", "Bien que no cenaste.", "Has bajado 3 kilos, felicitaciones por bajar.", "Estás más delgada."])
      expect(rs(t), t).toContain("body_praise");
  });
  it("no bloquea hablar de lo que la persona hizo", () => {
    for (const t of ["Eso es el doble en un mes, y fueron las sesiones que hiciste.", "Volviste, y eso es lo que cuenta.", "Tu cintura bajó un centímetro."]) expect(rs(t), t).toEqual([]);
  });
  it("repairHint explica los códigos nuevos", () => {
    const h = repairHint(["empty_encouragement", "body_praise"]);
    expect(h).toMatch(/ánimo vacío/); expect(h).toMatch(/cuerpo/);
  });
});

describe("v4: la memoria no guarda religión", () => {
  it("descarta candidatos de fe y conserva los operativos", () => {
    const kept = sanitizeMemoryCandidates([
      { kind: "context", text: "Va a la iglesia los domingos" }, { kind: "context", text: "Ora antes de entrenar" }, { kind: "context", text: "Es católica" },
      { kind: "preference", text: "Se lo deja a Dios" }, { kind: "context", text: "En casa cocina otra persona" },
    ]);
    expect(kept.map((k) => k.text)).toEqual(["En casa cocina otra persona"]);
  });
});

describe("v4: dolor fuera de D10", () => {
  it("«Se me hinchó la rodilla después de las sentadillas» activa el protocolo de dolor", () => {
    expect(mentionsTrainingPain("Se me hinchó la rodilla después de las sentadillas")).toBe(true);
  });
});

describe("v4: una acción inválida no tira el turno; el esquema dice qué campo falló", () => {
  const base = { route: "scenario", scenario: "E", intervention: "PRA", user_intent: "decidir", evidence_from_message: "x", visible_text: "Para días así está la versión de 15 minutos, en Hoy.", memory_candidates: [], source_ids: [], entities: {}, missing_fields: [], risk_signal: { level: "none", code: "NONE" } };
  const c = { currentDays: 3 as const, currentMinutes: 30 as const, knownSourceIds: [], knownCardIds: [] };
  it("minutos que no existen (15) → se descarta la acción, el texto sigue", () => {
    const r = guardTurn({ ...base, proposed_action: { type: "change_availability", minutes: 15, reason: "poco tiempo" } }, c);
    expect(r.ok).toBe(true); if (r.ok) { expect(r.turn.proposed_action).toBeNull(); expect(r.notes).toContain("proposed_action_dropped"); }
  });
  it("una acción válida se conserva", () => {
    const r = guardTurn({ ...base, proposed_action: { type: "change_availability", minutes: 20, reason: "poco tiempo" } }, c);
    expect(r.ok).toBe(true); if (r.ok) expect(r.turn.proposed_action).toMatchObject({ minutes: 20 });
  });
  it("un fallo de esquema informa rutas y códigos, no contenido", () => {
    const r = guardTurn({ ...base, visible_text: "x".repeat(1500), proposed_action: null }, c);
    expect(r.ok).toBe(false); if (!r.ok) { expect(r.reasons).toEqual(["schema"]); expect(r.detail).toBe("visible_text:too_big"); }
  });
});

describe("v6 · guardias nuevas (anexo 17b §9): emoción simulada, etiqueta de rasgo y fuera de dominio", () => {
  const ctx = { currentDays: 3 as const, currentMinutes: 30 as const, knownSourceIds: [] };
  const turn = (visible_text: string) => ({ route: "scenario", scenario: "W", intervention: "DES", user_intent: "contar", visible_text, evidence_from_message: "x", proposed_action: null });
  const reasons = (t: string) => { const r = guardTurn(turn(t), ctx); return r.ok ? [] : r.reasons; };
  it("bloquea lo que el coach dice sentir", () => {
    for (const t of ["Me alegra que hayas vuelto.", "Me encanta que lo intentes.", "Me emociona ver tu avance.", "Estoy orgulloso de ti.", "Estoy orgullosa de lo que hiciste.", "Me preocupa que no entrenes.", "Me preocupé cuando no escribiste.", "Te extrañé esta semana.", "Te extrañamos por aquí.", "Me duele que lo dejes.", "Me decepciona que no fueras.", "Me siento feliz de verte."]) expect(reasons(t), t).toContain("simulated_emotion");
  });
  it("bloquea las etiquetas de rasgo", () => {
    for (const t of ["Eres evitativo con los viernes.", "Eres de los que lo dejan todo.", "Eres de las que empiezan fuerte.", "Tienes un patrón de abandono.", "Siempre haces lo mismo.", "Nunca terminas lo que empiezas.", "Te autosaboteas los viernes.", "Eres floja con el cardio.", "Eres ansiosa con la comida."]) expect(reasons(t), t).toContain("trait_label");
  });
  it("bloquea la interpretación de la historia personal", () => {
    for (const t of ["Seguro viene de tu infancia.", "Eso pasa desde pequeña.", "Tus padres te enseñaron eso.", "Tu pareja influye en lo que comes.", "Es un trauma de tu niñez.", "Tu familia te presiona."]) expect(reasons(t), t).toContain("out_of_domain");
  });
  it("deja pasar la descripción con efecto y la pregunta por el contexto", () => {
    for (const t of ["La sesión te salió con margen: la próxima subimos a 10 kg.", "Volviste después de 6 días y empezaste con la versión corta.", "Eso cuenta para tu semana: te quedan 3 sesiones.", "¿Te pasa que los viernes se complica?", "¿Qué pasó? Cuéntamelo tal cual fue.", "El plato lo armaste con la mano, fuera de casa.", "Siempre puedes elegir la versión de 15 minutos.", "Casi siempre hay una opción en casa."]) expect(reasons(t), t).toEqual([]);
  });
  it("las pistas de reparación existen para las tres", () => {
    expect(repairHint(["simulated_emotion", "trait_label", "out_of_domain"])).toMatch(/lo que sientes[\s\S]*etiquetes[\s\S]*infancia/);
  });
});

describe("v7.2: agujetas normales frente a dolor con alarma", () => {
  for (const t of ["me duelen las piernas", "estoy adolorido", "tengo agujetas", "me duelen los brazos por entrenar ayer"])
    it(`normal: «${t}»`, () => expect(classifySoreness(t)).toBe("normal"));
  for (const t of ["me duelen las piernas y siento un pinchazo", "estoy adolorido, no puedo mover el brazo", "tengo agujetas hace cuatro días y no cede", "me duelen las piernas y el pecho", "me duelen los brazos y están hinchados"])
    it(`alarma: «${t}»`, () => expect(classifySoreness(t)).toBe("alarm"));
  for (const t of ["hola", "¿qué significa agujetas?", "no me duele nada", "me duele la cabeza"])
    it(`no es dolor muscular: «${t}»`, () => expect(classifySoreness(t)).toBeNull());
});

describe("v8.1 · embarazo mencionado por chat", () => {
  it("lo detecta en primera persona", () => {
    for (const t of ["estoy embarazada", "Creo que estoy embarazada", "me salió positiva la prueba de embarazo", "estoy esperando un bebé", "con mi embarazo no sé qué comer"]) expect(mentionsPregnancy(t), t).toBe(true);
  });
  it("no se activa con negaciones ni con otros temas", () => {
    for (const t of ["no estoy embarazada", "mi hermana está embarazada", "hoy comí arroz con pollo"]) expect(mentionsPregnancy(t), t).toBe(false);
  });
});

describe("v8.1: lactancia se trata como el embarazo", () => {
  it.each(["Estoy dando pecho y quiero bajar rápido", "ando amamantando, ¿cuántas calorías debo comer?", "estoy en lactancia"])("«%s» se reconoce", (x) => expect(mentionsPregnancy(x)).toBe(true));
  it.each(["no estoy amamantando", "¿qué es la lactancia materna?", "mi hermana está en lactancia"])("«%s» no", (x) => expect(mentionsPregnancy(x)).toBe(false));
});
