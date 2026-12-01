import { useRef, useState } from "react";
import { Link } from "react-router-dom";
import { useMutation } from "@tanstack/react-query";
import { MEASURES_COPY, REVIEW_COPY } from "@ahu/content";
import { api, newKey, type ReviewRes } from "../api";
import { useGoal, useRefreshWeekly, useWeekly } from "../hooks";
import { GoalCard } from "../goal-ui";
import { Choice, ErrorBox, Loading } from "../ui";
import { OfferCard, SummaryBlock, fmtDay, parseNum } from "../weekly-ui";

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
  const [days, setDays] = useState<"" | "2" | "3">(""); const [mins, setMins] = useState<"" | "20" | "30">("");
  const [w, setW] = useState(""); const [c, setC] = useState("");
  const [result, setResult] = useState<ReviewRes | null>(null);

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

  const baselineMode = d.measures.available && !(d.progress?.available && d.progress.hasBaseline);
  const planBlocked = next === "change_plan" && !days && !mins;
  return (
    <main className="shell">
      <p className="label">{REVIEW_COPY.title}</p>
      <h1>Del {fmtDay(d.summary.periodStart)} al {fmtDay(d.summary.periodEnd)}</h1>
      <p>{REVIEW_COPY.opening}</p>
      {d.window.short && <p className="status">{REVIEW_COPY.shortPeriod}</p>}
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
      <fieldset>
        <legend>{REVIEW_COPY.weekendQuestion}</legend>
        {REVIEW_COPY.weekendOptions.map((o) => <Choice key={o.id} type="radio" name="weekend" value={o.id} checked={weekend === o.id} onChange={() => setWeekend(o.id as "same")}>{o.label}</Choice>)}
      </fieldset>
      <fieldset>
        <legend>{REVIEW_COPY.closeQuestion}</legend>
        {REVIEW_COPY.nextOptions.map((o) => <Choice key={o.id} type="radio" name="next" value={o.id} checked={next === o.id} onChange={() => setNext(o.id as "keep_all")}>{o.label}</Choice>)}
      </fieldset>
      {next === "change_plan" && (
        <div className="card">
          <div className="grid2">
            <div className="field"><label htmlFor="rv-days">Días por semana</label>
              <select id="rv-days" value={days} onChange={(e) => setDays(e.target.value as "2")}><option value="">Sin cambio</option><option value="2">2</option><option value="3">3</option></select></div>
            <div className="field"><label htmlFor="rv-mins">Minutos por sesión</label>
              <select id="rv-mins" value={mins} onChange={(e) => setMins(e.target.value as "20")}><option value="">Sin cambio</option><option value="20">20</option><option value="30">30</option></select></div>
          </div>
          <p className="hint">{REVIEW_COPY.planChangeNote}</p>
        </div>
      )}
      <button className="btn primary" disabled={complete.isPending || planBlocked} onClick={() => complete.mutate()}>Cerrar mi semana</button>
      {complete.isError && <ErrorBox error={complete.error} onRetry={() => complete.mutate()} />}
    </main>
  );
}
