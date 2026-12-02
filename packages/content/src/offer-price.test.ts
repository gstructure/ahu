import { describe, expect, it } from "vitest";
import { FLAGS, setFlags } from "@ahu/shared";
import { afterEach } from "vitest";
import { OFFER } from "./weekly";

afterEach(() => setFlags({ priceTest: false }));

describe("prueba de precio", () => {
  it("el A/B de tres precios viene apagado: todas las personas ven USD 14,99 como hipótesis", () => {
    expect(FLAGS.priceTest).toBe(false); expect(OFFER.priceFor("cualquiera")).toBe(14.99); expect(OFFER.priceFor("otra-persona")).toBe(14.99);
  });
  it("encendido, es estable por persona y solo usa los tres precios", () => {
    setFlags({ priceTest: true });
    const id = "6f1c2f0e-1b7a-4a3e-9d52-0c7b8c1f9a10";
    expect(OFFER.priceFor(id)).toBe(OFFER.priceFor(id));
    expect(OFFER.prices).toContain(OFFER.priceFor(id));
  });
  it("encendido, reparte entre los tres precios (al azar para una población, no uno solo)", () => {
    setFlags({ priceTest: true });
    const seen = new Set<number>();
    for (let i = 0; i < 60; i++) seen.add(OFFER.priceFor(`usuario-${i}-${i * 7919}`));
    expect(seen.size).toBe(3);
  });
});
