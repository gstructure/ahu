import { beforeEach, describe, expect, it } from "vitest";
import type { SendEmailCommand } from "@aws-sdk/client-sesv2";
import { buildApp } from "../src/app.ts";
import { buildLoginEmail, createSesMailer } from "../src/mailer.ts";
import { createTestDb, schema, type Db } from "../src/db.ts";
import { loadConfig, parseTrustProxy } from "../src/config.ts";

describe("correo de acceso", () => {
  it("el enlace es correcto, el asunto no lleva el token y el HTML no trae nada de terceros", () => {
    const e = buildLoginEmail("https://app.ahu.example/", "tok_ABC-123_xyz");
    expect(e.link).toBe("https://app.ahu.example/entrar?token=tok_ABC-123_xyz");
    expect(e.subject).not.toContain("tok_ABC");
    expect(e.text).toContain(e.link);
    expect(e.text).toMatch(/una sola vez y vence en 15 minutos/);
    expect(e.html).toContain("Entrar a Ahú");
    const urls = [...e.html.matchAll(/https?:\/\/[^\s"'<>]+/g)].map((m) => m[0]);
    expect(urls.length).toBeGreaterThan(0);
    for (const u of urls) expect(u.startsWith("https://app.ahu.example/")).toBe(true); // sin pixeles ni enlaces externos
    expect(e.html).not.toMatch(/<img/i);
  });

  it("escapa HTML en el enlace", () => {
    const e = buildLoginEmail("https://a.example", 'x"><script>alert(1)</script>');
    expect(e.html).not.toContain("<script>");
  });

  it("construye el envío a SES: remitente, destinatario y texto + HTML en UTF-8", async () => {
    const sent: SendEmailCommand[] = [];
    const m = createSesMailer({ client: { async send(c: SendEmailCommand) { sent.push(c); return {}; } }, from: "Ahú <acceso@ahu.example>", appUrl: "https://app.ahu.example" });
    await m.sendLoginLink("ana@correo.co", "TOKEN123456");
    const input = sent[0]!.input;
    expect(input.FromEmailAddress).toBe("Ahú <acceso@ahu.example>");
    expect(input.Destination?.ToAddresses).toEqual(["ana@correo.co"]);
    expect(input.Content?.Simple?.Body?.Text?.Data).toContain("https://app.ahu.example/entrar?token=TOKEN123456");
    expect(input.Content?.Simple?.Body?.Html?.Charset).toBe("UTF-8");
    expect(input.Content?.Simple?.Subject?.Data).not.toContain("TOKEN123456");
  });
});

describe("un fallo de envío no revela quién está invitado", () => {
  let db: Db; let logs: { event: string; data?: unknown }[];
  const failing = { async sendLoginLink() { throw Object.assign(new Error("MessageRejected: ana@correo.co TOKEN"), { name: "MessageRejected" }); } };
  beforeEach(async () => {
    db = await createTestDb(); logs = [];
    await db.insert(schema.invitations).values({ email: "ana@correo.co" });
  });
  const ask = (app: ReturnType<typeof buildApp>, email: string) => app.inject({ method: "POST", url: "/auth/request-link", payload: { email } });

  it("invitado y no invitado reciben exactamente la misma respuesta aunque SES falle", async () => {
    const app = buildApp({ db, mailer: failing, log: (event, data) => logs.push({ event, data }) });
    const invited = await ask(app, "ana@correo.co"); const stranger = await ask(app, "otra@correo.co");
    expect(invited.statusCode).toBe(202); expect(stranger.statusCode).toBe(202);
    expect(invited.body).toBe(stranger.body);
  });

  it("el registro del fallo no contiene correo ni token", async () => {
    const app = buildApp({ db, mailer: failing, log: (event, data) => logs.push({ event, data }) });
    await ask(app, "ana@correo.co");
    expect(logs).toHaveLength(1);
    expect(logs[0]!.event).toBe("mail_send_failed");
    const dump = JSON.stringify(logs);
    expect(dump).not.toMatch(/ana@correo|correo\.co|TOKEN/);
    expect(dump).toContain("MessageRejected");
  });
});

describe("configuración de arranque", () => {
  const ok = { DATABASE_URL: "postgres://x", AHU_APP_URL: "https://app.ahu.example", AHU_MAIL_FROM: "acceso@ahu.example", AWS_REGION: "us-east-1" };
  it("válida", () => expect(loadConfig({ ...ok, NODE_ENV: "production", AHU_ADMIN_KEY: "una-clave-bien-larga-123" })).toMatchObject({ production: true, port: 3001, allowDemo: false }));
  it("falta una variable: falla y nombra la variable, no su valor", () => {
    expect(() => loadConfig({ ...ok, AHU_MAIL_FROM: undefined })).toThrow(/AHU_MAIL_FROM/);
    expect(() => loadConfig({ ...ok, DATABASE_URL: "" })).toThrow(/DATABASE_URL/);
  });
  it("producción: sin demo y con https", () => {
    expect(() => loadConfig({ ...ok, NODE_ENV: "production", AHU_ALLOW_DEMO: "1" })).toThrow(/AHU_ALLOW_DEMO/);
    expect(() => loadConfig({ ...ok, NODE_ENV: "production", AHU_APP_URL: "http://app.ahu.example" })).toThrow(/https/);
  });
  it("la clave de administración débil se rechaza sin imprimirla", () => {
    let msg = ""; try { loadConfig({ ...ok, AHU_ADMIN_KEY: "corta" }); } catch (e) { msg = String(e); }
    expect(msg).toMatch(/AHU_ADMIN_KEY/); expect(msg).not.toContain("corta");
  });
  it("AHU_TRUST_PROXY", () => {
    expect(parseTrustProxy(undefined)).toBe(false); expect(parseTrustProxy("1")).toBe(1); expect(parseTrustProxy("true")).toBe(true);
    expect(() => parseTrustProxy("muchos")).toThrow();
  });
});
