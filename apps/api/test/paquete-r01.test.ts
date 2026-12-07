import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { SAFETY_TEXTS, exerciseSheets } from "@ahu/content";
import { parseMarks, registryTs } from "../scripts/aplicar-r01.ts";

const PKG = readFileSync(join(__dirname, "..", "..", "..", "docs", "fuentes", "para_R01", "paquete_final.md"), "utf8");

describe("v8.1 · paquete final para R-01", () => {
  it("trae cada mensaje de seguridad y cada ficha de ejercicio, cada uno con su línea de respuesta", () => {
    for (const k of Object.keys(SAFETY_TEXTS)) expect(PKG, k).toContain(`⟦seg:${k}⟧`);
    for (const s of exerciseSheets()) expect(PKG, s.id).toContain(`⟦ej:${s.id}⟧`);
    for (const id of ["nut:componentes", "nut:platos", "mano:partes", "mano:macros", "mano:cifras"]) expect(PKG, id).toContain(`⟦${id}⟧`);
    const items = (PKG.match(/⟦[^⟧]+⟧/g) ?? []).length, answers = (PKG.match(/^Respuesta: \[ \] Aprobado · \[ \] Cambiar:/gm) ?? []).length;
    expect(answers).toBe(items);
  });
  it("el texto de seguridad del paquete es el literal de safety.ts", () => {
    for (const t of Object.values(SAFETY_TEXTS)) expect(PKG).toContain(`> ${t.text}`);
  });
  it("la versión en PDF existe", () => { expect(readFileSync(join(__dirname, "..", "..", "..", "docs", "fuentes", "para_R01", "paquete_final.pdf")).subarray(0, 4).toString()).toBe("%PDF"); });
});

describe("v8.1 · pnpm r01:aplicar lee las marcas", () => {
  const md = [
    "### ⟦seg:support_purge⟧ support_purge", "Respuesta: [x] Aprobado · [ ] Cambiar: ______________________", "",
    "### ⟦ej:AHU-E27⟧ AHU-E27 · Remo con toalla", "Respuesta: [ ] Aprobado · [x] Cambiar: dibujar la puerta cerrada", "",
    "### ⟦ej:AHU-E28⟧ AHU-E28 · Remo con mochila", "Respuesta: [ ] Aprobado · [ ] Cambiar: ______________________", "",
    "### ⟦mano:cifras⟧ Cifras", "Respuesta: [X] Aprobado · [ ] Cambiar: ______________________",
  ].join("\n");
  it("separa aprobados, cambios con su texto y lo que quedó sin marcar", () => {
    const m = parseMarks(md);
    expect(m.approved).toEqual(["seg:support_purge", "mano:cifras"]);
    expect(m.changes).toEqual([{ id: "ej:AHU-E27", text: "dibujar la puerta cerrada" }]);
    expect(m.unmarked).toEqual(["ej:AHU-E28"]);
  });
  it("el registro se escribe ordenado y con fecha", () => {
    expect(registryTs({ "seg:b": "2026-12-20", "ej:AHU-E27": "2026-12-20" })).toMatch(/"ej:AHU-E27": \{ reviewedAt: "2026-12-20" \},\n  "seg:b"/);
  });
});
