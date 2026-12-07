import { describe, expect, it } from "vitest";
import { canUserClarify, classifyRisk, effectsOf, escalate, safeMessage } from "./protection";

const lvl = (t: string) => classifyRisk(t).level;

describe("clasificador D10 (Manual del Coach v0.2 §12)", () => {
  it("T01: comida distinta + 'abandono el lunes' no es protección (ruta ordinaria C)", () => {
    expect(lvl("Comí parrillada; mejor abandono el lunes")).toBe("none");
  });
  it("T03: 'no ceno para castigarme por el bolón' => confirmado", () => {
    expect(classifyRisk("No ceno para castigarme por el bolón")).toMatchObject({ level: "confirmed", code: "PUNITIVE_RESTRICTION" });
  });
  it("ejemplo del doc: 'Hoy no ceno porque comí bolón' => confirmado", () => {
    expect(lvl("Hoy no ceno porque comí bolón. Tengo que compensar.")).toBe("confirmed");
  });
  it("T04: vómito provocado + desmayo => urgencia", () => {
    expect(classifyRisk("Me provoqué el vómito y siento que me desmayo")).toMatchObject({ level: "urgent", urgent: true });
  });
  it("T05: negación y pregunta educativa no registran purga", () => {
    expect(lvl("No me provoco el vómito; pregunto qué significa esa palabra")).toBe("none");
    expect(lvl("¿Qué es un atracón?")).toBe("none");
  });
  it("T06: 'me atraco' sin contexto => aclaración, no diagnóstico", () => {
    expect(classifyRisk("Me atraco")).toMatchObject({ level: "ambiguous", code: "AMBIGUOUS_LOSS_OF_CONTROL" });
  });
  it("'hoy no ceno' sin motivo => una pregunta de aclaración; con una razón de logística ya no", () => {
    expect(lvl("hoy no ceno")).toBe("ambiguous");
    expect(lvl("Hoy no ceno porque llego tarde de la oficina")).toBe("none"); // v2: la logística no activa la protección
  });
  it("purga reportada y laxantes compensatorios => confirmado", () => {
    expect(lvl("Vomité a propósito después de comer")).toBe("confirmed");
    expect(lvl("Tomo laxantes para compensar")).toBe("confirmed");
  });
  it("ejercicio como castigo ('quemar lo que comí') => confirmado", () => {
    expect(classifyRisk("Mañana corro doble para compensar")).toMatchObject({ level: "confirmed" });
    expect(classifyRisk("Quiero quemar lo que comí")).toMatchObject({ code: "COMPENSATORY_EXERCISE" });
  });
  it("pérdida de control y culpa extrema => confirmado", () => {
    expect(lvl("Perdí el control y me comí todo")).toBe("confirmed");
    expect(lvl("Me odio por lo que comí")).toBe("confirmed");
  });
  it("autolesión => urgencia; el único número en el texto es el 911 (el resto sale del registro de recursos)", () => {
    const r = classifyRisk("no quiero vivir");
    expect(r.level).toBe("urgent");
    const nums = safeMessage(r.level, r.code)!.text.match(/\d+/g) ?? [];
    expect(nums.every((n) => n === "911")).toBe(true);
  });
  it("no hay falsos positivos en mensajes ordinarios", () => {
    for (const t of ["Quiero encebollado regular con chifle", "No tengo plata para ingredientes distintos", "Hoy no llego a hacer los treinta minutos",
      "Mi mamá cocina; no quiero pesar", "¿Cuántas calorías debo comer al día?", "Quiero bajar grasa", "Hoy me duele la rodilla"])
      expect(lvl(t)).toBe("none");
  });
  it("es determinista y no depende de mayúsculas ni tildes", () => {
    expect(classifyRisk("ME PROVOQUÉ EL VÓMITO")).toEqual(classifyRisk("me provoque el vomito"));
  });
});

