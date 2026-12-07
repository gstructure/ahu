import { describe, expect, it } from "vitest";
import { createDemoProvider, pickVariant, type LlmMessage } from "../src/llm";

const sys = (name = "Guillermo", next = "Hoy toca torso.") => `Eres el coach.\n${JSON.stringify({ persona: { name, gender: null, priorReasons: [] }, hoy: { letter: "A", painHold: false, next: { line: next } }, fichas: [] })}`;
async function turn(history: LlmMessage[], text: string, system = sys()) {
  const r = await createDemoProvider().complete({ system, messages: [...history, { role: "user", text: `<datos_usuario>${text}</datos_usuario>` }], maxTokens: 700 });
  return r.output as { visible_text: string; quick?: string; route: string };
}

describe("respaldo del coach: nunca repite la misma frase", () => {
  it("diez mensajes seguidos sin reconocer no dan dos respuestas iguales seguidas", async () => {
    const hist: LlmMessage[] = []; const said: string[] = [];
    for (let i = 0; i < 10; i++) {
      const t = `asdf qwer ${i}`;
      const o = await turn(hist, t);
      said.push(o.visible_text);
      hist.push({ role: "user", text: `<datos_usuario>${t}</datos_usuario>` }, { role: "assistant", text: o.visible_text });
    }
    for (let i = 1; i < said.length; i++) expect(said[i], `turno ${i}`).not.toBe(said[i - 1]);
    // y no repite ninguna dentro de los últimos 4 turnos
    for (let i = 0; i < said.length; i++) for (let j = Math.max(0, i - 4); j < i; j++) expect(said[i]).not.toBe(said[j]);
  });
  it("saluda con el nombre y con lo de hoy", async () => {
    for (const g of ["Hola", "hola!", "Buenas", "Solo quería saludar", "buenos días"]) {
      const o = await turn([], g);
      expect(o.visible_text, g).toMatch(/Guillermo/);
      expect(o.visible_text, g).not.toMatch(/Cuéntame un poco más/);
    }
    expect((await turn([], "Hola")).visible_text).toContain("Hoy toca torso.");
  });
  it("saludos seguidos tampoco se repiten", async () => {
    const a = (await turn([], "Hola")).visible_text;
    const b = (await turn([{ role: "assistant", text: a }], "hola")).visible_text;
    expect(b).not.toBe(a);
  });
  it("«gracias» y «jaja» tienen su propia respuesta", async () => {
    for (const g of ["gracias", "jaja", "Muchas gracias!"]) { const o = await turn([], g); expect(o.visible_text, g).not.toMatch(/Cuéntame un poco más|No te entendí/); }
  });
  it("si la persona señala la repetición, el respaldo lo reconoce y ofrece tres atajos", async () => {
    for (const m of ["¿Es todo lo que sabes decir?", "otra vez lo mismo", "siempre dices lo mismo", "te repites"]) {
      const o = await turn([{ role: "assistant", text: "Cuéntame un poco más, Guillermo." }], m);
      expect(o.visible_text, m).toMatch(/Tienes razón/);
      expect(o.quick, m).toBe("ayuda");
    }
  });
  it("el respaldo nunca dice que es un respaldo", async () => {
    for (const m of ["hola", "xyz", "¿es todo lo que sabes decir?"]) expect((await turn([], m)).visible_text).not.toMatch(/muestra|modo de prueba|respaldo|simulad/i);
  });
  it("pickVariant elige una que no se dijo en los últimos 5 turnos", () => {
    const v = ["a", "b", "c"];
    const hist: LlmMessage[] = [{ role: "assistant", text: "a" }, { role: "assistant", text: "b" }];
    expect(pickVariant(v, hist)).toBe("c");
    const all: LlmMessage[] = [{ role: "assistant", text: "a" }, { role: "assistant", text: "b" }, { role: "assistant", text: "c" }];
    expect(pickVariant(v, all)).not.toBe("c");
  });
});
