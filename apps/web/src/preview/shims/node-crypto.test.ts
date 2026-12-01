import { createHash as nodeHash } from "node:crypto";
import { describe, expect, it } from "vitest";
import { createHash, randomBytes, timingSafeEqual } from "./node-crypto";

describe("sustituto de node:crypto (vista previa)", () => {
  it("SHA-256 coincide con Node en entradas de distintos largos (incluye acentos y frontera de bloque)", () => {
    for (const s of ["", "a", "abc", "ahú", "x".repeat(55), "x".repeat(56), "x".repeat(63), "x".repeat(64), "x".repeat(65), "x".repeat(1000), "Ahú ✓ 😀"]) {
      expect(createHash("sha256").update(s).digest("hex")).toBe(nodeHash("sha256").update(s).digest("hex"));
    }
  });
  it("update en partes equivale a una sola entrada", () => {
    expect(createHash("sha256").update("ab").update("c").digest("hex")).toBe(nodeHash("sha256").update("abc").digest("hex"));
  });
  it("randomBytes y timingSafeEqual", () => {
    expect(randomBytes(32).toString("base64url")).toMatch(/^[A-Za-z0-9_-]{43}$/);
    expect(timingSafeEqual(new Uint8Array([1, 2]), new Uint8Array([1, 2]))).toBe(true);
    expect(timingSafeEqual(new Uint8Array([1, 2]), new Uint8Array([1, 3]))).toBe(false);
  });
});