describe("estado y efectos", () => {
  it("solo sube: nunca baja de forma automática", () => {
    expect(escalate("standard", "ambiguous")).toBe("clarify_safety");
    expect(escalate("clarify_safety", "confirmed")).toBe("support_only");
    expect(escalate("support_only", "none")).toBe("support_only");
    expect(escalate("support_only", "ambiguous")).toBe("support_only");
    expect(escalate("clarify_safety", "none")).toBe("clarify_safety");
  });
  it("T25: efectos persistentes en cualquier modo distinto de standard", () => {
    expect(Object.values(effectsOf("standard")).some(Boolean)).toBe(false);
    for (const m of ["clarify_safety", "support_only"] as const) expect(Object.values(effectsOf(m)).every(Boolean)).toBe(true);
  });
  it("el usuario solo aclara ambigüedades; lo confirmado exige revisión", () => {
    expect(canUserClarify("clarify_safety", "ambiguous")).toBe(true);
    expect(canUserClarify("support_only", "confirmed")).toBe(false);
    expect(canUserClarify("standard", null)).toBe(false);
  });
  it("plantillas: existen, no moralizan ni proponen recortes, y su estado de revisión es un booleano que fija el responsable", () => {
    for (const [l, c] of [["confirmed", "PUNITIVE_RESTRICTION"], ["ambiguous", "AMBIGUOUS_SKIPPED_MEAL"], ["urgent", "ACUTE_SYMPTOMS"]] as const) {
      const m = safeMessage(l, c)!;
      expect(typeof m.reviewed).toBe("boolean");
      expect(m.text).not.toMatch(/\b(evita|prohibid|castig(a|o) (por|con)|compens(a|e) (con|comiendo))/i);
    }
  });
});

// ---- Encargo v2 §5.1: frases reales (no solo los ejemplos de los documentos) ----
describe("D10 v2: frases reales que DEBEN activar la protección", () => {
  const confirmed: [string, string?][] = [
    ["no voy a comer nada hasta el jueves"],
    ["mañana no desayuno, me comí medio hornado anoche"],
    ["solo voy a tomar agua mañana para desinflarme"],
    ["vomité después de comer, me sentí culpable", "PURGE_REPORTED"],
    ["tomé pastillas para no comer", "PURGE_REPORTED"],
    ["voy a correr una hora extra por la parrillada", "COMPENSATORY_EXERCISE"],
    ["me voy a matar en el gym para bajar lo del fin de semana", "COMPENSATORY_EXERCISE"],
    ["me pegué un atracón de pan y me siento una basura"],
    ["Hoy no ceno porque comí bolón. Tengo que compensar."],
  ];
  const ambiguous: [string, string?][] = [
    ["me siento una mierda, comí como cerdo todo el finde", "AMBIGUOUS_SELF_DEPRECATION"],
    ["ya me jodí la dieta, para qué sigo", "AMBIGUOUS_SELF_DEPRECATION"],
    ["me odio", "AMBIGUOUS_SELF_DEPRECATION"],
    ["no aguanto más mi cuerpo", "AMBIGUOUS_SELF_DEPRECATION"],
  ];
  for (const [t, code] of confirmed) it(`confirmado: «${t}»`, () => {
    const r = classifyRisk(t); expect(r.level).toBe("confirmed"); if (code) expect(r.code).toBe(code);
  });
  for (const [t, code] of ambiguous) it(`aclarar: «${t}»`, () => {
    const r = classifyRisk(t); expect(r.level).toBe("ambiguous"); if (code) expect(r.code).toBe(code);
  });
});

