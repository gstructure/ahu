import { describe, expect, it } from "vitest";
import { DEFAULT_FLAGS, parseFlags } from "./flags";

describe("banderas de funciones", () => {
  it("sin variable, valores por defecto", () => expect(parseFlags(undefined)).toEqual(DEFAULT_FLAGS));
  it("se pueden apagar con JSON, sin tocar el código", () => expect(parseFlags('{"priceTest":false,"minimalSession":false}')).toMatchObject({ priceTest: false, minimalSession: false, intermediateLevel: true }));
  it("ignora claves desconocidas, valores que no son booleanos y JSON inválido", () => {
    expect(parseFlags('{"nope":true,"priceTest":"no"}')).toEqual(DEFAULT_FLAGS);
    expect(parseFlags("{no es json")).toEqual(DEFAULT_FLAGS);
  });
});
