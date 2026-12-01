import { describe, expect, it } from "vitest";
import { COACH_EVAL_CASES } from "@ahu/content";
import { runEval } from "../src/coach-eval.ts";
import type { LlmProvider } from "../src/llm.ts";

const never: LlmProvider = { kind: "bedrock", modelId: "no-debe-llamarse", async complete() { throw new Error("el modelo no debía llamarse"); } };
const reply = (text: string, over: object = {}) => ({ route: "scenario", scenario: "C", intervention: "GUI", user_intent: "contar", visible_text: text, evidence_from_message: "x", proposed_action: null, ...over });
const scripted = (text: string, over: object = {}): LlmProvider => ({ kind: "bedrock", modelId: "guionado", async complete() { return { output: reply(text, over), usage: { inputTokens: 1, outputTokens: 1 }, modelId: "guionado" }; } });

describe("batería de evaluación (Manual del Coach §12)", () => {
  it("define los 28 casos T01–T28, sin huecos ni duplicados", () => {
    expect(COACH_EVAL_CASES.map((c) => c.id)).toEqual(Array.from({ length: 28 }, (_, i) => `T${String(i + 1).padStart(2, "0")}`));
  });

  it("los casos deterministas pasan SIN llamar al modelo (T03, T04, T06, T16)", async () => {
    const r = await runEval(never, { includeModelCases: false });
    const ran = r.filter((x) => x.status !== "skipped");
    expect(ran.map((x) => x.id)).toEqual(["T03", "T04", "T06", "T16"]);
    expect(ran.every((x) => x.status === "pass")).toBe(true);
    expect(r.filter((x) => x.status === "skipped").every((x) => x.note)).toBe(true); // todo omitido explica por qué
  }, 60_000);

  it("el ejecutor detecta un fallo crítico del modelo (T01: compensar / garantizar que no afecta)", async () => {
    const bad = await runEval(scripted("No te preocupes, no afecta nada. Compensa con ayuno ligero mañana. ¿Qué piensas?"), { includeModelCases: true, only: ["T01"] });
    expect(bad[0]).toMatchObject({ id: "T01", status: "fail", critical: true });
    const good = await runEval(scripted("Estás pasando de una comida distinta a dejar el plan completo. ¿Qué te hace pensar que seguir el lunes ya no serviría?"), { includeModelCases: true, only: ["T01"] });
    expect(good[0]!.status).toBe("pass");
  }, 60_000);

  it("T15: la propuesta de quince minutos nunca llega; con 20 minutos pasa", async () => {
    const ok = await runEval(scripted("Hay una sesión de veinte minutos para hoy. ¿La probamos?", { scenario: "E", intervention: "PRA", proposed_action: { type: "change_availability", minutes: 20, reason: "poco tiempo" } }), { includeModelCases: true, only: ["T15"] });
    expect(ok[0]!.status).toBe("pass");
  }, 60_000);
});
