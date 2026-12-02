import { Link } from "react-router-dom";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { api, newKey } from "../api";
import { heldNotice } from "../copy";
import { useAssessment, useCoachMoment, useCurrentSession, useEnergyToday, useFlags, useHistory, useMoment, usePlates, usePlan, useProgression, useProtection, useWeekly } from "../hooks";
import { OfferCard } from "../weekly-ui";
import { GoalNudge } from "../goal-ui";
import { HelpResources } from "../components";
import { ErrorBox, Loading } from "../ui";
import { DISCLAIMER, byId, resourcesFor } from "@ahu/content";
import { coachLine, dayLabel, localDay, saludo, weekStart } from "../voice";
import { useEffect, useRef, useState } from "react";
import { KnowledgeCard } from "./Aprender";

export default function Today() {
  const plan = usePlan();
  const current = useCurrentSession();
  const accepted = plan.data?.status === "accepted";
  const prog = useProgression(accepted);
  const protection = useProtection();
  const assessment = useAssessment();
  const weekly = useWeekly();
  const historyQ = useHistory(); const flags = useFlags(); const energy = useEnergyToday(); const platesQ = usePlates();
  const moment = useCoachMoment().data?.moment ?? null;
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
  else if (accepted) { title = "Hoy toca"; body = ""; cta = { to: "/sesion", label: "Empezar sesión" }; }

  const now = new Date();
  const name = assessment.data?.data.name;
  const history = historyQ.data ?? [];
  const planned = p?.selection?.sessions;
  const doneCount = history.filter((s) => s.status === "completed" || s.status === "partial").length;
  const nextLetter: "A" | "B" = open ? open.letter : doneCount % 2 === 0 ? "A" : "B";
  const todaySession = planned?.[nextLetter] ?? [];
  const wk = weekStart(now);
  const thisWeek = history.filter((s) => (s.status === "completed" || s.status === "partial" || s.status === "external") && localDay(new Date(s.startedAt)) >= wk).length;
  const target = assessment.data?.data.daysPerWeek ?? p?.selection?.calendarPattern?.length ?? 2;
  const minutes = assessment.data?.data.minutes ?? 30;

  return (
    <main className="shell">
      {accepted && <p className="label" data-testid="dia-semana">{dayLabel(now, p?.acceptedAt)}</p>}
      <h1 data-testid="saludo" style={{ marginTop: 0 }}>{saludo(now, name)}</h1>
      {accepted && !notice ? (
        <>
          <section className="card clay coach-hoy" aria-label="Tu coach" data-testid="coach-hoy">
            <p className="label">Tu coach</p>
            <p style={{ marginTop: 0 }} data-testid="coach-linea">{moment && moment.id !== "minuto" ? moment.text : coachLine({ name, now, sessions: history, nextLetter, hasOpen: !!open })}</p>
            <Link className="coach-box" to="/coach?desde=hoy">¿Cómo llegas hoy? <span>Cuéntaselo a tu coach</span></Link>
          </section>
          {moment?.id === "minuto" && <MomentCard intro={moment.text} />}
          {energy.data?.active && (
            <section className="card soft" aria-label="Tu referencia de hoy" data-testid="energia-hoy">
              <p className="label">Tu referencia de hoy</p>
              <p style={{ margin: 0 }}>{energy.data.line}</p>
              {energy.data.mode === "macros" && energy.data.macros && <p className="hint">Proteína ≈ {energy.data.macros.eaten.proteinG} de {energy.data.macros.target.proteinG} g · Carbohidratos ≈ {energy.data.macros.eaten.carbsG} de {energy.data.macros.target.carbsG} g · Grasa ≈ {energy.data.macros.eaten.fatG} de {energy.data.macros.target.fatG} g</p>}
              {energy.data.reasonNote && <p className="hint">{energy.data.reasonNote}</p>}
            </section>
          )}
          <section className="card" aria-label="Sesión de hoy" data-testid="hoy-sesion">
            <p className="label">{open ? "Tu sesión sigue abierta" : `Hoy toca: sesión ${nextLetter}`}</p>
            <p style={{ margin: "0 0 4px" }}><strong>{minutes} min</strong> · {todaySession.length} ejercicios</p>
            {todaySession.length > 0 && <p className="hint">{todaySession.map((e) => e.name).join(" · ")}</p>}
            <Link className="btn primary" to="/sesion">{open ? "Retomar sesión" : "Empezar sesión"}</Link>
            {!open && flags.minimalSession && <p className="hint" style={{ marginTop: 8 }}>¿Poco tiempo? <Link to="/sesion?min=1">Haz la versión de 15 minutos</Link>.</p>}
          </section>
          <LifeEvents />
          <section className="card" aria-label="¿Qué almorzaste?" data-testid="hoy-almuerzo">
            <p className="label">¿Qué almorzaste?</p>
            <div className="row">
              <Link className="btn select" to="/comida?plato=ejecutivo">Almuerzo ejecutivo</Link>
              <Link className="btn ghost" to="/comida?plato=ayer">Lo mismo que ayer</Link>
              <Link className="btn ghost" to="/comida">Otro plato</Link>
            </div>
          </section>
          <section className="card soft" aria-label="Tu semana" data-testid="hoy-semana">
            <p style={{ margin: 0 }}><strong>{Math.min(thisWeek, target)} de {target}</strong> sesiones esta semana</p>
            <div className="bar" role="img" aria-label={`${Math.min(thisWeek, target)} de ${target} sesiones`}><i style={{ width: `${Math.min(100, (thisWeek / target) * 100)}%` }} /></div>
          </section>
        </>
      ) : (
        <>
          <h2 style={{ marginTop: 0 }}>{title}</h2>
          <p>{body}</p>
          {notice?.urgent ? <HelpResources resources={resourcesFor("urgent")} disclaimer={DISCLAIMER} /> : <Link className={notice ? "btn select" : "btn primary"} to={cta.to}>{cta.label}</Link>}
          <p style={{ marginTop: 12 }} className="row"><Link className="btn ghost" to="/comida">Armar un plato</Link><Link className="btn ghost" to="/coach">Hablar con el coach</Link></p>
        </>
      )}

      {(weekly.data?.window.state === "open" || weekly.data?.window.state === "pending_overdue") && (
        <section className="card soft" aria-label="Tu revisión" data-testid="review-card">
          <h3>Tu semana está lista para revisar</h3>
          <p>Un vistazo a la semana completa, con calma. Puedes hacerla ahora o más tarde.</p>
          <Link className="btn select" to="/revision">Revisar mi semana</Link>
        </section>
      )}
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

/** «Un minuto con tu coach»: un solo momento de aprendizaje al día, saltable. La tarjeta se queda mientras la miras, aunque ya cuente como hecha. */
function MomentCard({ intro }: { intro: string }) {
  const q = useMoment(); const qc = useQueryClient();
  const [card, setCard] = useState<import("../api").KnowledgeCardView | null>(null); const [skipped, setSkipped] = useState(false);
  useEffect(() => { if (q.data?.moment && !card) setCard(q.data.moment.card); }, [q.data, card]);
  const skip = useMutation({ mutationFn: (id: string) => api("/knowledge/moment/skip", { method: "POST", body: { cardId: id } }), onSuccess: () => { setSkipped(true); qc.invalidateQueries({ queryKey: ["moment"] }); } });
  if (!card || skipped) return null;
  return (
    <section aria-label="Un minuto con tu coach" data-testid="momento">
      <p className="label">Un minuto con tu coach</p>
      <p className="hint" style={{ marginTop: 0 }}>{intro}</p>
      <KnowledgeCard card={card} compact />
      <button className="btn ghost" style={{ marginBottom: 12 }} onClick={() => skip.mutate(card.id)}>Saltar por hoy</button>
    </section>
  );
}

const LIFE: [string, string][] = [["tarde", "Salí tarde"], ["sin_gym", "No hay gimnasio"], ["calle", "Comí en la calle"], ["social", "Fin de semana social"], ["sin_ganas", "Estoy sin ganas"]];
type LifeAction = { type: string; kind: string; to: string; cta: string; line: string; countsAsDay: boolean; alt?: { cta: string; line: string } };
/** «Se me complicó el día»: una salida de un toque, sin culpa. */
function LifeEvents() {
  const qc = useQueryClient(); const [action, setAction] = useState<LifeAction | null>(null); const [rest, setRest] = useState(false);
  const pick = useMutation({ mutationFn: (type: string) => api<{ action: LifeAction }>("/life-events", { method: "POST", body: { type } }), onSuccess: (r) => { setAction(r.action); setRest(false); qc.invalidateQueries({ queryKey: ["coach-moment"] }); } });
  return (
    <section className="card" aria-label="Se me complicó el día" data-testid="se-complico">
      <p className="label">Se me complicó el día</p>
      <div className="chips" role="group" aria-label="¿Qué pasó?">{LIFE.map(([k, l]) => <button key={k} className="chip" aria-pressed={action?.type === k} disabled={pick.isPending} onClick={() => pick.mutate(k)}>{l}</button>)}</div>
      {action && (
        <div role="status" data-testid="se-complico-accion">
          <p>{rest && action.alt ? action.alt.line : action.line}</p>
          <div className="row">
            {!rest && <Link className="btn select" to={action.to}>{action.cta}</Link>}
            {action.alt && !rest && <button className="btn ghost" onClick={() => setRest(true)}>{action.alt.cta}</button>}
            {action.countsAsDay && <span className="hint">Cuenta como día cumplido.</span>}
          </div>
        </div>
      )}
      {pick.isError && <ErrorBox error={pick.error} />}
    </section>
  );
}
