import { describe, expect, it } from "vitest";
import { createRemoteProvider } from "./remote-llm";

const req = { system: "s", messages: [{ role: "user" as const, text: "hola" }], maxTokens: 700 };
describe("proveedor remoto de la vista previa", () => {
  it("envía solo sistema, mensajes y tope, y devuelve la respuesta", async () => {
    let sent: { url: string; body: string } | null = null;
    const f = (async (url: string, init: { body: string }) => { sent = { url, body: init.body }; return new Response(JSON.stringify({ output: { a: 1 }, usage: { inputTokens: 1, outputTokens: 1 }, modelId: "m" }), { status: 200 }); }) as unknown as typeof fetch;
    const r = await createRemoteProvider("https://relevo.test/", f).complete(req);
    expect(r.output).toEqual({ a: 1 }); expect(sent!.url).toBe("https://relevo.test/"); expect(Object.keys(JSON.parse(sent!.body)).sort()).toEqual(["maxTokens", "messages", "system"]);
  });
  it("lanza si el relevo responde con error (el coach lo trata como no disponible)", async () => {
    const f = (async () => new Response("{}", { status: 502 })) as unknown as typeof fetch;
    await expect(createRemoteProvider("https://relevo.test/", f).complete(req)).rejects.toThrow();
  });
});
