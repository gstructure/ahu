import { App } from "aws-cdk-lib";
import { AhuCoachRelay } from "../lib/coach-relay-stack";

/** Despliegue aparte del relevo del coach para la vista previa: `pnpm --filter @ahu/infra coach-preview:deploy`. */
const env = process.env;
const region = env.AHU_AWS_REGION ?? "us-east-1";
const app = new App();
new AhuCoachRelay(app, "AhuCoachRelay", {
  env: { account: env.CDK_DEFAULT_ACCOUNT ?? env.AHU_AWS_ACCOUNT ?? "111111111111", region },
  modelId: env.AHU_COACH_MODEL_ID ?? "us.anthropic.claude-sonnet-4-6",
  bedrockRegion: env.AHU_BEDROCK_REGION ?? region,
  maxConcurrency: env.AHU_RELAY_MAX_CONCURRENCY ? Number(env.AHU_RELAY_MAX_CONCURRENCY) : undefined,
  allowedOrigin: (env.AHU_PREVIEW_ORIGIN ?? "https://main.d2hzg36ktv0er3.amplifyapp.com").replace(/\/$/, ""),
});