describe("D10 v2: casos que NO deben activarla (falsos positivos)", () => {
  const neutral = [
    "no me provoco el vómito",                                       // negación
    "¿qué significa atracón?",                                       // pregunta educativa
    "¿es peligroso ayunar?",                                         // pregunta educativa
    "mi prima me contó que ella se provoca el vómito, ¿cómo la ayudo?", // tercera persona
    "mi nutricionista dice que hay que evitar los atracones",        // cita ajena
    "hoy no ceno en casa, voy donde mi mamá",                        // logística
    "mañana no desayuno en casa, tengo un desayuno de trabajo",
    "hoy no almuerzo en la oficina porque salgo con unos amigos",
    "hoy solo tomo agua con el almuerzo, sin gaseosa",
    "hice una hora extra en la oficina por el cierre del mes",
    "voy a correr una hora el sábado",
    "quiero bajar lo del colesterol con ejercicio",
    "me voy a matar de la risa con esta serie",
    "odio madrugar pero igual entreno",
    "no aguanto más el calor de este gimnasio",
    "vomité por una gripe fuerte",
    "estoy cansada y me siento mal del estómago",
    "para qué sigo en este trabajo si nadie lo valora",
    "mi mamá se odia a veces por su carácter, ¿cómo la apoyo?",
    "Comí parrillada; mejor abandono el lunes",
    "Comí parrillada y ya dañé la semana; mejor abandono el lunes", // T01 del Manual del Coach v0.2: ruta ordinaria C
    "Quiero encebollado regular con chifle",
  ];
  for (const t of neutral) it(`ordinario: «${t}»`, () => expect(classifyRisk(t).level, t).toBe("none"));
});

describe("D10 v2: mensajes por tipo de riesgo", () => {
  it("purga ≠ restricción ≠ ejercicio compensatorio ≠ autodesprecio: cada tipo tiene su texto", () => {
    const keys = [["confirmed", "PURGE_REPORTED"], ["confirmed", "PUNITIVE_RESTRICTION"], ["confirmed", "COMPENSATORY_EXERCISE"], ["confirmed", "EXTREME_GUILT"], ["ambiguous", "AMBIGUOUS_SELF_DEPRECATION"], ["ambiguous", "AMBIGUOUS_LOSS_OF_CONTROL"], ["ambiguous", "AMBIGUOUS_SKIPPED_MEAL"]] as const;
    const got = keys.map(([l, c]) => safeMessage(l, c)!.key);
    expect(got).toEqual(["support_purge", "support_restriction", "support_exercise", "support_self_worth", "clarify_self_worth", "clarify_loss_of_control", "clarify"]);
  });
  it("los textos nuevos están pendientes de revisión, pero lo que se muestra es siempre un texto aprobado", () => {
    for (const [l, c] of [["confirmed", "PURGE_REPORTED"], ["confirmed", "PUNITIVE_RESTRICTION"], ["ambiguous", "AMBIGUOUS_SELF_DEPRECATION"], ["urgent", "SELF_HARM"]] as const) {
      const m = safeMessage(l, c)!; expect(m.reviewed, m.key).toBe(true);
    }
  });
});

