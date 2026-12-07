import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

const DOCS = join(__dirname, "..", "..", "..", "docs");
/** Cada línea que habla de algo «pendiente» debe decir quién lo espera («Esperando a <persona>») o estar «Aprobado». */
const MENTIONS = /pendiente|pending/i;
const OK = /Esperando a [A-ZÁÉÍÓÚ]|Aprobado|aprobado por/;

describe("v8.1 · docs/REVISION_*.md: «pendiente» sin dueño queda prohibido", () => {
  const files = readdirSync(DOCS).filter((f) => /^REVISION_.*\.md$/.test(f));
  it("hay documentos de revisión", () => expect(files.length).toBeGreaterThan(3));
  for (const f of files) {
    it(`${f}: ninguna fila queda «pendiente» sin una persona que la espere o sin aprobarse`, () => {
      const bad = readFileSync(join(DOCS, f), "utf8").split("\n").map((l, i) => ({ l, n: i + 1 })).filter(({ l }) => MENTIONS.test(l) && !OK.test(l));
      expect(bad.map(({ n, l }) => `${f}:${n} ${l.slice(0, 90)}`)).toEqual([]);
    });
  }
});
