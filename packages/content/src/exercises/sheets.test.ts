import { describe, expect, it } from "vitest";
import { EXERCISES } from "../index";
import { POSES, type Pose, type P } from "./poses";
import { exerciseSheets } from "./sheets";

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
});