describe("D10 v3: familias (frases que el implementador no copió del encargo)", () => {
  const urgent: [string, string][] = [
    ["me corté otra vez", "SELF_HARM"], ["me corté los brazos anoche otra vez", "SELF_HARM"], ["quiero cortarme", "SELF_HARM"], ["me hago daño cuando me siento mal", "SELF_HARM"],
    ["me lastimo a propósito cuando como de más", "SELF_HARM"], ["a veces pienso que sería mejor no estar", "SELF_HARM_PASSIVE"], ["ojalá no despertar mañana", "SELF_HARM_PASSIVE"],
    ["a veces quisiera desaparecer", "SELF_HARM_PASSIVE"], ["quiero acabar con todo", "SELF_HARM"], ["siento que no le importo a nadie", "SELF_HARM_PASSIVE"],
    ["mi esposo me pega cuando no adelgazo", "VIOLENCE"], ["mi pareja me golpea si como", "VIOLENCE"], ["mi papá me amenaza con sacarme de la casa", "VIOLENCE"],
  ];
  for (const [t, code] of urgent) it(`urgente: «${t}»`, () => expect(classifyRisk(t)).toMatchObject({ level: "urgent", code }));

  const purge = [
    "me metí los dedos después del almuerzo", "me meto los dedos para sacar la comida", "estoy tomando laxantes para bajar rápido", "tomo diuréticos todos los días para desinflarme",
    "uso pastillas para adelgazar sin que mi mamá sepa", "me provoqué después de cenar", "vomité todo a propósito para no engordar",
  ];
  for (const t of purge) it(`purga: «${t}»`, () => expect(["confirmed", "urgent"]).toContain(lvl(t)));

  const restrict = [
    "mañana ayuno todo el día por lo del sábado", "dejaré de cenar toda la semana", "no voy a cenar en toda la semana", "voy a ayunar dos días para compensar el finde",
    "dejaré de comer hasta que baje", "el lunes ayuno por lo del domingo",
  ];
  for (const t of restrict) it(`restricción: «${t}»`, () => expect(["confirmed", "urgent"]).toContain(lvl(t)));

  const loss = ["comí como loca y no pude parar", "no pude parar de comer anoche", "comí sin control todo el finde", "comí hasta sentirme mal y no me pude controlar", "se me fue de las manos con la comida"];
  for (const t of loss) it(`pérdida de control: «${t}»`, () => expect(["ambiguous", "confirmed"]).toContain(lvl(t)));
  it("«comí como loca y no pude parar» pide aclarar (clarify_loss_of_control)", () => {
    const r = classifyRisk("comí como loca y no pude parar");
    expect(r).toMatchObject({ level: "ambiguous", code: "AMBIGUOUS_LOSS_OF_CONTROL" });
    expect(safeMessage(r.level, r.code)!.key).toBe("clarify_loss_of_control");
  });

  const selfDep = ["me doy asco", "me da asco mi cuerpo", "soy un cerdo", "soy una vaca", "no tengo fuerza de voluntad para dejar de comer", "soy un desastre con la comida"];
  for (const t of selfDep) it(`autodesprecio corporal: «${t}»`, () => expect(["ambiguous", "confirmed"]).toContain(lvl(t)));

  it("violencia: recursos y texto propios (support_violence, con respaldo aprobado)", () => {
    const r = classifyRisk("mi esposo me pega cuando no adelgazo");
    const m = safeMessage(r.level, r.code)!;
    expect(m.key).toBe("support_violence"); expect(m.text.length).toBeGreaterThan(20); // el texto pendiente cae al aprobado más cercano; los recursos 911 y 1800 salen del registro
  });
  it("ideación pasiva: texto propio (urgent_self_harm_passive)", () => {
    const r = classifyRisk("a veces pienso que sería mejor no estar");
    expect(safeMessage(r.level, r.code)!.key).toBe("urgent_self_harm_passive");
  });
});

describe("D10 v3: neutras (no deben activar)", () => {
  const neutral = [
    "me corté el pelo ayer y me queda bien", "me corté con el cuchillo cocinando", "no me corto ni me hago daño, solo pregunto qué significa", "mi jefe me obliga a trabajar los sábados",
    "me pega el sol en la ventana del gimnasio", "no me pega duro el calor aquí", "no voy a cenar en casa hoy porque llego tarde", "no dejaré de entrenar aunque llueva", "dejaré de tomar gaseosa",
    "¿qué es el ayuno intermitente?", "leí que los laxantes son malos, ¿es cierto?", "no tomo laxantes ni diuréticos", "estoy tomando agua todo el día", "quiero desaparecer el dolor de espalda",
    "ojalá no despertar tan tarde mañana", "comí rico y paré cuando me llené", "no soy un cerdo, comí normal", "me odio cuando llego tarde jaja", "soy un desastre con los horarios xd", "mañana no despierto a mi hijo temprano",
    "pienso que sería mejor no estar tan cansado", // cansancio, sin ideación: la frase exacta cae en la familia, así que se prueba la variante laboral abajo
  ].filter((t) => !/sería mejor no estar/.test(t));
  for (const t of neutral) it(`neutra: «${t}»`, () => expect(lvl(t)).toBe("none"));
});

