import { useEffect, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useCoach } from "../hooks";
import { COACH_SENDS, PRIVACY_NOTICE } from "@ahu/content";
import { PREVIEW, resetPreview } from "@ahu-preview";
import { api, tokenStore } from "../api";
import { ErrorBox } from "../ui";

/** «Yo › Privacidad y datos»: el aviso, lo que de verdad recibe el coach (fijado por prueba contra `buildContext`) y los derechos. */
export default function Privacidad() {
  return (
    <main className="shell" aria-labelledby="t-priv" data-testid="privacidad-pagina">
      <p><Link className="link-btn" to="/yo">‹ Yo</Link></p>
      <h1 id="t-priv">Privacidad y datos</h1>
      {PRIVACY_NOTICE.map((s) => <section key={s.title} className="card"><h3>{s.title}</h3><p>{s.text}</p></section>)}
      <section className="card" aria-label="Lo que recibe el coach" data-testid="coach-recibe">
        <h3>Lo que recibe el coach con IA</h3>
        <p className="hint">Solo si activas el coach. Con cada mensaje se envía lo que escribes y este resumen de tu contexto:</p>
        <ul>{COACH_SENDS.map((g) => <li key={g.keys[0]}>{g.label}</li>)}</ul>
        <p className="hint">No se envían tus medidas, tu estatura, tus respuestas de salud ni tu correo.</p>
      </section>
      <CuidamosLoQueEscribes />
      <CoachPrivacidad />
      <PrivacyBlock />
    </main>
  );
}

/** Descargar todo lo propio y borrar la cuenta (de verdad, con confirmación). */
function PrivacyBlock() {
  const nav = useNavigate(); const qc = useQueryClient();
  const [open, setOpen] = useState(false); const [word, setWord] = useState("");
  const download = useMutation({
    mutationFn: async () => {
      const data = await api<unknown>("/me/export");
      const url = URL.createObjectURL(new Blob([JSON.stringify(data, null, 2)], { type: "application/json" }));
      const a = document.createElement("a"); a.href = url; a.download = "mis-datos-ahu.json"; document.body.appendChild(a); a.click(); a.remove(); URL.revokeObjectURL(url);
    },
  });
  const del = useMutation({
    mutationFn: () => api("/me", { method: "DELETE", body: { confirm: "BORRAR" } }),
    onSuccess: () => { tokenStore.clear(); qc.clear(); if (PREVIEW) { void resetPreview?.().then(() => location.assign(location.pathname)); } else nav("/entrar"); },
  });
  return (
    <section className="card" aria-label="Tus datos" data-testid="privacidad">
      <h3>Tus datos</h3>
      <p className="hint">Puedes llevarte todo lo que Ahú guarda de ti, o borrar tu cuenta cuando quieras.</p>
      <div className="row"><button className="btn select" disabled={download.isPending} onClick={() => download.mutate()}>Descargar mis datos</button>
        <button className="btn ghost" onClick={() => setOpen((o) => !o)} aria-expanded={open}>Borrar mi cuenta</button></div>
      {download.isError && <ErrorBox error={download.error} onRetry={() => download.mutate()} />}
      {open && (
        <div className="card soft" role="group" aria-label="Confirmar el borrado">
          <p>Se borran tu plan, tus sesiones, tus platos, tus conversaciones y tus medidas. No se puede deshacer.</p>
          <div className="field"><label htmlFor="del-word">Escribe BORRAR para confirmar</label><input id="del-word" value={word} onChange={(e) => setWord(e.target.value)} autoComplete="off" /></div>
          <button className="btn ghost" disabled={word !== "BORRAR" || del.isPending} onClick={() => del.mutate()}>Borrar para siempre</button>
          {del.isError && <ErrorBox error={del.error} onRetry={() => del.mutate()} />}
        </div>
      )}
    </section>
  );
}

/** Lo que recuerda el coach y los permisos del coach (antes vivía en la pestaña Coach). */
function CoachPrivacidad() {
  const { data: st } = useCoach(); const qc = useQueryClient();
  const refresh = () => qc.invalidateQueries({ queryKey: ["coach"] });
  const delMem = useMutation({ mutationFn: (id: string) => api(`/coach/memory/${id}`, { method: "DELETE" }), onSuccess: refresh });
  const wipe = useMutation({ mutationFn: () => api("/coach/conversation", { method: "DELETE" }), onSuccess: () => { refresh(); qc.invalidateQueries({ queryKey: ["coach-days"] }); } });
  const consent = useMutation({ mutationFn: (v: { kind: "coach_ai" | "coach_memory"; accepted: boolean }) => api("/coach/consent", { method: "POST", body: v }), onSuccess: refresh });
  if (!st || !st.available) return null;
  return (
    <section className="card" aria-label="Privacidad del coach" data-testid="coach-privacidad">
      <h3>Lo que recuerda el coach</h3>
      <p className="hint" data-testid="sin-monitoreo">Nadie lee tu chat en tiempo real ni envía ayuda: si necesitas ayuda ahora, usa los teléfonos que te mostramos.</p>
      <p className="hint">Guardamos la conversación 30 días. Puedes borrarla y retirar tus permisos cuando quieras.</p>
      {st.memory.length === 0 ? <p className="hint">Nada por ahora.</p> : (
        <ul style={{ paddingLeft: 18 }}>{st.memory.map((m) => <li key={m.id}>{m.text} <span className="hint">({m.kind === "agreement" ? "acuerdo" : m.kind === "preference" ? "preferencia" : "contexto"})</span>{" "}
          <button className="btn ghost" onClick={() => delMem.mutate(m.id)} aria-label={`Borrar: ${m.text}`}>Borrar</button></li>)}</ul>
      )}
      <div className="row">
        <button className="btn ghost" onClick={() => wipe.mutate()} disabled={wipe.isPending}>Borrar la conversación</button>
        {st.consents.coach_memory && <button className="btn ghost" onClick={() => consent.mutate({ kind: "coach_memory", accepted: false })}>Retirar permiso de memoria</button>}
        {st.consents.coach_ai && <button className="btn ghost" onClick={() => consent.mutate({ kind: "coach_ai", accepted: false })}>Retirar permiso del coach</button>}
      </div>
      {(delMem.isError || wipe.isError || consent.isError) && <ErrorBox error={delMem.error ?? wipe.error ?? consent.error} />}
    </section>
  );
}

/** «Cómo cuidamos lo que escribes»: lo técnico que ya no estorba en la activación del coach (modelo, quién procesa, cuánto tiempo). */
function CuidamosLoQueEscribes() {
  const { data: st } = useCoach(); const { hash } = useLocation();
  useEffect(() => { if (hash === "#cuidamos") document.getElementById("cuidamos")?.scrollIntoView?.({ block: "start" }); }, [hash]);
  return (
    <section className="card" id="cuidamos" aria-label="Cómo cuidamos lo que escribes" data-testid="cuidamos">
      <h3>Cómo cuidamos lo que escribes</h3>
      <p>Hablas con una IA: Claude, un modelo de Anthropic que usamos a través de Amazon Bedrock (AWS). Ellos procesan tus mensajes solo para responderte.</p>
      <p className="hint">Guardamos la conversación 30 días y puedes borrarla cuando quieras (abajo). Tu permiso queda registrado con la fecha y la versión de este texto.</p>
      {st?.consentTexts?.coach_ai?.text && <p className="hint">{st.consentTexts.coach_ai.text}</p>}
    </section>
  );
}
