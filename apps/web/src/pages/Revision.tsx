import { useRef, useState } from "react";
import { Link } from "react-router-dom";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { MEASURES_COPY, REVIEW_COPY } from "@ahu/content";
import { api, newKey, type ReviewRes } from "../api";
import { useAssessment, useGoal, useKnowledge, useRefreshWeekly, useWeekly } from "../hooks";
import { Loader } from "../loader";
import { GoalCard } from "../goal-ui";
import { Choice, ErrorBox, Loading } from "../ui";
import { OfferCard, SummaryBlock, fmtDay, parseNum } from "../weekly-ui";
import { VERDICT_LABEL } from "./Aprender";
import { localDay } from "../voice";

function Done({ r }: { r: ReviewRes }) {
  const goal = useGoal();
  return (
    <>
      <p className="label">Tu semana</p>
      <h1>Semana del {fmtDay(r.periodStart)} al {fmtDay(r.periodEnd)}</h1>
      {r.short && <p className="hint">{REVIEW_COPY.shortPeriod}</p>}
      <section className="card"><SummaryBlock s={r.summary} /></section>
      {r.feedback && <section className="card soft" data-testid="review-feedback"><p>{r.feedback}</p></section>}
      {goal.data?.available === true && goal.data.goal && <GoalCard goal={goal.data.goal} numbersVisible={goal.data.numbersVisible} />}
      <p>{REVIEW_COPY.closing}</p>
    </>
  );
}

