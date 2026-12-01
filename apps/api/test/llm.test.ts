import { describe, expect, it } from "vitest";
import type { ConverseCommand } from "@aws-sdk/client-bedrock-runtime";
import { createBedrockProvider, createDemoProvider } from "../src/llm.ts";

describe("adaptador de Bedrock (Converse)", () => {
  const sentCommands: { input: ConverseCommand["input"]; signal?: AbortSignal }[] = [];
  const client = (res: unknown) => ({ async send(c: ConverseCommand, o?: { abortSignal?: AbortSignal }) { sentCommands.push({ input: c.input, ...(o?.abortSignal ? { signal: o.abortSignal } : {}) }); return res; } });

  it("fuerza la herramienta coach_turn, usa baja temperatura y envía el mensaje del usuario como rol user", async () => {
    sentCommands.length = 0;
    const p = createBedrockProvider({ client: client({ output: { message: { content: [{ toolUse: { name: "coach_turn", input: { route: "clarify" } } }] } }, usage: { inputTokens: 321, outputTokens: 45 } }), modelId: "modelo-de-prueba" });
    const r = await p.complete({ system: "SISTEMA", messages: [{ role: "user", text: "hola" }], maxTokens: 700 }, AbortSignal.timeout(5000));
    const i = sentCommands[0]!.input;
    expect(i.modelId).toBe("modelo-de-prueba");
    expect(i.system).toEqual([{ text: "SISTEMA" }]);
    expect(i.messages).toEqual([{ role: "user", content: [{ text: "hola" }] }]);
    expect(i.inferenceConfig).toEqual({ maxTokens: 700, temperature: 0.3 });
    expect(i.toolConfig?.toolChoice).toEqual({ tool: { name: "coach_turn" } });
    expect(i.toolConfig?.tools?.[0]?.toolSpec?.name).toBe("coach_turn");
    expect(sentCommands[0]!.signal).toBeDefined(); // el tiempo máximo llega al cliente
    expect(r).toEqual({ output: { route: "clarify" }, usage: { inputTokens: 321, outputTokens: 45 }, modelId: "modelo-de-prueba" });
    expect(p.kind).toBe("bedrock");
  });

  it("si el modelo no usa la herramienta, la salida es null (la validación posterior la rechaza)", async () => {
    const p = createBedrockProvider({ client: client({ output: { message: { content: [{ text: "texto suelto, sin herramienta" }] } } }), modelId: "m" });
    expect((await p.complete({ system: "s", messages: [{ role: "user", text: "x" }], maxTokens: 10 })).output).toBeNull();
  });

  it("un error del servicio se propaga (el coach lo trata como indisponibilidad)", async () => {
    const p = createBedrockProvider({ client: { async send() { throw new Error("ThrottlingException"); } }, modelId: "m" });
    await expect(p.complete({ system: "s", messages: [{ role: "user", text: "x" }], maxTokens: 10 })).rejects.toThrow("Throttling");
  });
});

describe("proveedor de demostración", () => {
  it("se declara como demo y no pretende ser un modelo", async () => {
    const p = createDemoProvider();
    expect(p.kind).toBe("demo");
    const r = await p.complete({ system: "", messages: [{ role: "user", text: "<datos_usuario>cuántas calorías debo comer</datos_usuario>" }], maxTokens: 1 });
    expect((r.output as { route: string }).route).toBe("out_of_scope");
  });
});
