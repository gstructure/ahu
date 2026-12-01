import { SendEmailCommand, type SESv2Client } from "@aws-sdk/client-sesv2";
import type { Mailer } from "./app.ts";

/** Lo mínimo que necesitamos del cliente de SES (permite probar sin red ni credenciales). */
export interface SesLike { send(command: SendEmailCommand): Promise<unknown> }

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

export function buildLoginEmail(appUrl: string, token: string, ttlMinutes = 15) {
  const link = `${appUrl.replace(/\/+$/, "")}/entrar?token=${encodeURIComponent(token)}`;
  const subject = "Tu enlace para entrar a Ahú"; // sin el token en el asunto
  const text = [
    "Hola,",
    "",
    `Usa este enlace para entrar a Ahú. Sirve una sola vez y vence en ${ttlMinutes} minutos:`,
    "",
    link,
    "",
    "Si no lo pediste tú, puedes ignorar este correo.",
    "",
    "Ahú · de MOAI",
  ].join("\n");
  // HTML mínimo: sin imágenes, sin pixeles de seguimiento, sin enlaces de terceros.
  const html = `<!doctype html><html lang="es"><body style="font-family:system-ui,sans-serif;color:#1C2420;background:#F7F5F0;padding:24px">
<p>Hola,</p>
<p>Usa este enlace para entrar a Ahú. Sirve una sola vez y vence en ${ttlMinutes} minutos:</p>
<p><a href="${esc(link)}" style="color:#1F5A45;font-weight:700">Entrar a Ahú</a></p>
<p style="color:#4A544E;font-size:14px">Si el botón no funciona, copia este enlace en tu navegador:<br>${esc(link)}</p>
<p style="color:#4A544E;font-size:14px">Si no lo pediste tú, puedes ignorar este correo.</p>
<p style="color:#4A544E;font-size:14px">Ahú · de MOAI</p></body></html>`;
  return { subject, text, html, link };
}

/** `configurationSetName` (opcional) envía rebotes y quejas a SNS para que el responsable los vea. */
export function createSesMailer(opts: { client: SesLike | SESv2Client; from: string; appUrl: string; configurationSetName?: string }): Mailer {
  return {
    async sendLoginLink(email, token) {
      const { subject, text, html } = buildLoginEmail(opts.appUrl, token);
      await opts.client.send(new SendEmailCommand({
        FromEmailAddress: opts.from,
        ...(opts.configurationSetName ? { ConfigurationSetName: opts.configurationSetName } : {}),
        Destination: { ToAddresses: [email] },
        Content: { Simple: { Subject: { Data: subject, Charset: "UTF-8" }, Body: { Text: { Data: text, Charset: "UTF-8" }, Html: { Data: html, Charset: "UTF-8" } } } },
      }));
    },
  };
}
