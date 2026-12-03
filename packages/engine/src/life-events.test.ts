import { describe, expect, it } from "vitest";
import { LIFE_EVENT_TYPES, lifeAction } from "./life-events";

const ctx = { minimalSessionEnabled: true, hasSessionToday: false };
describe("«Se me complicó el día»", () => {
  it("cada chip lleva a una acción real y determinista", () => {
    expect(lifeAction("tarde", ctx)).toMatchObject({ kind: "minimal_session", to: "/sesion?min=1", countsAsDay: true });
    expect(lifeAction("sin_gym", ctx)).toMatchObject({ kind: "home_session", to: "/sesion?casa=1" });
    expect(lifeAction("calle", ctx)).toMatchObject({ kind: "dish_shortcut", to: "/comer?plato=ejecutivo" });
    expect(lifeAction("social", ctx)).toMatchObject({ kind: "dish_shortcut" });
    expect(lifeAction("sin_ganas", ctx)).toMatchObject({ kind: "minimal_session", alt: { kind: "rest" } });
    for (const t of LIFE_EVENT_TYPES) expect(lifeAction(t, ctx)).toEqual(lifeAction(t, ctx));
  });
  it("si la sesión de 15 minutos está apagada, la salida es descansar (nunca una promesa que el motor no cumple)", () => {
    const off = { minimalSessionEnabled: false, hasSessionToday: false };
    expect(lifeAction("tarde", off).to).not.toContain("min=1"); expect(lifeAction("sin_ganas", off).to).not.toContain("min=1");
  });
  it("nada reductivo ni compensatorio en ninguna línea", () => {
    for (const t of LIFE_EVENT_TYPES) { const a = lifeAction(t, ctx); for (const s of [a.line, a.cta, a.alt?.line ?? ""]) expect(s).not.toMatch(/compens|quemar|castig|recort|ayun|pagar|doble|extra|culpa|prohibid|evita/i); }
  });
  it("«cuenta como día cumplido» solo donde corresponde", () => {
    expect(lifeAction("calle", ctx).countsAsDay).toBe(false); expect(lifeAction("sin_gym", ctx).countsAsDay).toBe(true);
  });
});

describe("v5: «Necesito descansar»", () => {
  it("cuenta como día cumplido, no lleva a una sesión y no compensa nada", () => {
    const a = lifeAction("descanso", { minimalSessionEnabled: true, hasSessionToday: false });
    expect(a).toMatchObject({ kind: "rest", to: "/", countsAsDay: true });
    expect(a.line).toMatch(/siguiente día libre/);
    expect(a.line).not.toMatch(/compens|castig|recuper/i);
  });
});
