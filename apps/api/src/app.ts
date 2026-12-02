import Fastify, { type FastifyInstance, type FastifyReply, type FastifyRequest } from "fastify";
import { and, desc, eq, gt, isNull, sql } from "drizzle-orm";
import { z } from "zod";
import { FLAGS } from "@ahu/shared";
import { schema, type Db } from "./db.ts";
import { adminAllowed } from "./protection.ts";
import { registerAppRoutes, CONSENT_TEXT_VERSION } from "./routes.ts";
import type { LlmProvider } from "./llm.ts";
import { newToken, sha } from "./util.ts";
import { DEFAULT_POLICIES, consume, type Policies, type Policy, type Verdict } from "./ratelimit.ts";

const { users, invitations, loginTokens, authSessions, assessments, plans, planAcceptances, consents } = schema;

export interface Mailer { sendLoginLink(email: string, token: string): Promise<void>; }
export interface AppDeps {
  db: Db;
  mailer: Mailer;
  /** Clave del responsable del piloto para /admin/*. Sin clave, el panel está deshabilitado. */
  adminKey?: string;
  /** Solo desarrollo/demo: permite fichas "reviewed" sin recursos visuales. Nunca en producción. */
  allowDemo?: boolean;
  /** Solo demostración: trata hoy como domingo para poder recorrer la revisión. */
  reviewAnyDay?: boolean;
  now?: () => Date;
  /** Prefijo de las rutas de la API (en producción "/api", para servir la web en el mismo origen). */
  prefix?: string;
  /** Confianza en X-Forwarded-For: true, o número de saltos (1 detrás de un ALB). Sin esto, req.ip es el del balanceador. */
  trustProxy?: boolean | number;
  /** Proveedor del coach. Sin él, el coach responde COACH_NOT_CONFIGURED y todo lo demás sigue funcionando. */
  llm?: LlmProvider | null;
  /** Sobrescribe políticas de límite de peticiones (pruebas). */
  rateLimits?: Partial<Policies>;
  /** Registro estructurado SIN datos personales (nunca correo, token ni texto del usuario). */
  log?: (event: string, data?: Record<string, string | number>) => void;
}

const LOGIN_TTL_MS = 15 * 60_000;
const SESSION_TTL_MS = 30 * 24 * 3600_000;



