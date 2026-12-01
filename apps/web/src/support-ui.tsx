import { useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { api, type HelpResource } from "./api";
import { HelpResources } from "./components";
import { Choice, ErrorBox } from "./ui";

export const CATEGORY_LABEL = {
  login: "No pude entrar", not_loading: "Algo no cargó", text_unclear: "Un texto no se entiende",
  number_wrong: "Un número me parece incorrecto", uncomfortable: "Me sentí incómodo/a con algo", other: "Otro",
} as const;
export const SCREEN_LABEL = { today: "Hoy", session: "Sesión", food: "Comida", coach: "Coach", review: "Revisión", profile: "Perfil", other: "Otra" } as const;
type Cat = keyof typeof CATEGORY_LABEL; type Scr = keyof typeof SCREEN_LABEL;

/** Reportar un problema: solo opciones cerradas (nada de texto libre que arrastre datos sensibles). */
export function ReportProblem() {
  const [open, setOpen] = useState(false);
  const [cat, setCat] = useState<Cat | "">(""); const [scr, setScr] = useState<Scr>("other"); const [contact, setContact] = useState(false);
  const [done, setDone] = useState<{ resources?: HelpResource[]; disclaimer?: string } | null>(null);
  const send = useMutation({
    mutationFn: () => api<{ resources?: HelpResource[]; disclaimer?: string }>("/support/report", { method: "POST", body: { category: cat, screen: scr, canContact: contact } }),
    onSuccess: (r) => setDone(r),
  });
  if (done) {
    return (
      <section className="card" aria-label="Reporte enviado" data-testid="report-done">
        <p>Gracias, recibimos tu reporte.</p>
        {done.resources && <HelpResources resources={done.resources} disclaimer={done.disclaimer ?? null} title="Si lo necesitas, aquí hay ayuda" />}
      </section>
    );
  }
  if (!open) return <p><button className="btn ghost" onClick={() => setOpen(true)}>Reportar un problema</button></p>;
  return (
    <section className="card" aria-label="Reportar un problema">
      <h3>Reportar un problema</h3>
      <p className="hint">Elige una opción. No hace falta escribir nada.</p>
      <fieldset>
        <legend>¿Qué pasó?</legend>
        {(Object.keys(CATEGORY_LABEL) as Cat[]).map((c) => <Choice key={c} type="radio" name="rp-cat" value={c} checked={cat === c} onChange={() => setCat(c)}>{CATEGORY_LABEL[c]}</Choice>)}
      </fieldset>
      <div className="field"><label htmlFor="rp-scr">¿En qué pantalla?</label>
        <select id="rp-scr" value={scr} onChange={(e) => setScr(e.target.value as Scr)}>{(Object.keys(SCREEN_LABEL) as Scr[]).map((s) => <option key={s} value={s}>{SCREEN_LABEL[s]}</option>)}</select></div>
      <Choice type="checkbox" name="rp-contact" checked={contact} onChange={setContact}>Puedes escribirme a mi correo para ayudarme</Choice>
      <button className="btn select" disabled={!cat || send.isPending} onClick={() => send.mutate()}>Enviar reporte</button>
      {send.isError && <ErrorBox error={send.error} />}
    </section>
  );
}
