import { describe, expect, it } from "vitest";
import { OFFER } from "./weekly";

describe("prueba de precio", () => {
  it("es estable por persona y solo usa los tres precios", () => {
    const id = "6f1c2f0e-1b7a-4a3e-9d52-0c7b8c1f9a10";
    expect(OFFER.priceFor(id)).toBe(OFFER.priceFor(id));
    expect(OFFER.prices).toContain(OFFER.priceFor(id));
  });
  it("reparte entre los tres precios (al azar para una población, no uno solo)", () => {
    const seen = new Set<number>();
    for (let i = 0; i < 60; i++) seen.add(OFFER.priceFor(`usuario-${i}-${i * 7919}`));
    expect(seen.size).toBe(3);
  });
});
