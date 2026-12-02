import { Link } from "react-router-dom";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { api, newKey } from "../api";
import { heldNotice } from "../copy";
import { useAssessment, useCurrentSession, usePlan, useProgress, useProgression, useProtection, useWeekly } from "../hooks";
import { OfferCard, ProgressCard } from "../weekly-ui";
import { GoalNudge } from "../goal-ui";
import { HelpResources } from "../components";
import { ErrorBox, Loading } from "../ui";
import { DISCLAIMER, byId, resourcesFor } from "@ahu/content";
import { saludo } from "../voice";
import { useRef, useState } from "react";

export default function Today() {
  const plan = usePlan();
  const current = useCurrentSession();
  const accepted = plan.data?.status === "accepted";
  const prog = useProgression(accepted);
  const protection = useProtection();
  const assessment = useAssessment();
  const weekly = useWeekly();
  const progress = useProgress();
  const qc = useQueryClient();
  const keys = useRef<Record<string, string>>({});
  // "Mantener" descarta la propuesta en esta visita; el servidor no cambia nada sin aceptación.
  const [kept, setKept] = useState<Set<string>>(new Set());
  const keep = (k: string) => setKept((s) => new Set(s).add(k));

  const accept = useMutation({
    mutationFn: (v: { exerciseId: string; body: object; k: string }) =>
      api(`/progression/${v.exerciseId}/accept`, { method: "POST", body: v.body, idempotencyKey: (keys.current[v.k] ??= newKey()) }),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["progression"] }); },
  });

  const clearSymptom = useMutation({
    mutationFn: (exerciseId: string) => api(`/progression/${exerciseId}/clear-symptom`, { method: "POST" }),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["progression"] }); },
  });

  const clarify = useMutation({
    mutationFn: () => api("/protection/clarify", { method: "POST", body: { misunderstanding: true } }),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["protection"] }); },
  });

  if (plan.isLoading || current.isLoading) return <main className="shell"><Loading /></main>;
  if (plan.error || current.error) return <main className="shell"><ErrorBox error={plan.error ?? current.error} onRetry={() => { plan.refetch(); current.refetch(); }} /></main>;

  const p = plan.data;
  const open = current.data;
  const proposals = (prog.data ?? []).filter((i) => (i.load.action === "propose" && !kept.has(`l-${i.exerciseId}`)) || (i.stageGate.action === "propose" && !kept.has(`s-${i.exerciseId}`)));

  let title = "Armemos tu plan";
  let body = "Me faltan unas respuestas para armar tu primera semana. Lo que ya contaste está guardado.";
  let cta: { to: string; label: string } = { to: "/onboarding", label: "Terminar de armar mi plan" };
  let notice: ReturnType<typeof heldNotice> | null = null;

  if (p?.status === "proposed") { title = "Tu propuesta está lista"; body = "Revísala con calma. Nada cambia hasta que la aceptes."; cta = { to: "/propuesta", label: "Revisar propuesta" }; }
  else if (p && (p.status === "held" || p.status === "not_covered")) { notice = heldNotice(p.selection); title = notice.title; body = notice.body; cta = { to: "/onboarding", label: "Revisar mis respuestas" }; }
  else if (accepted && open) { title = "Tu sesión sigue abierta"; body = "Puedes retomarla donde la dejaste."; cta = { to: "/sesion", label: "Retomar sesión" }; }
  else if (accepted) { title = "Hoy toca cuerpo completo"; body = "Si te apetece, empieza. Si hoy no se puede, también cuenta decidirlo."; cta = { to: "/sesion", label: "Empezar sesión" }; }

  return (
    <main className="shell">
      <p className="label" data-testid="saludo">{saludo(new Date(), assessment.data?.data.name)}</p>
      <h1>{title}</h1>
      <p>{body}</p>
      {notice?.urgent ? <HelpResources resources={resourcesFor("urgent")} disclaimer={DISCLAIMER} /> : <Link className="btn primary" to={cta.to}>{cta.label}</Link>}
      {accepted && !open && !notice && <p className="hint" style={{ marginTop: 8 }}>¿Poco tiempo? <Link to="/sesion?min=1">Haz la versión de 15 minutos</Link>.</p>}
      <p style={{ marginTop: 12 }} className="row"><Link className="btn ghost" to="/comida">Armar un plato</Link><Link className="btn ghost" to="/coach">Hablar con el coach</Link></p>

      {(weekly.data?.window.state === "open" || weekly.data?.window.state === "pending_overdue") && (
        <section className="card soft" aria-label="Tu revisión" data-testid="review-card">
          <h3>Tu semana está lista para revisar</h3>
          <p>Un vistazo a la semana completa, con calma. Puedes hacerla ahora o más tarde.</p>
          <Link className="btn select" to="/revision">Revisar mi semana</Link>
        </section>
      )}
      <ProgressCard progress={progress.data} />
      <GoalNudge />
      <OfferCard />

      {protection.data && protection.data.mode !== "standard" && (
        <section className="card clay" aria-label="Acompañamiento" style={{ marginTop: 18 }}>
          <h3>Vamos con calma</h3>
          <p>Por ahora pausamos las sugerencias sobre comida y cualquier oferta. Tu entrenamiento y tu historial siguen disponibles, y no se borra nada.</p>
          {protection.data.mode === "clarify_safety"
            ? <p className="hint">Si fue un malentendido, puedes decírnoslo.</p>
            : <p className="hint">Ahú no es atención clínica. Si lo que sientes se repite, hablarlo con un profesional con experiencia en conducta alimentaria puede ayudarte.</p>}
          {protection.data.resources.length > 0 && <HelpResources resources={protection.data.resources} disclaimer={protection.data.disclaimer} />}
          {protection.data.canClarify && <button className="btn ghost" disabled={clarify.isPending} onClick={() => clarify.mutate()}>Fue un malentendido</button>}
          {clarify.isError && <ErrorBox error={clarify.error} />}
        </section>
      )}

      {(prog.data ?? []).filter((i) => i.symptomHold).map((i) => (
        <section key={`s-${i.exerciseId}`} className="card clay" aria-label={`Molestia en ${byId(i.exerciseId)?.name ?? i.exerciseId}`} data-testid="symptom-card">
          <h3>¿Cómo sigue tu molestia?</h3>
          <p>Reportaste una molestia con «{byId(i.exerciseId)?.name ?? i.exerciseId}». Mientras no me digas que ya pasó, no subimos la carga de ese ejercicio.</p>
          <div className="row">
            <button className="btn select" disabled={clearSymptom.isPending} onClick={() => clearSymptom.mutate(i.exerciseId)}>Ya no tengo la molestia</button>
          </div>
        </section>
      ))}
      {proposals.map((it) => (
        <section key={it.exerciseId} className="card soft" aria-label={`Propuesta para ${it.exerciseId}`}>
          {it.stageGate.action === "propose" && !kept.has(`s-${it.exerciseId}`) && (
            <>
              <h3>¿Quieres aumentar un poco la demanda?</h3>
              <p>Llevas varias sesiones con buen control. Podemos pasar este ejercicio a dos series. Mantenerlo como está también es una buena decisión.</p>
              <div className="row">
                <button className="btn select" onClick={() => accept.mutate({ exerciseId: it.exerciseId, k: `stage-${it.exerciseId}`, body: { kind: "stage", wantsMoreDemand: true } })}>Sí, aumentar</button>
                <button className="btn ghost" onClick={() => keep(`s-${it.exerciseId}`)}>Mantener</button>
              </div>
            </>
          )}
          {it.load.action === "propose" && !kept.has(`l-${it.exerciseId}`) && (
            <>
              <h3>Un incremento pequeño de carga</h3>
              <p>Podrías pasar de {it.load.from} a {it.load.to} (+{Math.round((it.load.pct ?? 0) * 1000) / 10} %). Tú decides.</p>
              <div className="row">
                <button className="btn select" onClick={() => accept.mutate({ exerciseId: it.exerciseId, k: `load-${it.exerciseId}-${it.load.to}`, body: { kind: "load", to: it.load.to } })}>Aceptar</button>
                <button className="btn ghost" onClick={() => keep(`l-${it.exerciseId}`)}>Mantener</button>
              </div>
            </>
          )}
        </section>
      ))}
      {accept.isError && <ErrorBox error={accept.error} />}
    </main>
  );
}
