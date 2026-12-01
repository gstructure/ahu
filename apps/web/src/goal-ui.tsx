import { useRef, useState } from "react";
import { Link } from "react-router-dom";
import { useMutation } from "@tanstack/react-query";
import { GOAL_COPY } from "@ahu/content";
import { api, newKey, type GoalPreview, type GoalRes, type GoalViewT } from "./api";
import { useGoal, useRefreshWeekly } from "./hooks";
import { ErrorBox } from "./ui";
import { fmtKg, parseNum } from "./weekly-ui";

const monthDay = (d: string) => new Date(`${d}T12:00:00Z`).toLocaleDateString("es-EC", { day: "numeric", month: "long", timeZone: "UTC" });
const monthYear = (d: string) => new Date(`${d}T12:00:00Z`).toLocaleDateString("es-EC", { month: "long", year: "numeric", timeZone: "UTC" });
type Avail = Extract<GoalRes, { available: true }>;

/** Barra discreta: verde selva sobre selva suave. Nunca rojo, nunca rosa, y no retrocede visualmente. */
export function Bar({ value, label }: { value: number; label: string }) {
  return <div className="bar" role="progressbar" aria-label={label} aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(value * 100)}><i style={{ width: `${Math.round(value * 100)}%` }} /></div>;
}

/** «Tu siguiente hito»: estado neutral, fecha como rango y, tras semanas lentas, la oferta de ajustar (siempre con aceptación). */
export function GoalCard({ goal, numbersVisible, compact = true }: { goal: GoalViewT; numbersVisible: boolean; compact?: boolean }) {
  const refresh = useRefreshWeekly(); const key = useRef(newKey());
  const adjust = useMutation({
    mutationFn: (kind: "maintenance" | "replan") => api("/goal/adjust", { method: "POST", body: { kind }, idempotencyKey: key.current }),
    onSuccess: () => { key.current = newKey(); refresh(); },
  });
  const [keep, setKeep] = useState(false);
  const n = goal.next;
  return (
    <section className="card soft" aria-label="Tu meta" data-testid="goal-card">
      <h3>{n ? GOAL_COPY.nextTitle : GOAL_COPY.title}</h3>
      {goal.reached && <p>{GOAL_COPY.reached}</p>}
      {n && (
        <>
          <p><strong>{GOAL_COPY.milestone(n.index, n.isFinal)}</strong>{numbersVisible && n.targetKg !== null ? ` · ${fmtKg(n.targetKg)}` : ""} · <span data-testid="goal-status">{GOAL_COPY.status[n.status]}</span></p>
          <Bar value={n.progress} label={`Progreso hacia ${GOAL_COPY.milestone(n.index, n.isFinal)}`} />
          <p className="hint">{GOAL_COPY.planned(monthDay(n.plannedDate))}{numbersVisible && n.bodyFatPct !== null ? ` · ${GOAL_COPY.bfLabel(n.bodyFatPct)}` : ""}</p>
          {n.status === "slower" && <p className="hint">{GOAL_COPY.slowerNote}</p>}
        </>
      )}
      {goal.projection && <p>{GOAL_COPY.projection(monthYear(goal.projection.earliest) === monthYear(goal.projection.latest) ? monthDay(goal.projection.earliest) : monthYear(goal.projection.earliest), monthYear(goal.projection.latest))}</p>}
      {goal.fast && <p className="hint">{GOAL_COPY.fast}</p>}
      {!numbersVisible && <p className="hint">{GOAL_COPY.hiddenNumbers}</p>}
      {goal.offerAdjust && !keep && (
        <div className="status" data-testid="goal-adjust">
          <p><strong>{GOAL_COPY.adjust.title}</strong></p><p>{GOAL_COPY.adjust.body}</p>
          <div className="row">
            <button className="btn select" disabled={adjust.isPending} onClick={() => adjust.mutate("replan")}>{GOAL_COPY.adjust.replan}</button>
            <button className="btn ghost" disabled={adjust.isPending} onClick={() => adjust.mutate("maintenance")}>{GOAL_COPY.adjust.maintenance}</button>
            <button className="btn ghost" onClick={() => setKeep(true)}>{GOAL_COPY.adjust.keep}</button>
          </div>
          {adjust.isError && <ErrorBox error={adjust.error} />}
        </div>
      )}
      {!compact && (
        <ol style={{ paddingLeft: 18 }} aria-label="Hitos">
          {goal.milestones.map((m) => (
            <li key={m.index}>
              <strong>{GOAL_COPY.milestone(m.index, m.isFinal)}</strong>{numbersVisible && m.targetKg !== null ? ` · ${fmtKg(m.targetKg)}` : ""} — {m.achievedOn ? GOAL_COPY.achieved(monthDay(m.achievedOn)) : GOAL_COPY.planned(monthDay(m.plannedDate))}
              {numbersVisible && m.bodyFatPct !== null && <span className="hint"> · {GOAL_COPY.bfLabel(m.bodyFatPct)}</span>}
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}

/** Indicador sutil en Hoy: solo cuando un hito está cerca o se acaba de lograr, y se puede cerrar. */
export function GoalNudge() {
  const g = useGoal();
  const [closed, setClosed] = useState<string | null>(null);
  if (!g.data || !g.data.available || !g.data.goal) return null;
  const goal = g.data.goal;
  const just = [...goal.milestones].reverse().find((m) => m.achievedOn && (Date.now() - Date.parse(`${m.achievedOn}T12:00:00Z`)) / 86_400_000 <= 7);
  const near = goal.nearNext && goal.next ? goal.next : null;
  const msg = just ? { id: `done-${just.index}`, text: GOAL_COPY.justReached(just.index, just.isFinal) } : near ? { id: `near-${near.index}`, text: GOAL_COPY.near(near.index, near.isFinal) } : null;
  let dismissed = false; try { dismissed = !!msg && localStorage.getItem(`ahu.goalnudge.${msg.id}`) === "1"; } catch { /* sin almacenamiento */ }
  if (!msg || dismissed || closed === msg.id) return null;
  return (
    <section className="card soft" aria-label="Hito" data-testid="goal-nudge">
      <p>{msg.text}</p>
      <div className="row">
        <Link className="btn select" to="/perfil">Ver mi meta</Link>
        <button className="btn ghost" onClick={() => { try { localStorage.setItem(`ahu.goalnudge.${msg.id}`, "1"); } catch { /* noop */ } setClosed(msg.id); }}>Cerrar</button>
      </div>
    </section>
  );
}

/** Definir la meta: la elige la persona; el servidor aplica los pisos y muestra por qué recorta. */
export function GoalSetup({ info }: { info: Avail }) {
  const refresh = useRefreshWeekly(); const key = useRef(newKey());
  const [kg, setKg] = useState(""); const [bf, setBf] = useState(""); const [bf0, setBf0] = useState("");
  const [preview, setPreview] = useState<GoalPreview | null>(null);
  const body = () => {
    const t = parseNum(kg), b = parseNum(bf), b0 = parseNum(bf0);
    return { ...(t !== undefined ? { targetKg: t } : b !== undefined ? { targetBodyFatPct: b } : {}), ...(b0 !== undefined ? { bodyFatPct0: b0 } : {}) };
  };
  const prev = useMutation({ mutationFn: () => api<GoalPreview>("/goal/preview", { method: "POST", body: body() }), onSuccess: setPreview });
  const save = useMutation({ mutationFn: () => api("/goal", { method: "POST", body: body(), idempotencyKey: key.current }), onSuccess: () => { setPreview(null); refresh(); } });
  if (info.needs.length > 0) {
    return <section className="card" aria-label="Tu meta"><h3>{GOAL_COPY.title}</h3>{info.needs.map((n) => <p key={n} className="hint">{GOAL_COPY.needs[n]}</p>)}</section>;
  }
  const ready = parseNum(kg) !== undefined || parseNum(bf) !== undefined;
  return (
    <section className="card" aria-label="Definir mi meta">
      <h3>{GOAL_COPY.title}</h3>
      <p>{GOAL_COPY.intro}</p>
      <div className="grid2">
        <div className="field"><label htmlFor="goal-kg">{GOAL_COPY.inputWeight}</label><input id="goal-kg" inputMode="decimal" value={kg} onChange={(e) => { setKg(e.target.value); setPreview(null); }} autoComplete="off" /></div>
        <div className="field"><label htmlFor="goal-bf">{GOAL_COPY.inputBf}</label><input id="goal-bf" inputMode="decimal" value={bf} onChange={(e) => { setBf(e.target.value); setPreview(null); }} autoComplete="off" /></div>
      </div>
      <div className="field"><label htmlFor="goal-bf0">{GOAL_COPY.inputBf0}</label><input id="goal-bf0" inputMode="decimal" value={bf0} onChange={(e) => { setBf0(e.target.value); setPreview(null); }} autoComplete="off" /><span className="hint">{GOAL_COPY.bfHint}</span></div>
      <button className="btn ghost" disabled={!ready || prev.isPending} onClick={() => prev.mutate()}>{GOAL_COPY.preview}</button>
      {preview && !preview.ok && <p className="status" role="alert">{(GOAL_COPY.blocks as Record<string, string>)[preview.reason] ?? GOAL_COPY.blocks.bad_target}</p>}
      {preview && preview.ok && (
        <div data-testid="goal-preview">
          {preview.clamped && <p className="status">{GOAL_COPY.clamp[preview.clamped.reason]}{preview.clamped.alsoHorizon && preview.clamped.reason !== "horizon" ? ` ${GOAL_COPY.horizonToo}` : ""}</p>}
          <ol style={{ paddingLeft: 18 }}>
            {preview.milestones.map((m) => <li key={m.index}><strong>{GOAL_COPY.milestone(m.index, m.isFinal)}</strong>{m.targetKg !== null ? ` · ${fmtKg(m.targetKg)}` : ""} — {GOAL_COPY.planned(monthDay(m.plannedDate))}{m.bodyFatPct !== null ? <span className="hint"> · {GOAL_COPY.bfLabel(m.bodyFatPct)}</span> : null}</li>)}
          </ol>
          <button className="btn select" disabled={save.isPending} onClick={() => save.mutate()}>{GOAL_COPY.save}</button>
        </div>
      )}
      {(prev.isError || save.isError) && <ErrorBox error={prev.error ?? save.error} />}
    </section>
  );
}

export function RetireGoal() {
  const refresh = useRefreshWeekly();
  const m = useMutation({ mutationFn: () => api("/goal", { method: "DELETE" }), onSuccess: refresh });
  return <p><button className="btn ghost" disabled={m.isPending} onClick={() => m.mutate()}>{GOAL_COPY.retire}</button></p>;
}