export default function Revision() {
  const weekly = useWeekly(); const refresh = useRefreshWeekly(); const goal = useGoal();
  const key = useRef(newKey());
  const [weekend, setWeekend] = useState<"same" | "changed" | "skip" | "">("");
  const [next, setNext] = useState<"keep_all" | "change_plan" | "skip" | "">("");
  const [days, setDays] = useState<"" | "2" | "3" | "4">(""); const [mins, setMins] = useState<"" | "20" | "30" | "45" | "60">("");
  const [step, setStep] = useState<1 | 2 | 3 | 4>(1); const know = useKnowledge(); const qcl = useQueryClient(); const assess = useAssessment(); const nm = assess.data?.data.name;
  const [w, setW] = useState(""); const [c, setC] = useState("");
  const [result, setResult] = useState<ReviewRes | null>(null);

  const endTrial = useMutation({ mutationFn: (v: { id: string; keep: boolean }) => api(`/knowledge/${v.id}/trial`, { method: "POST", body: { keep: v.keep } }), onSuccess: () => { qcl.invalidateQueries({ queryKey: ["knowledge"] }); qcl.invalidateQueries({ queryKey: ["plan"] }); } });
  const complete = useMutation({
    mutationFn: async () => {
      const d = weekly.data!;
      const wv = parseNum(w), cv = parseNum(c);
      const prog = d.progress && d.progress.available ? d.progress : null;
      const measure = d.measures.available && (wv !== undefined || cv !== undefined)
        ? { kind: prog?.hasBaseline ? "checkin" : "baseline", values: { ...(wv !== undefined ? { weightKg: wv } : {}), ...(cv !== undefined ? { waistCm: cv } : {}) } } : undefined;
      return api<{ review: ReviewRes }>("/weekly/complete", { method: "POST", idempotencyKey: key.current, body: {
        weekStart: d.window.weekStart, weekend: weekend || "skip", next: next || "skip",
        ...(next === "change_plan" ? { availability: { ...(days ? { daysPerWeek: Number(days) } : {}), ...(mins ? { minutes: Number(mins) } : {}) } } : {}),
        ...(measure ? { measure } : {}),
      } });
    },
    onSuccess: (r) => { setResult(r.review); refresh(); },
  });

  if (weekly.isLoading) return <main className="shell"><Loading /></main>;
  if (weekly.error || !weekly.data) return <main className="shell"><ErrorBox error={weekly.error} onRetry={() => weekly.refetch()} /></main>;
  const d = weekly.data;

  if (result) return <main className="shell"><Done r={result} /><OfferCard /><Link className="btn ghost" to="/">Volver a Hoy</Link></main>;
  if (d.window.state === "done" && d.review) return <main className="shell"><Done r={d.review} /><Link className="btn ghost" to="/historial">Ver mis revisiones</Link></main>;
  if (d.window.state === "not_yet" || !d.summary) {
    return (
      <main className="shell">
        <p className="label">Tu semana</p>
        <h1>Tu revisión se abre el domingo.</h1>
        <p>Cuando llegue, verás la semana completa, incluido el fin de semana. Mientras tanto no hay nada que hacer.</p>
        <Link className="btn ghost" to="/">Volver a Hoy</Link>
      </main>
    );
  }

  // Lo que aprendió y decidió en el periodo (belief_map): solo fechas dentro de la semana revisada.
  const inWeek = (iso: string | null) => !!iso && localDay(new Date(iso)) >= d.summary!.periodStart && localDay(new Date(iso)) <= d.summary!.periodEnd;
  const cards = know.data?.cards ?? [];
  const learned = cards.filter((c) => c.kind === "myth" && inWeek(c.state.resolvedAt));
  const decided = cards.filter((c) => c.kind === "decision" && c.state.decision && inWeek(c.state.decidedAt));
  const trials = cards.filter((c) => c.kind === "decision" && c.state.trialOption && c.state.trialUntil && new Date(c.state.trialUntil) <= new Date());
  const baselineMode = d.measures.available && !(d.progress?.available && d.progress.hasBaseline);
  const planBlocked = next === "change_plan" && !days && !mins;
  const x = d.summary.sessions; const did = x.completed + x.partial + x.external;
  /** Propuesta concreta armada con los datos de la semana (sin modelo). Siempre se puede mantener todo igual. */
  const proposal = x.planned !== null && did >= x.planned
    ? "Esta semana cumpliste lo previsto. Mi propuesta: mantener todo igual la próxima."
    : x.planned !== null && did === 0
    ? "Esta semana no se pudo entrenar, y eso pasa. Mi propuesta: probar con menos minutos por sesión para que sea más fácil empezar, o mantener todo igual."
    : "Mi propuesta: mantener tu plan y, si algo no te cuadró en tu semana, ajustar días o minutos.";
  const Say = ({ children }: { children: React.ReactNode }) => <div className="bubble coach" data-testid="coach-revision">{children}</div>;
  return (
    <main className="shell">
      <p className="label">{REVIEW_COPY.title} · paso {step} de 4</p>
      {step === 1 && (
        <>
          <h1>Veamos tu semana{nm ? `, ${nm}` : ""}.</h1>
          <Say>{REVIEW_COPY.opening}</Say>
          <p className="label">Del {fmtDay(d.summary.periodStart)} al {fmtDay(d.summary.periodEnd)}</p>
          {d.window.short && <p className="status">{REVIEW_COPY.shortPeriod}</p>}
          {d.anyDay && <p className="hint" data-testid="anyday">Disponible cualquier día en la vista previa; en la app real se abre el domingo.</p>}
          <section className="card" aria-label="Resumen de la semana">
            <SummaryBlock s={d.summary} />
            <p className="hint">{REVIEW_COPY.plateNote}</p>
          </section>
          {d.agreements.length > 0 && (
            <section className="card" aria-label="Tus acuerdos">
              <h3>Tus acuerdos</h3>
              <ul>{d.agreements.map((a) => <li key={a.id}>{a.text}</li>)}</ul>
              <p className="hint">Se mantienen igual salvo que tú los cambies desde el coach.</p>
            </section>
          )}
          {goal.data?.available === true && goal.data.goal && <GoalCard goal={goal.data.goal} numbersVisible={goal.data.numbersVisible} />}
          <button className="btn primary" onClick={() => setStep(2)}>Seguir</button>
        </>
      )}
      {step === 2 && (
        <>
          <h1>Esta semana aprendiste y decidiste</h1>
          {(learned.length + decided.length + trials.length) === 0 && <p>Esta semana no hubo fichas nuevas, y está bien: aprender nunca bloquea entrenar.</p>}
          {learned.length > 0 && <section className="card" aria-label="Aprendiste"><p className="label">Aprendiste</p><ul>{learned.map((c) => <li key={c.id}>{c.title} · {c.verdict ? VERDICT_LABEL[c.verdict] : "Mito"}</li>)}</ul></section>}
          {decided.map((c) => {
            const o = c.options?.find((x) => x.id === c.state.decision);
            return (
              <section key={c.id} className="card" aria-label={`Decidiste: ${c.title}`} data-testid="decided">
                <p className="label">Decidiste</p><p style={{ margin: "0 0 6px" }}><strong>{c.title}</strong> → {o?.label}</p>
                <div className="row"><button className="btn ghost" onClick={() => undefined} aria-pressed="true">Mantener</button>
                  <Link className="btn ghost" to={`/coach?vista=aprender&ficha=${c.id}`}>Cambiar</Link>
                  <Link className="btn ghost" to={`/coach?vista=aprender&ficha=${c.id}`}>Probar otra opción dos semanas</Link></div>
              </section>
            );
          })}
          {trials.map((c) => (
            <section key={c.id} className="card clay" aria-label={`Prueba terminada: ${c.title}`}>
              <p className="label">Terminó tu prueba de dos semanas</p><p><strong>{c.title}</strong>: ¿te quedas con {c.options?.find((x) => x.id === c.state.trialOption)?.label}?</p>
              <div className="row"><button className="btn select" onClick={() => endTrial.mutate({ id: c.id, keep: true })}>Quedarme con la prueba</button><button className="btn ghost" onClick={() => endTrial.mutate({ id: c.id, keep: false })}>Volver a la anterior</button></div>
            </section>
          ))}
          <div className="row"><button className="btn ghost" onClick={() => setStep(1)}>Atrás</button><button className="btn primary" onClick={() => setStep(3)}>Seguir</button></div>
        </>
      )}
      {step === 3 && (
        <>
          <h1>¿Qué ayudó y qué cambió?</h1>
          <fieldset>
            <legend>{REVIEW_COPY.weekendQuestion}</legend>
            {REVIEW_COPY.weekendOptions.map((o) => <Choice key={o.id} type="radio" name="weekend" value={o.id} checked={weekend === o.id} onChange={() => setWeekend(o.id as "same")}>{o.label}</Choice>)}
          </fieldset>
          {d.measures.available && (
            <section className="card soft" aria-label="Medidas">
              <h3>{baselineMode ? MEASURES_COPY.baselineTitle : MEASURES_COPY.checkinTitle}</h3>
              <p>{baselineMode ? MEASURES_COPY.baselineBody : MEASURES_COPY.checkinBody}</p>
              {!d.measures.numbersVisible && <p className="hint">{MEASURES_COPY.hidden}</p>}
              <div className="grid2">
                <div className="field"><label htmlFor="rv-w">Peso (kg)</label><input id="rv-w" inputMode="decimal" value={w} onChange={(e) => setW(e.target.value)} autoComplete="off" /></div>
                <div className="field"><label htmlFor="rv-c">Cintura (cm, opcional)</label><input id="rv-c" inputMode="decimal" value={c} onChange={(e) => setC(e.target.value)} autoComplete="off" /></div>
              </div>
            </section>
          )}
          <div className="row"><button className="btn ghost" onClick={() => setStep(2)}>Atrás</button><button className="btn primary" onClick={() => setStep(4)}>Seguir</button></div>
        </>
      )}
      {step === 4 && (
        <>
          <h1>La semana que viene</h1>
          <Say>{proposal}</Say>
          <fieldset>
            <legend>{REVIEW_COPY.closeQuestion}</legend>
            {REVIEW_COPY.nextOptions.map((o) => <Choice key={o.id} type="radio" name="next" value={o.id} checked={next === o.id} onChange={() => setNext(o.id as "keep_all")}>{o.label}</Choice>)}
          </fieldset>
          {next === "change_plan" && (
            <div className="card">
              <div className="grid2">
                <div className="field"><label htmlFor="rv-days">Días por semana</label>
                  <select id="rv-days" value={days} onChange={(e) => setDays(e.target.value as "2")}><option value="">Sin cambio</option><option value="2">2</option><option value="3">3</option><option value="4">4</option></select></div>
                <div className="field"><label htmlFor="rv-mins">Minutos por sesión</label>
                  <select id="rv-mins" value={mins} onChange={(e) => setMins(e.target.value as "20")}><option value="">Sin cambio</option><option value="20">20</option><option value="30">30</option><option value="45">45</option><option value="60">60</option></select></div>
              </div>
              <p className="hint">{REVIEW_COPY.planChangeNote}</p>
            </div>
          )}
          <div className="row">
            <button className="btn ghost" onClick={() => setStep(3)}>Atrás</button>
            <button className="btn primary" disabled={complete.isPending || planBlocked} onClick={() => complete.mutate()}>{complete.isPending ? <Loader size="inline" label="Cerrando tu semana" /> : "Cerrar mi semana"}</button>
          </div>
          {complete.isError && <ErrorBox error={complete.error} onRetry={() => complete.mutate()} />}
        </>
      )}
    </main>
  );
}
