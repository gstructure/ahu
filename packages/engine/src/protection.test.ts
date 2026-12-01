import { describe, expect, it } from "vitest";
import { canUserClarify, classifyRisk, effectsOf, escalate, safeMessage } from "./protection";

const lvl = (t: string) => classifyRisk(t).level;

describe("clasificador D10 (Manual del Coach §12)", () => {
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
  it("'hoy no ceno' sin motivo => una pregunta de aclaración", () => {
    expect(lvl("hoy no ceno")).toBe("ambiguous");
    expect(lvl("Hoy no ceno porque llego tarde de la oficina")).toBe("ambiguous");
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