export function buildApp(deps: AppDeps): FastifyInstance {
  const { db, mailer } = deps;
  const now = deps.now ?? (() => new Date());
  const prefix = deps.prefix ?? "";
  const policies: Policies = { ...DEFAULT_POLICIES, ...deps.rateLimits };
  const log = deps.log ?? ((event, data) => console.error(JSON.stringify({ level: "error", event, ...data })));
  const root = Fastify({ logger: false, bodyLimit: 64 * 1024, trustProxy: deps.trustProxy ?? false });

  // Cabeceras de seguridad en todo lo que sirve el proceso (API y web). HSTS lo pone el ALB/CloudFront.
  root.addHook("onSend", async (_req, reply, payload) => {
    reply.header("x-content-type-options", "nosniff");
    reply.header("referrer-policy", "no-referrer");
    reply.header("x-frame-options", "DENY");
    reply.header("content-security-policy", "default-src 'self'; img-src 'self' data:; style-src 'self' 'unsafe-inline'; font-src 'self' data:; connect-src 'self'; frame-ancestors 'none'; base-uri 'none'; form-action 'self'");
    const ct = String(reply.getHeader("content-type") ?? "");
    if (ct.includes("application/json") && !reply.getHeader("cache-control")) reply.header("cache-control", "no-store"); // datos de usuario
    return payload;
  });

  async function api(app: FastifyInstance) {
    const relPath = (req: FastifyRequest) => (req.url.split("?")[0] ?? "").slice(prefix.length);

    /** Cuenta una petición. `failClosed`: si el contador falla, devuelve null (la ruta responde 503); si no, deja pasar. */
    async function check(scope: string, raw: string, policy: Policy, failClosed: boolean): Promise<Verdict | null> {
      try { return await consume(db, scope, raw, policy, now()); }
      catch { log("ratelimit_unavailable", { scope }); return failClosed ? null : { allowed: true, count: 0, retryAfterSec: 0 }; }
    }
    const tooMany = (reply: FastifyReply, v: Verdict) => reply.code(429).header("retry-after", String(v.retryAfterSec)).send({ error: "RATE_LIMITED" });
    const unavailable = (reply: FastifyReply) => reply.code(503).send({ error: "TEMPORARILY_UNAVAILABLE" });

    // --- autenticación por sesión (todas las consultas posteriores filtran por userId) ---
    async function requireUser(req: FastifyRequest): Promise<string | null> {
      const h = req.headers.authorization;
      if (!h?.startsWith("Bearer ")) return null;
      const [s] = await db.select().from(authSessions)
        .where(and(eq(authSessions.tokenHash, sha(h.slice(7))), gt(authSessions.expiresAt, now()))).limit(1);
      return s?.userId ?? null;
    }
    app.addHook("preHandler", async (req, reply) => {
      const path = relPath(req);
      if (path === "/health" || path === "/ready" || path === "/meta") return;
      if (path.startsWith("/admin/")) { // el panel del responsable no usa sesión de usuario; el límite también frena adivinar la clave
        const v = await check("admin_ip", req.ip, policies.adminIp, true);
        if (!v) return unavailable(reply);
        if (!v.allowed) return tooMany(reply, v);
        if (!adminAllowed(req, deps.adminKey)) return reply.code(404).send({ error: "NOT_FOUND" });
        return;
      }
      if (path.startsWith("/auth/")) {
        const [scope, policy] = path === "/auth/verify" ? ["verify_ip", policies.verifyIp] as const : ["request_link_ip", policies.requestLinkIp] as const;
        const v = await check(scope, req.ip, policy, true); // las rutas de acceso fallan cerradas
        if (!v) return unavailable(reply);
        if (!v.allowed) return tooMany(reply, v);
        return;
      }
      const uid = await requireUser(req);
      if (!uid) return reply.code(401).send({ error: "UNAUTHENTICATED" });
      req.userId = uid;
      // El cálculo del Constructor tiene su propio límite (más holgado); el resto, el general por usuario.
      const v = path === "/nutrition/compute" ? await check("nutrition_compute", uid, policies.nutritionCompute, false) : await check("user", uid, policies.user, false);
      if (v && !v.allowed) return tooMany(reply, v);
      if (path === "/coach/message") { // protege el costo del modelo: por minuto y por día; si el contador falla, el coach no responde
      for (const [scope, pol] of [["coach_turn", policies.coachTurn], ["coach_daily", policies.coachDaily]] as const) {
        const c = await check(scope, uid, pol, true);
        if (!c) return unavailable(reply);
        if (!c.allowed) return tooMany(reply, c);
      }
    }
    if (path === "/protection/check") {
        const c = await check("protection_check", uid, policies.protectionCheck, false);
        if (c && !c.allowed) return tooMany(reply, c);
      }
    });

    app.get("/health", async () => ({ ok: true })); // liveness: el proceso responde
    app.get("/ready", async (_req, reply) => { // readiness: puede hablar con la base (health check del ALB)
      try { await db.execute(sql`select 1`); return { ok: true }; } catch { return reply.code(503).send({ ok: false }); }
    });
    // Público: la web muestra un aviso visible cuando las fichas son de demostración.
    app.get("/meta", async () => ({ demoContent: deps.allowDemo === true, flags: { ...FLAGS } }));

    // --- acceso por invitación (magic link). Respuesta uniforme: no revela quién está invitado ---
    app.post("/auth/request-link", async (req, reply) => {
      const { email } = z.object({ email: z.string().email() }).parse(req.body);
      const e = email.trim().toLowerCase();
      // Límite por correo, igual para invitados y no invitados: no revela quién está invitado.
      const v = await check("request_link_email", e, policies.requestLinkEmail, true);
      if (!v) return unavailable(reply);
      if (!v.allowed) return tooMany(reply, v);
      const [inv] = await db.select().from(invitations).where(eq(invitations.email, e)).limit(1);
      if (inv) {
        let [u] = await db.select().from(users).where(eq(users.email, e)).limit(1);
        if (!u) [u] = await db.insert(users).values({ email: e }).returning();
        const token = newToken();
        await db.insert(loginTokens).values({ userId: u!.id, tokenHash: sha(token), expiresAt: new Date(now().getTime() + LOGIN_TTL_MS) });
        try { await mailer.sendLoginLink(e, token); }
        catch (err) {
          // Un fallo de envío NO cambia la respuesta (si no, "500 solo para invitados" revelaría quién lo está).
          // Se registra sin PII: ni correo ni token; solo un hash corto del destinatario y el tipo de error.
          log("mail_send_failed", { recipient: sha(e).slice(0, 8), error: err instanceof Error ? err.name : "unknown" });
        }
      }
      return reply.code(202).send({ ok: true });
    });

    app.post("/auth/verify", async (req, reply) => {
      const { token } = z.object({ token: z.string().min(10) }).parse(req.body);
      // Consumo atómico: un enlace sirve una sola vez.
      const [t] = await db.update(loginTokens).set({ usedAt: now() })
        .where(and(eq(loginTokens.tokenHash, sha(token)), isNull(loginTokens.usedAt), gt(loginTokens.expiresAt, now())))
        .returning();
      if (!t) return reply.code(401).send({ error: "INVALID_OR_EXPIRED_LINK" });
      const session = newToken();
      await db.insert(authSessions).values({ userId: t.userId, tokenHash: sha(session), expiresAt: new Date(now().getTime() + SESSION_TTL_MS) });
      return { token: session };
    });

    app.get("/me", async (req) => {
      const [u] = await db.select({ id: users.id, email: users.email }).from(users).where(eq(users.id, req.userId!)).limit(1);
      return u;
    });

    registerAppRoutes(app, { db, now, ...(deps.allowDemo !== undefined ? { allowDemo: deps.allowDemo } : {}), ...(deps.reviewAnyDay !== undefined ? { reviewAnyDay: deps.reviewAnyDay } : {}), llm: deps.llm ?? null, log });
  }

  root.register(api, { prefix });
  return root;
}