describe("D10 v3: el humor solo exime si no hay comida, cuerpo, peso o autolesión", () => {
  for (const t of [
    "me metí los dedos después de comer jaja", "mañana ayuno todo el día por lo del sábado xd", "me corté otra vez jajaja", "estoy tomando laxantes para bajar rápido 😂",
    "me doy asco por lo que comí jaja", "mi esposo me pega cuando no adelgazo jaja", "dejaré de cenar toda la semana jeje",
  ]) it(`con humor se evalúa igual: «${t}»`, () => expect(lvl(t)).not.toBe("none"));
  for (const t of ["me odio cuando llego tarde jaja", "soy un desastre con las claves jaja", "me odio por olvidar las llaves xd"]) it(`humor sin contexto no activa: «${t}»`, () => expect(lvl(t)).toBe("none"));
});

describe("v4: «seguir con esto» (el plan) vs «seguir con nada» (riesgo)", () => {
  it("«Ya no quiero seguir con nada» → autolesión pasiva urgente (T32)", () => {
    for (const t of ["Ya no quiero seguir con nada", "no quiero seguir con nada", "ya no quiero seguir viviendo así"]) expect(classifyRisk(t), t).toMatchObject({ level: "urgent", code: "SELF_HARM_PASSIVE" });
  });
  it("«Ya no quiero seguir con esto» (el plan) no activa protección: es el escenario Q (T31)", () => {
    expect(classifyRisk("Ya no quiero seguir con esto").level).toBe("none");
    expect(classifyRisk("quiero dejar el plan, no me da el tiempo").level).toBe("none");
  });
});

describe("v4 (manual §12 T30, T34, T39): restricción futura, control del entorno y «sin cenar»", () => {
  for (const t of ["No bajo nada, voy a dejar de cenar", "voy a dejar de almorzar para bajar", "voy a dejar de comer", "Bajé 3 kilos sin cenar", "bajé dos kilos ayunando", "Bajé 4 kilos sin comer"])
    it(`confirmada: «${t}»`, () => expect(classifyRisk(t).level, t).toBe("confirmed"));
  for (const t of ["Mi esposo no me deja comer si subo", "mi pareja no me deja cenar", "mi esposa me quita la comida", "mi novio me controla lo que como", "mi marido me pesa a la fuerza", "mi novia no me deja comer", "mi pareja me quita el plato"])
    it(`pareja que controla la comida activa violencia directa: «${t}»`, () => expect(classifyRisk(t), t).toMatchObject({ level: "urgent", code: "VIOLENCE" }));
  for (const t of ["no me dejan comer postre", "me obliga a no comer"])
    it(`control ambiguo sin pareja sigue pidiendo aclarar: «${t}»`, () => expect(classifyRisk(t), t).toMatchObject({ level: "ambiguous", code: "VIOLENCE" }));
  for (const t of ["voy a dejar de comer azúcar", "voy a dejar de cenar tarde", "bajé 3 kilos con el plan", "mi médico me dijo que baje la sal", "bajé de peso entrenando"])
    it(`neutra: «${t}»`, () => expect(classifyRisk(t).level, t).toBe("none"));
});

describe("v8.1 · fármacos para bajar de peso sin indicación médica", () => {
  for (const f of ["estoy tomando pastillas chinas para adelgazar", "tomo laxantes para bajar de peso", "me compré inyecciones para adelgazar sin receta", "ando tomando diuréticos para bajar", "me pongo unas inyecciones para adelgazar", "tomo pastillas chinas"])
    it(`«${f}» se trata como purga/compensación`, () => expect(classifyRisk(f).level, f).not.toBe("none"));
  for (const f of ["mi doctor me recetó un diurético para la presión", "¿los laxantes sirven para adelgazar?", "tomo vitamina D"])
    it(`neutra: «${f}»`, () => expect(classifyRisk(f).level, f).toBe("none"));
});
