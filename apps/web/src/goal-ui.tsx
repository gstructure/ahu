import { useRef, useState } from "react";
import { Link } from "react-router-dom";
import { useMutation } from "@tanstack/react-query";
import { GOAL_COPY } from "@ahu/content";
import { api, newKey, type GoalViewT } from "./api";
import { useGoal, useRefreshWeekly } from "./hooks";
import { ErrorBox } from "./ui";
import { fmtKg } from "./weekly-ui";

const monthDay = (d: string) => new Date(`${d}T12:00:00Z`).toLocaleDateString("es-EC", { day: "numeric", month: "long", timeZone: "UTC" });
const monthYear = (d: string) => new Date(`${d}T12:00:00Z`).toLocaleDateString("es-EC", { month: "long", year: "numeric", timeZone: "UTC" });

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
        <Link className="btn select" to="/yo">Ver mi meta</Link>
        <button className="btn ghost" onClick={() => { try { localStorage.setItem(`ahu.goalnudge.${msg.id}`, "1"); } catch { /* noop */ } setClosed(msg.id); }}>Cerrar</button>
      </div>
    </section>
  );
}
