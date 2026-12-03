import { Duration, Stack, CfnOutput, type StackProps } from "aws-cdk-lib";
import * as iam from "aws-cdk-lib/aws-iam";
import * as lambda from "aws-cdk-lib/aws-lambda";
import { NodejsFunction } from "aws-cdk-lib/aws-lambda-nodejs";
import * as logs from "aws-cdk-lib/aws-logs";
import { fileURLToPath } from "node:url";
import type { Construct } from "constructs";

export interface CoachRelayProps extends StackProps {
  /** ID del modelo o del perfil de inferencia de Bedrock (p. ej. us.anthropic.claude-sonnet-4-6). */
  modelId: string;
  bedrockRegion: string;
  /** Origen autorizado a llamar (la vista previa de Amplify), sin barra final. */
  allowedOrigin: string;
  /** Tope opcional de llamadas simultáneas (AHU_RELAY_MAX_CONCURRENCY). Las cuentas nuevas de AWS tienen un cupo total de 10 y no permiten reservar; sin tope, ese cupo ya limita el gasto. */
  maxConcurrency?: number;
}

/**
 * Relevo del coach para la vista previa: una función con URL pública que solo acepta POST desde la vista previa, valida topes y
 * llama a Bedrock con su propio rol. Sin llaves en ningún lado. Se despliega aparte del resto (bin/coach-preview.ts).
 */
export class AhuCoachRelay extends Stack {
  constructor(scope: Construct, id: string, props: CoachRelayProps) {
    super(scope, id, props);
    const isProfile = /^(us|eu|apac|global)\./.test(props.modelId);
    const baseModel = isProfile ? props.modelId.replace(/^[a-z]+\./, "") : props.modelId;
    const fn = new NodejsFunction(this, "Relay", {
      entry: fileURLToPath(new URL("../../apps/api/src/coach-relay-lambda.ts", import.meta.url)),
      handler: "handler", runtime: lambda.Runtime.NODEJS_22_X, architecture: lambda.Architecture.ARM_64,
      memorySize: 256, timeout: Duration.seconds(30), ...(props.maxConcurrency ? { reservedConcurrentExecutions: props.maxConcurrency } : {}),
      logGroup: new logs.LogGroup(this, "Logs", { retention: logs.RetentionDays.ONE_MONTH }),
      environment: { AHU_COACH_MODEL_ID: props.modelId, AHU_BEDROCK_REGION: props.bedrockRegion },
      bundling: { minify: true, target: "node22", externalModules: ["@aws-sdk/*"], nodeModules: [] },
    });
    fn.addToRolePolicy(new iam.PolicyStatement({
      actions: ["bedrock:InvokeModel"],
      resources: [`arn:aws:bedrock:*::foundation-model/${baseModel}`, ...(isProfile ? [`arn:aws:bedrock:${props.bedrockRegion}:${this.account}:inference-profile/${props.modelId}`] : [])],
    }));
    const url = fn.addFunctionUrl({
      authType: lambda.FunctionUrlAuthType.NONE,
      cors: { allowedOrigins: [props.allowedOrigin], allowedMethods: [lambda.HttpMethod.POST], allowedHeaders: ["content-type"], maxAge: Duration.hours(1) },
    });
    new CfnOutput(this, "RelayUrl", { value: url.url, description: "Pégala en Amplify como VITE_COACH_RELAY_URL y vuelve a desplegar la vista previa." });
  }
}
