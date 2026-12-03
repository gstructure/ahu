import { useEffect, useRef, useState, type ReactNode } from "react";
import { useConsentText } from "../hooks";

const Icon = ({ children }: { children: ReactNode }) => (
  <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{children}</svg>
);

const PILLARS: { title: string; body: string; icon: ReactNode }[] = [
  { title: "Ahú te orienta, no te cura", body: "No reemplaza a un médico ni a un nutricionista.", icon: <Icon><circle cx="12" cy="12" r="9" /><path d="M12 8v5" /><path d="M12 16.5v.5" /></Icon> },
  { title: "Si algo duele, paras", body: "Puedes detener cualquier ejercicio. Nunca se entrena con dolor.", icon: <Icon><rect x="6" y="5" width="4" height="14" rx="1" /><rect x="14" y="5" width="4" height="14" rx="1" /></Icon> },
  { title: "Tus datos son tuyos", body: "Puedes descargarlos o borrarlos cuando quieras.", icon: <Icon><path d="M12 3l7 3v5c0 4.5-3 8-7 10-4-2-7-5.5-7-10V6z" /></Icon> },
];

/**
 * El único consentimiento de participación («Antes de empezar»): tres ideas, el aviso completo desplegable y un botón explícito.
 * El texto y su versión salen del servidor; la versión que se envía es la que se mostró, y el servidor rechaza cualquier otra.
 */
export function ParticipationConsent({ onAccept, onBack, pending, error }: { onAccept: (version: string) => void; onBack: () => void; pending: boolean; error?: ReactNode }) {
  const text = useConsentText();
  const [full, setFull] = useState(false);
  const title = useRef<HTMLHeadingElement>(null);
  useEffect(() => { title.current?.focus(); }, []);
  return (
    <main className="shell" aria-labelledby="t-acuerdo">
      <div className="step-top">
        <button type="button" className="back-btn" aria-label="Volver" onClick={onBack}>
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M15 5l-7 7 7 7" /></svg>
        </button>
        <span className="label">Paso 2 de 2</span>
      </div>
      <h1 id="t-acuerdo" ref={title} tabIndex={-1}>Antes de empezar, tres cosas</h1>
      {PILLARS.map((p) => (
        <div className="pillar" key={p.title}><div className="ico">{p.icon}</div><div><p className="t">{p.title}</p><p className="d">{p.body}</p></div></div>
      ))}
      <button type="button" className="link-btn" aria-expanded={full} aria-controls="aviso-completo" onClick={() => setFull((f) => !f)}>{full ? "Ocultar el aviso completo" : "Leer el aviso completo"}</button>
      {full && (
        <div className="full-notice" id="aviso-completo" role="region" aria-label="Aviso de participación completo">
          {text.data ? text.data.text.map((t) => <p key={t} style={{ margin: "0 0 8px" }}>{t}</p>) : <p style={{ margin: 0 }}>Cargando el aviso…</p>}
        </div>
      )}
      {error}
      <div className="cta-col">
        <button type="button" className="btn primary big" disabled={pending || !text.data} onClick={() => text.data && onAccept(text.data.version)}>{pending ? "Guardando…" : "Acepto y empiezo"}</button>
        <button type="button" className="link-btn" style={{ alignSelf: "center", textDecoration: "none" }} onClick={onBack}>Ahora no</button>
      </div>
    </main>
  );
}
