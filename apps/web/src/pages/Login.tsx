import { useEffect, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { useQueryClient } from "@tanstack/react-query";
import { api, tokenStore } from "../api";
import { ErrorBox } from "../ui";

// El enlace es de un solo uso: si el efecto corre dos veces (modo estricto), se reutiliza la misma petición.
const inflight = new Map<string, Promise<{ token: string }>>();
function verifyOnce(token: string) {
  let p = inflight.get(token);
  if (!p) { p = api<{ token: string }>("/auth/verify", { method: "POST", body: { token } }); inflight.set(token, p); }
  return p;
}

export default function Login() {
  const [params] = useSearchParams();
  const token = params.get("token");
  const nav = useNavigate();
  const qc = useQueryClient();
  const [email, setEmail] = useState("");
  const [sent, setSent] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<unknown>(null);
  const [badLink, setBadLink] = useState(false);

  useEffect(() => {
    if (!token) return;
    verifyOnce(token)
      .then((r) => { tokenStore.set(r.token); qc.clear(); nav("/", { replace: true }); })
      .catch(() => setBadLink(true));
  }, [token, nav, qc]);

  async function submit(e: React.FormEvent) {
    e.preventDefault(); setBusy(true); setError(null);
    try { await api("/auth/request-link", { method: "POST", body: { email } }); setSent(true); }
    catch (err) { setError(err); } finally { setBusy(false); }
  }

  return (
    <main className="shell">
      <h1>Tu base. Todos los días.</h1>
      <p>Ahú es un acompañamiento de bienestar para adultos en Ecuador. Esta versión es un piloto privado: se entra con un enlace enviado a tu correo.</p>
      {token && !badLink && <p role="status">Entrando…</p>}
      {badLink && <div className="status" role="alert">Este enlace ya se usó o venció. Pide uno nuevo abajo.</div>}
      {sent ? (
        <div className="card soft" role="status">
          <p><strong>Revisa tu correo.</strong></p>
          <p className="hint">Si tu correo está invitado al piloto, te enviamos un enlace que sirve una vez y vence en 15 minutos.</p>
        </div>
      ) : (
        <form onSubmit={submit} className="stack">
          <label htmlFor="email"><strong>Tu correo</strong></label>
          <input id="email" type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
          {error != null && <ErrorBox error={error} />}
          <button className="btn primary" disabled={busy || !email}>{busy ? "Enviando…" : "Enviarme el enlace"}</button>
        </form>
      )}
    </main>
  );
}
