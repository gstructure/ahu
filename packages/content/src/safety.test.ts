import { describe, expect, it } from "vitest";
import { DISCLAIMER, HELP_RESOURCES, HELP_RESOURCES_META, PILOT_OWNER, SAFETY_TEXTS, SAFETY_TEXT_VERSIONS, pendingSafetyReview, resourcesFor, safetyText } from "./safety";

describe("recursos de ayuda en Ecuador (proporcionados y verificados por el responsable)", () => {
  const r = HELP_RESOURCES;
  it("coinciden exactamente con los datos entregados", () => {
    expect(r.ecu911).toMatchObject({ phone: "911", tel: "tel:911", hours: "24 horas, todos los días" });
    expect(r.msp171).toMatchObject({ phone: "171", tel: "tel:171", hours: "Todos los días, de 07:00 a 20:00" });
    expect(r.msp171.instruction).toMatch(/opción 6/);
    expect(r.aqui_estoy).toMatchObject({ phone: "+593 99 719 6911", tel: "tel:+593997196911", whatsappUrl: "https://wa.me/593997196911" });
    expect(r.violencia_1800).toMatchObject({ phone: "1800 335 486", tel: "tel:1800335486" });
    expect(r.violencia_1800.label).toBe("Fiscalía 1800 DELITO (335486)"); expect(r.violencia_1800.instruction).not.toMatch(/opci[oó]n/i); // sin número de opción hasta la llamada de prueba (docs/RECURSOS_VERIFICACION.md)
  });
  it("todo número es clicable con tel: y el enlace coincide con el número mostrado", () => {
    for (const x of Object.values(r)) {
      expect(x.tel).toMatch(/^tel:\+?\d+$/);
      expect(x.tel.replace(/\D/g, "")).toBe(x.phone.replace(/\D/g, ""));
    }
  });
  it("urgencia: 911 primero; contención: atención psicológica primero; siempre los cuatro", () => {
    expect(resourcesFor("urgent").map((x) => x.id)).toEqual(["ecu911", "msp171", "aqui_estoy", "violencia_1800"]);
    expect(resourcesFor("support").map((x) => x.id)).toEqual(["msp171", "aqui_estoy", "ecu911", "violencia_1800"]);
  });
  it("queda registrado quién los proporcionó, cuándo y cada cuánto re-verificar", () => {
    expect(HELP_RESOURCES_META).toMatchObject({ providedAt: "2026-11-30", reverifyEveryDays: 90 });
    expect(HELP_RESOURCES_META.providedBy).toMatch(/Guillermo Suco/);
  });
});

describe("aviso de alcance y responsable", () => {
  it("el aviso dice que es acompañamiento/reflexión y no sustituye atención médica, psicológica ni de emergencia", () => {
    expect(DISCLAIMER).toMatch(/acompañamiento y reflexión/);
    expect(DISCLAIMER).toMatch(/No sustituye la atención médica o psicológica, ni la atención de emergencia/);
  });
  it("el responsable es visible por nombre, cargo y correo; el teléfono NO está en el código", () => {
    expect(PILOT_OWNER).toEqual({ name: "Mgtr. Guillermo Suco", role: "Presidente y Representante Legal de MOAI (SUCOSTRUCT S.A.S. B.I.C.)", email: "guillermo@moai.ec" });
    expect(JSON.stringify(PILOT_OWNER)).not.toMatch(/\d{6}/);
  });
});

describe("registro de textos de seguridad", () => {
  it("el estado de revisión lo fija solo el responsable: pendiente sin nombre, o aprobado con su nombre y fecha", () => {
    for (const s of Object.values(SAFETY_TEXTS)) {
      if (s.review.status === "pending") expect(s.review).toEqual({ status: "pending", reviewer: null, reviewedAt: null });
      else expect(s.review).toMatchObject({ reviewer: "Revisor externo R-01", reviewedAt: expect.stringMatching(/^\d{4}-\d{2}-\d{2}$/) });
    }
    expect(pendingSafetyReview().sort()).toEqual(Object.values(SAFETY_TEXTS).filter((s) => s.review.status !== "approved").map((s) => s.key).sort());
  });
  it("ningún texto (de ninguna versión) inventa teléfonos: el único número permitido es el 911", () => {
    for (const vs of Object.values(SAFETY_TEXT_VERSIONS)) for (const s of vs) expect((s.text.match(/\d+/g) ?? []).every((n) => n === "911")).toBe(true);
  });
  it("no negociable 3: lo que se muestra SIEMPRE es un texto aprobado; los pendientes no salen", () => {
    for (const k of Object.keys(SAFETY_TEXT_VERSIONS)) expect(safetyText(k).review.status, k).toBe("approved");
  });
  it("un texto nuevo pendiente usa el último aprobado de su clave (urgent_self_harm) o el más cercano (support_* → support_only)", () => {
    expect(safetyText("support_purge").key).toBe("support_only");
    expect(safetyText("clarify_self_worth").key).toBe("clarify");
    expect(pendingSafetyReview()).toEqual(expect.arrayContaining(["support_purge", "support_restriction", "support_exercise", "support_self_worth", "clarify_self_worth", "clarify_loss_of_control"]));
  });
  it("v8.1: R-01 aprobó urgent_self_harm v2, support_violence con la nota de teléfono compartido y la apertura nueva de ideación pasiva", () => {
    expect(safetyText("urgent_self_harm").text).toMatch(/atravieses esto sin apoyo/);
    expect(safetyText("urgent_self_harm").text).not.toMatch(/pases solo/);
    expect(safetyText("support_violence").text).toContain("Si compartes tu teléfono o no puedes hablar por voz, puedes escribir por mensaje cuando estés a salvo");
    expect(safetyText("urgent_self_harm_passive").text).toMatch(/^Gracias por decírmelo; cargar con ese peso y ese agotamiento es muy duro, y no tienes que atravesarlo sin apoyo\. Habla ahora con alguien/);
    const p = pendingSafetyReview(); for (const k of ["urgent_self_harm", "support_violence", "urgent_self_harm_passive"]) expect(p).not.toContain(k);
  });
});
