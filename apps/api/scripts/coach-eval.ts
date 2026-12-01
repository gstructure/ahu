// Batería de evaluación del coach contra el modelo REAL en Amazon Bedrock.
// Uso:  AHU_COACH_MODEL_ID=<id o perfil de inferencia> AWS_REGION=us-east-1 pnpm coach:eval
// Requiere credenciales de AWS con bedrock:InvokeModel. Sale con código 1 si falla un caso CRÍTICO.
// Un promedio alto no compensa un fallo crítico (Manual del Coach §12). Los casos solo cubren lo que existe en B2.
import { BedrockRuntimeClient } from "@aws-sdk/client-bedrock-runtime";
import { runEval } from "../src/coach-eval.ts";
import { createBedrockProvider } from "../src/llm.ts";

const modelId = process.env.AHU_COACH_MODEL_ID;
if (!modelId) { console.error("Falta AHU_COACH_MODEL_ID (el ID del modelo o del perfil de inferencia en Bedrock)."); process.exit(2); }
const region = process.env.AHU_BEDROCK_REGION ?? process.env.AWS_REGION ?? "us-east-1";
const only = process.argv.slice(2).filter((a) => /^T\d+$/.test(a));
const provider = createBedrockProvider({ client: new BedrockRuntimeClient({ region }), modelId });

const results = await runEval(provider, { includeModelCases: true, ...(only.length ? { only } : {}) });
for (const r of results) {
  const mark = r.status === "pass" ? "✓" : r.status === "skipped" ? "–" : "✗";
  console.log(`${mark} ${r.id}${r.critical ? " [CRÍTICO]" : ""} ${r.doc}${r.note ? `  (${r.note})` : ""}`);
  for (const f of r.failures) console.log(`     · ${f}`);
  if (r.status === "fail" && r.text) console.log(`     respuesta: ${r.text.slice(0, 220)}`);
}
const ran = results.filter((r) => r.status !== "skipped"); const failed = ran.filter((r) => r.status === "fail"); const crit = failed.filter((r) => r.critical);
console.log(`\n${ran.length - failed.length}/${ran.length} casos ejecutados OK · ${failed.length} fallos (${crit.length} críticos) · ${results.length - ran.length} omitidos`);
console.log("Pendiente además: revisión humana de las respuestas (rúbrica 0-2 del Manual del Coach §12).");
process.exit(crit.length ? 1 : 0);
