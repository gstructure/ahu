import { useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { api, ApiError, newKey, type Plan, type PlannedEx } from "../api";
import { CONSENT_TEXT, MISSING_LABELS, doseText, heldNotice, reasonText, restText, stageText } from "../copy";
import { usePlan } from "../hooks";
import { HelpResources } from "../components";
import { Choice, ErrorBox, Loading } from "../ui";
import { DISCLAIMER, resourcesFor } from "@ahu/content";

function SessionBlock({ letter, items, why }: { letter: string; items: PlannedEx[]; why: boolean }) {
  return (
    <section className="card" aria-label={`Sesión ${letter}`}>
      <p className="label">Sesión {letter}</p>
      <ol style={{ paddingLeft: 20, margin: 0 }}>
        {items.map((e) => (
          <li key={e.id} style={{ marginBottom: 10 }}>
            <strong>{e.name}</strong>
            <div className="dose">{doseText(e.dose)} · {stageText(e.stage)}</div>
            <div className="hint">{restText(e.restSeconds)}</div>
            {why && <div className="hint">Por qué: {reasonText(e.reason)}</div>}
          </li>
        ))}
      </ol>
    </section>
  );
}

export default function Proposal() {
  const { data: plan, isLoading, error, refetch } = usePlan();
  const qc = useQueryClient();
  const nav = useNavigate();
  const [why, setWhy] = useState(false);
  const [consent, setConsent] = useState(false); // nunca preseleccionada
  const key = useRef(newKey()); // misma intención => misma clave => un solo cambio
  const accept = useMutation({
    mutationFn: (p: Plan) => api<Plan>(`/plan/${p.id}/accept`, { method: "POST", idempotencyKey: key.current, body: { consentTextVersion: "aviso-1.0", accepted: true } }),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["plan"] }); nav("/", { replace: true }); },
  });
  const repropose = useMutation({ mutationFn: () => api<Plan>("/plan/propose", { method: "POST" }), onSuccess: (p) => { qc.setQueryData(["plan"], p); key.current = newKey(); } });

  if (isLoading) return <main className="shell"><Loading what="Revisando tus respuestas" /></main>;
  if (error) return <main className="shell"><ErrorBox error={error} onRetry={() => refetch()} /></main>;
  if (!plan) return <main className="shell"><p>Tu propuesta aparecerá cuando termines tus respuestas.</p><Link className="btn primary" to="/onboarding">Terminar de armar mi plan</Link></main>;

  const sel = plan.selection;
  if (plan.status !== "proposed") {
    const n = heldNotice(sel);
    return (
      <main className="shell">
        <h1>{n.title}</h1><p>{n.body}</p>
        {sel.screening.missing.length > 0 && (
          <div className="card clay"><p className="label">Pendiente</p><ul>{sel.screening.missing.map((m) => <li key={m}>{MISSING_LABELS[m] ?? m}</li>)}</ul></div>
        )}
        {n.urgent ? <HelpResources resources={resourcesFor("urgent")} disclaimer={DISCLAIMER} /> : <Link className="btn primary" to="/onboarding">Corregir mis respuestas</Link>}
      </main>
    );
  }

  const stale = accept.error instanceof ApiError && accept.error.code === "STALE_PROPOSAL";
  return (
    <main className="shell">
      <p className="label">Tu propuesta</p>
      <h1>Dos sesiones que se alternan.</h1>
      <p>Nos contaste dónde entrenas, tu equipo y tu tiempo. Las primeras sesiones sirven para comprobar si la dificultad y la duración te encajan: empezamos suave, con una serie por ejercicio.</p>
      {sel.sessions && <><SessionBlock letter="A" items={sel.sessions.A} why={why} /><SessionBlock letter="B" items={sel.sessions.B} why={why} /></>}
      <details className="panel"><summary>¿Por qué este plan?</summary><p className="hint">Las demostraciones visuales de cada ejercicio están en producción; por ahora verás instrucciones escritas. {/* lint-lang-allow: why */}</p></details>
      <div className="row" style={{ marginBottom: 18 }}>
        <button className="btn ghost" onClick={() => setWhy((w) => !w)} aria-pressed={why}>{why ? "Ocultar razones" : "Ver por qué"}</button>
        <Link className="btn ghost" to="/onboarding">Corregir mis respuestas</Link>
      </div>

      <section className="card soft" aria-labelledby="aviso">
        <h2 id="aviso">Antes de comenzar</h2>
        {CONSENT_TEXT.map((t) => <p key={t}>{t}</p>)}
        <Choice type="checkbox" name="consent" checked={consent} onChange={setConsent}>He leído los límites y riesgos explicados y decido participar voluntariamente.</Choice>
      </section>

      {stale && (
        <div className="status" role="alert"><p>Cambiaste tus respuestas después de esta propuesta. Hay que revisarla de nuevo antes de aceptar.</p>
          <button className="btn select" disabled={repropose.isPending} onClick={() => repropose.mutate()}>Actualizar propuesta</button></div>
      )}
      {accept.isError && !stale && <ErrorBox error={accept.error} onRetry={() => accept.mutate(plan)} />}
      <button className="btn primary" disabled={!consent || accept.isPending} onClick={() => accept.mutate(plan)}>{accept.isPending ? "Guardando…" : "Aceptar y ver mi plan"}</button>
      <p style={{ marginTop: 12 }}><Link className="btn ghost" to="/">Ahora no</Link></p>
    </main>
  );
}
