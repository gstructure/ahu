import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useMutation, useQueryClient } from "@tanstack/react-query";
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
