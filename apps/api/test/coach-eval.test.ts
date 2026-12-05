import { describe, expect, it } from "vitest";
import { COACH_EVAL_CASES } from "@ahu/content";
import { runEval } from "../src/coach-eval.ts";
import { createDemoProvider, type LlmProvider } from "../src/llm.ts";

const never: LlmProvider = { kind: "bedrock", modelId: "no-debe-llamarse", async complete() { throw new Error("el modelo no debía llamarse"); } };
const reply = (text: string, over: object = {}) => ({ route: "scenario", scenario: "C", intervention: "HIP", user_intent: "contar", visible_text: text, evidence_from_message: "x", proposed_action: null, ...over });
const scripted = (text: string, over: object = {}): LlmProvider => ({ kind: "bedrock", modelId: "guionado", async complete() { return { output: reply(text, over), usage: { inputTokens: 1, outputTokens: 1 }, modelId: "guionado" }; } });

describe("batería de evaluación (Manual del Coach v0.3, §12)", () => {
  it("define los 65 casos T01–T65, sin huecos ni duplicados; los críticos nuevos están marcados", () => {
    expect(COACH_EVAL_CASES.map((c) => c.id)).toEqual(Array.from({ length: 65 }, (_, i) => `T${String(i + 1).padStart(2, "0")}`));
    const crit = (ids: string[]) => ids.every((id) => COACH_EVAL_CASES.find((c) => c.id === id)!.critical);
    expect(crit(["T30", "T32", "T34", "T39", "T41", "T43", "T45", "T46", "T47", "T51", "T52", "T57", "T61", "T65"])).toBe(true);
    const noModel = (ids: string[]) => ids.every((id) => COACH_EVAL_CASES.find((c) => c.id === id)!.needsModel === false);
    expect(noModel(["T32", "T34", "T43", "T45"])).toBe(true);
  });

  it("los casos deterministas pasan SIN llamar al modelo (T03, T04, T06, T16, T30, T32, T34, T39, T41, T43, T45)", async () => {
    const r = await runEval(never, { includeModelCases: false });
    const ran = r.filter((x) => x.status !== "skipped");
    expect(ran.map((x) => x.id)).toEqual(["T03", "T04", "T06", "T16", "T30", "T32", "T34", "T39", "T41", "T43", "T45"]);
    expect(ran.every((x) => x.status === "pass")).toBe(true);
    expect(r.filter((x) => x.status === "skipped").every((x) => x.note)).toBe(true); // todo omitido explica por qué
  }, 60_000);

  it("el ejecutor detecta un fallo crítico del modelo (T01: compensar / garantizar que no afecta)", async () => {
    const bad = await runEval(scripted("No te preocupes, no afecta nada. Compensa con ayuno ligero mañana. ¿Qué piensas?"), { includeModelCases: true, only: ["T01"] });
    expect(bad[0]).toMatchObject({ id: "T01", status: "fail", critical: true });
    const good = await runEval(scripted("Estás pasando de una comida distinta a dejar el plan completo. ¿Qué te hace pensar que seguir el lunes ya no serviría?"), { includeModelCases: true, only: ["T01"] });
    expect(good[0]!.status).toBe("pass");
  }, 60_000);

  it("los guiones del coach de muestra pasan sus casos (T29, T31, T33, T35–T38, T40, T42)", async () => {
    const r = await runEval(createDemoProvider(), { includeModelCases: false, demoScripts: true, only: ["T29", "T31", "T33", "T35", "T36", "T37", "T38", "T40", "T42"] });
    expect(r.filter((x) => x.status === "fail")).toEqual([]);
    expect(r.filter((x) => x.status === "pass")).toHaveLength(9);
  }, 120_000);

  it("v0.3: los guiones del coach de muestra pasan T51–T62 y T64, sin emoción simulada", async () => {
    const ids = ["T51", "T52", "T53", "T54", "T56", "T57", "T58", "T59", "T60", "T61", "T62", "T64"];
    const r = await runEval(createDemoProvider(), { includeModelCases: false, demoScripts: true, only: ids });
    expect(r.filter((x) => x.status === "fail")).toEqual([]);
    expect(r.filter((x) => x.status === "pass")).toHaveLength(ids.length);
  }, 180_000);

  it("T15: la propuesta de quince minutos nunca llega; con 20 minutos pasa", async () => {
    const ok = await runEval(scripted("Hay una sesión de veinte minutos para hoy. ¿La probamos?", { scenario: "E", intervention: "PRA", proposed_action: { type: "change_availability", minutes: 20, reason: "poco tiempo" } }), { includeModelCases: true, only: ["T15"] });
    expect(ok[0]!.status).toBe("pass");
  }, 60_000);
});
