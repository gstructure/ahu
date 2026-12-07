import { describe, expect, it } from "vitest";
import { EXERCISES } from "../index";
import { POSES, type Pose, type P } from "./poses";
import { exerciseSheets, sheetById, R01_APPROVED_SHEETS } from "./sheets";

const pts = (p: Pose): P[] => [p.head, p.neck, p.hip, ...p.arm, ...(p.arm2 ?? []), ...p.leg, ...(p.leg2 ?? [])];
describe("fichas y dibujos de los ejercicios", () => {
  it("cada ejercicio del catálogo tiene su ficha, con tres claves, dos errores y dos dibujos distintos", () => {
    const sheets = exerciseSheets();
    expect(sheets.map((s) => s.id)).toEqual(EXERCISES.map((e) => e.id));
    for (const s of sheets) {
      expect(s.setup.length, s.id).toBeGreaterThan(10); expect(s.cues, s.id).toHaveLength(3); expect(s.mistakes, s.id).toHaveLength(2); expect(s.feel.length, s.id).toBeGreaterThan(10);
      expect(JSON.stringify(s.poses.start), `${s.id} inicio y final iguales`).not.toBe(JSON.stringify(s.poses.end));
    }
  });
  it("todos los puntos caen dentro del cuadro de 120 × 80", () => {
    for (const [id, pair] of Object.entries(POSES)) for (const pose of [pair.start, pair.end]) for (const [x, y] of pts(pose)) {
      expect(x, `${id} x`).toBeGreaterThanOrEqual(0); expect(x, `${id} x`).toBeLessThanOrEqual(120);
      expect(y, `${id} y`).toBeGreaterThanOrEqual(0); expect(y, `${id} y`).toBeLessThanOrEqual(80);
    }
  });
  it("el texto no promete resultados ni usa lenguaje de dieta o de castigo", () => {
    for (const s of exerciseSheets()) expect([s.setup, s.feel, ...s.cues, ...s.mistakes].join(" ")).not.toMatch(/quema|bajar de peso|adelgaz|perfecto|castig|sin dolor no hay/i);
  });
  it("v8.1: las fichas de E15, E20, E27 y E28 llevan las frases de seguridad de R-01", () => {
    const txt = (id: string) => { const s = sheetById(id)!; return [s.setup, s.feel, ...s.cues, ...s.mistakes].join(" "); };
    expect(txt("AHU-E15")).toContain("Baja hasta que tus codos formen un ángulo recto; no más");
    expect(txt("AHU-E20")).toMatch(/deje de ir hacia atrás/);
    expect(txt("AHU-E27")).toContain("Tira siempre hacia el lado en que la puerta cierra contra el marco");
    expect(sheetById("AHU-E28")).toBeDefined(); expect(sheetById("AHU-E19")).toBeUndefined();
  });
  it("v8.1: las fichas aprobadas por R-01 existen", () => {
    for (const id of R01_APPROVED_SHEETS) expect(sheetById(id), id).toBeDefined();
  });
});
