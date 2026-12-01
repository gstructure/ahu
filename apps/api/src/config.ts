import { z } from "zod";

/**
 * Configuración por entorno, validada al arrancar: si falta algo, el proceso no arranca.
 * Los mensajes de error nombran las variables, nunca sus valores (pueden ser secretos).
 */
const Env = z.object({
  DATABASE_URL: z.string().min(1),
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
  databaseUrl: string; port: number; production: boolean; appUrl: string; mailFrom: string; awsRegion: string;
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
    const problems = r.error.issues.map((i) => `${i.path.join(".")}: ${i.message}`).join("; ");
    throw new Error(`Configuración inválida (${problems})`);
  }
  const e = r.data;
  const production = e.NODE_ENV === "production";
  if (production && e.AHU_ALLOW_DEMO === "1") throw new Error("AHU_ALLOW_DEMO no se permite en producción");
  if (e.AHU_REVIEW_ANY_DAY === "1" && (production || e.AHU_ALLOW_DEMO !== "1")) throw new Error("AHU_REVIEW_ANY_DAY solo se permite con AHU_ALLOW_DEMO=1 y fuera de producción");
  if (production && !e.AHU_APP_URL.startsWith("https://")) throw new Error("AHU_APP_URL debe ser https en producción");
  return {
    databaseUrl: e.DATABASE_URL, port: e.PORT, production, appUrl: e.AHU_APP_URL, mailFrom: e.AHU_MAIL_FROM, awsRegion: e.AWS_REGION,
    bedrockRegion: e.AHU_BEDROCK_REGION ?? e.AWS_REGION, ...(e.AHU_COACH_MODEL_ID ? { coachModelId: e.AHU_COACH_MODEL_ID } : {}), dbPoolMax: e.AHU_DB_POOL_MAX, allowDemo: e.AHU_ALLOW_DEMO === "1", reviewAnyDay: e.AHU_REVIEW_ANY_DAY === "1", trustProxy: parseTrustProxy(e.AHU_TRUST_PROXY),
    ...(e.AHU_ADMIN_KEY ? { adminKey: e.AHU_ADMIN_KEY } : {}), ...(e.AHU_WEB_DIST ? { webDist: e.AHU_WEB_DIST } : {}),
  };
}
