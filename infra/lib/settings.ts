/** Valores del despliegue. Todo viene de variables de entorno al ejecutar `cdk`; ninguno es secreto. */
export interface Settings {
  region: string;
  /** Dominio raíz (zona de Route 53) y host público de la app. */
  domain: string;
  appHost: string;
  /** ID de la zona de Route 53 (consola → Route 53 → Zonas alojadas → ahu.app → «ID de zona»). */
  hostedZoneId: string;
  /** Correo que recibe las alarmas y los rebotes/quejas del correo de acceso. */
  alertEmail: string;
  /** Repositorio de GitHub autorizado a desplegar (sin llaves: OIDC). */
  githubRepo: string;
  /** Opcional: ARN del proveedor OIDC de GitHub si la cuenta ya tiene uno (solo puede haber uno por cuenta). */
  githubOidcArn?: string;
  /** ID del modelo o del perfil de inferencia de Bedrock. Sin él, el coach queda deshabilitado (el resto funciona). */
  bedrockModelId?: string;
  bedrockRegion: string;
  /** Solo para pruebas y verificación sin credenciales de AWS (en el despliegue real se consultan solas). */
  azs?: string[];
  imageTag: string;
  desiredCount: number;
  multiAz: boolean;
  enableWaf: boolean;
}

const bool = (v: string | undefined, d: boolean) => (v === undefined ? d : v === "1" || v === "true");

export function loadSettings(env: Record<string, string | undefined>): Settings {
  const region = env.AHU_AWS_REGION ?? "us-east-1";
  const domain = env.AHU_DOMAIN ?? "ahu.app";
  return {
    region, domain, appHost: env.AHU_APP_HOST ?? `www.${domain}`,
    hostedZoneId: env.AHU_HOSTED_ZONE_ID ?? "Z0000000000000000000",
    alertEmail: env.AHU_ALERT_EMAIL ?? "guillermo@moai.ec",
    githubRepo: env.AHU_GITHUB_REPO ?? "gstructure/ahu",
    ...(env.AHU_GITHUB_OIDC_ARN ? { githubOidcArn: env.AHU_GITHUB_OIDC_ARN } : {}),
    ...(env.AHU_COACH_MODEL_ID ? { bedrockModelId: env.AHU_COACH_MODEL_ID } : {}),
    bedrockRegion: env.AHU_BEDROCK_REGION ?? region,
    ...(env.AHU_AZS ? { azs: env.AHU_AZS.split(",").map((x) => x.trim()) } : {}),
    imageTag: env.IMAGE_TAG ?? "sin-imagen",
    desiredCount: Number(env.AHU_DESIRED_COUNT ?? 1),
    multiAz: bool(env.AHU_DB_MULTI_AZ, false),
    enableWaf: bool(env.AHU_ENABLE_WAF, true),
  };
}
