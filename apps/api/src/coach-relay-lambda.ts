import { BedrockRuntimeClient } from "@aws-sdk/client-bedrock-runtime";
import { handleRelay } from "./coach-relay.ts";
import { createBedrockProvider } from "./llm.ts";

/** Función de AWS (URL de función). Credenciales: las del rol de la función (solo bedrock:InvokeModel de un modelo). */
const modelId = process.env.AHU_COACH_MODEL_ID;
const provider = modelId ? createBedrockProvider({ client: new BedrockRuntimeClient({ region: process.env.AHU_BEDROCK_REGION ?? process.env.AWS_REGION ?? "us-east-1" }), modelId }) : null;

interface UrlEvent { body?: string; isBase64Encoded?: boolean; requestContext?: { http?: { method?: string } } }

export async function handler(event: UrlEvent): Promise<{ statusCode: number; headers: Record<string, string>; body: string }> {
  const headers = { "content-type": "application/json", "cache-control": "no-store" };
  if (event.requestContext?.http?.method !== "POST") return { statusCode: 405, headers, body: JSON.stringify({ error: "METHOD_NOT_ALLOWED" }) };
  if (!provider) return { statusCode: 503, headers, body: JSON.stringify({ error: "COACH_NOT_CONFIGURED" }) };
  const raw = event.isBase64Encoded && event.body ? Buffer.from(event.body, "base64").toString("utf8") : event.body;
  const r = await handleRelay(raw, provider, AbortSignal.timeout(25_000));
  const usage = "usage" in r.body ? r.body.usage : null; // solo cifras, nunca texto
  console.log(JSON.stringify({ event: "relay", status: r.status, usage }));
  return { statusCode: r.status, headers, body: JSON.stringify(r.body) };
}
