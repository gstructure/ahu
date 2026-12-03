import { useEffect, useState } from "react";
import { BottomSheet } from "../chrome";
import { useInstall } from "./install";

/** Los tres pasos del iPhone, dibujados (decorativos: el texto dice lo mismo). */
function Step({ n, text, children }: { n: number; text: string; children: React.ReactNode }) {
  return <li className="install-step"><svg width="44" height="44" viewBox="0 0 44 44" aria-hidden="true" focusable="false"><rect x="1" y="1" width="42" height="42" rx="10" fill="#E3EDE7" stroke="#1F5A45" /><g fill="none" stroke="#1F5A45" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">{children}</g></svg><span><b>{n}.</b> {text}</span></li>;
}

export function InstallSheet({ onClose }: { onClose: () => void }) {
  const { platform } = useInstall();
  return (
    <BottomSheet title="Ten Ahú en tu pantalla de inicio" onClose={onClose}>
      {platform === "ios" ? (
        <>
          <p>En el iPhone se hace desde Safari, en tres pasos:</p>
          <ol className="install-steps" data-testid="install-steps-ios">
            <Step n={1} text="Toca Compartir, el cuadrado con la flecha hacia arriba."><path d="M13 20v10h18V20M22 27V10M16 16l6-6 6 6" /></Step>
            <Step n={2} text="Elige «Agregar a inicio»."><rect x="12" y="12" width="20" height="20" rx="4" /><path d="M22 17v10M17 22h10" /></Step>
            <Step n={3} text="Toca «Agregar»."><path d="M13 23l6 6 12-14" /></Step>
          </ol>
          <p className="muted">Si no ves «Agregar a inicio», abre esta página en Safari.</p>
        </>
      ) : (
        <p data-testid="install-steps-other">Abre el menú de tu navegador (los tres puntos) y elige «Instalar app» o «Agregar a la pantalla de inicio».</p>
      )}
      <button type="button" className="btn select" onClick={onClose}>Listo</button>
    </BottomSheet>
  );
}

/** Invitación después de un momento de valor (entreno hecho / fin de la guía de comida). Nunca instalada; «Ahora no» la calla 14 días (máx. 3 veces). */
export function InstallInvite() {
  const i = useInstall(); const [steps, setSteps] = useState(false); const show = i.allowed;
  useEffect(() => { if (show) i.markShown(); }, [show]); // eslint-disable-line react-hooks/exhaustive-deps
  if (!show) return null;
  const accept = async () => { const r = await i.install(); if (r === "steps") setSteps(true); };
  return (
    <section className="install-card" data-testid="install-invite" aria-labelledby="inst-t">
      <h2 id="inst-t">Ten Ahú en tu pantalla de inicio</h2>
      <p>Se abre con un toque, como cualquier app.</p>
      <div className="install-actions">
        <button type="button" className="btn select" onClick={accept}>{i.hasPrompt ? "Instalar" : "Cómo instalar"}</button>
        <button type="button" className="btn ghost" onClick={i.dismiss}>Ahora no</button>
      </div>
      {steps && <InstallSheet onClose={() => setSteps(false)} />}
    </section>
  );
}

/** Entrada fija en Yo. Instalada: lo dice; si no se puede (navegador sin instalación), muestra el menú. */
export function InstallEntry() {
  const i = useInstall(); const [open, setOpen] = useState(false);
  if (i.standalone) return <p className="muted" data-testid="install-done">Ahú ya está en tu pantalla de inicio.</p>;
  const go = async () => { const r = await i.install(); if (r === "steps") setOpen(true); };
  return (
    <>
      <button type="button" className="row-link" data-testid="install-entry" onClick={go}>Instalar Ahú en tu teléfono</button>
      {open && <InstallSheet onClose={() => setOpen(false)} />}
    </>
  );
}
