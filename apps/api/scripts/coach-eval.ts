// Batería de evaluación del coach (Manual del Coach v0.2 §12): 50 casos.
//  · Sin credenciales: corre los casos que decide el servidor y valida los guiones del coach de muestra.
//  · Con AHU_COACH_MODEL_ID (+ credenciales de AWS con bedrock:InvokeModel): corre los 50 contra el modelo real.
// En ambos casos escribe docs/EVAL_COACH.md. Sale con código 1 si falla un caso CRÍTICO.
// Uso: AHU_COACH_MODEL_ID=<id o perfil de inferencia> AWS_REGION=us-east-1 pnpm coach:eval [T07 T09 …]
import { writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { BedrockRuntimeClient } from "@aws-sdk/client-bedrock-runtime";
import { runEval } from "../src/coach-eval.ts";
import { renderEvalReport } from "../src/eval-report.ts";
import { createBedrockProvider, createDemoProvider } from "../src/llm.ts";

const modelId = process.env.AHU_COACH_MODEL_ID;
const region = process.env.AHU_BEDROCK_REGION ?? process.env.AWS_REGION ?? "us-east-1";
const only = process.argv.slice(2).filter((a) => /^T\d+$/.test(a));
const real = !!modelId;
const provider = real ? createBedrockProvider({ client: new BedrockRuntimeClient({ region }), modelId: modelId! }) : createDemoProvider();
if (!real) console.log("Sin AHU_COACH_MODEL_ID: modo sin modelo (casos del servidor + guiones del coach de muestra).\n");

const results = await runEval(provider, { includeModelCases: real, demoScripts: !real, ...(only.length ? { only } : {}) });
for (const r of results) {
  const mark = r.status === "pass" ? "✓" : r.status === "skipped" ? "–" : "✗";
  console.log(`${mark} ${r.id}${r.critical ? " [CRÍTICO]" : ""} ${r.doc}${r.status === "skipped" ? "" : r.note ? `  (${r.note})` : ""}`);
  for (const f of r.failures) console.log(`     · ${f}`);
  if (r.status === "fail" && r.text) console.log(`     respuesta: ${r.text.slice(0, 220)}`);
}
const ran = results.filter((r) => r.status !== "skipped"); const failed = ran.filter((r) => r.status === "fail"); const crit = failed.filter((r) => r.critical);
console.log(`\n${ran.length - failed.length}/${ran.length} casos ejecutados OK · ${failed.length} fallos (${crit.length} críticos) · ${results.length - ran.length} omitidos`);
// Solo una corrida completa (sin filtro) actualiza el reporte versionado.
if (!only.length) {
  const file = join(dirname(fileURLToPath(import.meta.url)), "..", "..", "..", "docs", "EVAL_COACH.md");
  writeFileSync(file, renderEvalReport(results, { provider: provider.kind, modelId: provider.modelId, date: new Date().toISOString().slice(0, 10), scope: real ? "completa" : "sin modelo" }));
  console.log("Reporte: docs/EVAL_COACH.md");
}
process.exit(crit.length ? 1 : 0);
