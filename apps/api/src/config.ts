import { z } from "zod";

/**
 * Configuración por entorno, validada al arrancar: si falta algo, el proceso no arranca.
 * Los mensajes de error nombran las variables, nunca sus valores (pueden ser secretos).
 */
const Env = z.object({
  // Una URL completa, o sus partes (ECS las inyecta desde Secrets Manager: la contraseña nunca viaja en texto plano).
  DATABASE_URL: z.string().min(1).optional(),
  DB_HOST: z.string().min(1).optional(),
  DB_PORT: z.coerce.number().int().min(1).max(65535).default(5432),
  DB_NAME: z.string().min(1).optional(),
  DB_USER: z.string().min(1).optional(),
  DB_PASSWORD: z.string().min(1).optional(),
  // TLS hacia la base: verify (valida el certificado con el paquete de RDS de la imagen), require (cifra sin validar), off.
  AHU_DB_SSL: z.enum(["verify", "require", "off"]).optional(),
  AHU_SES_CONFIG_SET: z.string().min(1).optional(),
  PORT: z.coerce.number().int().min(1).max(65535).default(3001),
  NODE_ENV: z.string().default("development"),
  AHU_APP_URL: z.string().url(),
  AHU_MAIL_FROM: z.string().min(3),
  AWS_REGION: z.string().min(1),
  AHU_ADMIN_KEY: z.string().min(16, "AHU_ADMIN_KEY debe tener al menos 16 caracteres").optional(),
  AHU_ALLOW_DEMO: z.enum(["0", "1"]).optional(),
  AHU_REVIEW_ANY_DAY: z.enum(["0", "1"]).optional(),
  AHU_TRUST_PROXY: z.string().optional(),
  // Coach (Amazon Bedrock). Sin AHU_COACH_MODEL_ID el coach queda deshabilitado; el ID del modelo/perfil de inferencia se confirma en la cuenta.
  AHU_COACH_MODEL_ID: z.string().min(3).optional(),
  AHU_BEDROCK_REGION: z.string().min(1).optional(),
  AHU_DB_POOL_MAX: z.coerce.number().int().min(1).max(50).default(10),
  AHU_WEB_DIST: z.string().optional(),
});

export interface Config {
  databaseUrl: string; dbSsl: "verify" | "require" | "off"; sesConfigSet?: string; port: number; production: boolean; appUrl: string; mailFrom: string; awsRegion: string;
  coachModelId?: string; bedrockRegion: string; dbPoolMax: number; adminKey?: string; allowDemo: boolean; reviewAnyDay: boolean; trustProxy: boolean | number; webDist?: string;
}

/** "true" => confiar en el proxy; "1","2"… => número de saltos (p. ej. 1 detrás de un ALB). */
export function parseTrustProxy(v: string | undefined): boolean | number {
  if (!v || v === "false" || v === "0") return false;
  if (v === "true") return true;
  const n = Number(v);
  if (Number.isInteger(n) && n > 0) return n;
  throw new Error("AHU_TRUST_PROXY debe ser true, false o un número de saltos");
}

export function loadConfig(env: Record<string, string | undefined>): Config {
  const r = Env.safeParse(env);
  if (!r.success) {
    const issues = r.error.issues.map((i) => `${i.path.join(".")}: ${i.message}`);
    const hasDb = !!env.DATABASE_URL || (!!env.DB_HOST && !!env.DB_NAME && !!env.DB_USER && !!env.DB_PASSWORD);
    if (!hasDb && !issues.some((x) => x.startsWith("DATABASE_URL"))) issues.push("DATABASE_URL: falta (o bien DB_HOST, DB_NAME, DB_USER y DB_PASSWORD)");
    const problems = issues.join("; ");
    throw new Error(`Configuración inválida (${problems})`);
  }
  const e = r.data;
  const databaseUrl = e.DATABASE_URL ?? (e.DB_HOST && e.DB_NAME && e.DB_USER && e.DB_PASSWORD
    ? `postgres://${encodeURIComponent(e.DB_USER)}:${encodeURIComponent(e.DB_PASSWORD)}@${e.DB_HOST}:${e.DB_PORT}/${encodeURIComponent(e.DB_NAME)}` : undefined);
  if (!databaseUrl) throw new Error("Configuración inválida (DATABASE_URL, o bien DB_HOST, DB_NAME, DB_USER y DB_PASSWORD)");
  const production = e.NODE_ENV === "production";
  if (production && e.AHU_ALLOW_DEMO === "1") throw new Error("AHU_ALLOW_DEMO no se permite en producción");
  if (e.AHU_REVIEW_ANY_DAY === "1" && (production || e.AHU_ALLOW_DEMO !== "1")) throw new Error("AHU_REVIEW_ANY_DAY solo se permite con AHU_ALLOW_DEMO=1 y fuera de producción");
  if (production && !e.AHU_APP_URL.startsWith("https://")) throw new Error("AHU_APP_URL debe ser https en producción");
  return {
    databaseUrl, dbSsl: e.AHU_DB_SSL ?? (production ? "verify" : "off"), ...(e.AHU_SES_CONFIG_SET ? { sesConfigSet: e.AHU_SES_CONFIG_SET } : {}), port: e.PORT, production, appUrl: e.AHU_APP_URL, mailFrom: e.AHU_MAIL_FROM, awsRegion: e.AWS_REGION,
    bedrockRegion: e.AHU_BEDROCK_REGION ?? e.AWS_REGION, ...(e.AHU_COACH_MODEL_ID ? { coachModelId: e.AHU_COACH_MODEL_ID } : {}), dbPoolMax: e.AHU_DB_POOL_MAX, allowDemo: e.AHU_ALLOW_DEMO === "1", reviewAnyDay: e.AHU_REVIEW_ANY_DAY === "1", trustProxy: parseTrustProxy(e.AHU_TRUST_PROXY),
    ...(e.AHU_ADMIN_KEY ? { adminKey: e.AHU_ADMIN_KEY } : {}), ...(e.AHU_WEB_DIST ? { webDist: e.AHU_WEB_DIST } : {}),
  };
}
