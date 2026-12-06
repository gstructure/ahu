import { useState } from "react";
import { Link } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "../api";
import { useAssessment, useExperiment, useHistory, usePlan, useReturns, useWeekly } from "../hooks";
import { localDay } from "../voice";
import { DEFAULT_DAYS, WEEK_FULL, WEEK_SHORT } from "../training/days";
import { Choice, ErrorBox } from "../ui";
import { HistoryList } from "./History";

/** Lunes de la semana en hora de Guayaquil (para contar los entrenos de «esta semana»). */
const mondayOf = (d: Date) => { const day = localDay(d); const dow = (new Date(`${day}T12:00:00Z`).getUTCDay() + 6) % 7; return localDay(new Date(new Date(`${day}T12:00:00Z`).getTime() - dow * 86_400_000)); };

export default function Semana() {
  const hist = useHistory(); const ret = useReturns(); const weekly = useWeekly();
  const reviewOpen = weekly.data?.window.state === "open" || weekly.data?.window.state === "pending_overdue";
  const monday = mondayOf(new Date());
  const week = (hist.data ?? []).filter((s) => ["completed", "partial", "external"].includes(s.status) && localDay(new Date(s.startedAt)) >= monday).length;
  const experiment = useExperiment();
  const qc = useQueryClient();
  const home = useQuery({ queryKey: ["train-home"], queryFn: () => api<{ home: boolean }>("/training/home") });
  const setHome = useMutation({
    mutationFn: (v: boolean) => api<{ home: boolean }>("/training/home", { method: "PUT", body: { home: v } }),
    onSuccess: (r) => qc.setQueryData(["train-home"], r),
  });

  const plan = usePlan(); const assess = useAssessment();
  const planned = plan.data?.status === "accepted" ? plan.data : null;
  const need = (planned?.selection as { calendarPattern?: unknown[] } | undefined)?.calendarPattern?.length ?? assess.data?.data.daysPerWeek ?? 2;
  const current = planned?.trainingDays?.length ? planned.trainingDays : (DEFAULT_DAYS[need] ?? DEFAULT_DAYS[2]!);
  const [picked, setPicked] = useState<number[] | null>(null);
  const chosen = picked ?? current;
  const togglePick = (d: number) => setPicked(chosen.includes(d) ? chosen.filter((x) => x !== d) : chosen.length >= need ? [...chosen.slice(1), d] : [...chosen, d]);
  const saveDays = useMutation({
    mutationFn: (days: number[]) => api<{ days: number[] }>("/training/days", { method: "PUT", body: { days } }),
    onSuccess: () => { setPicked(null); qc.invalidateQueries({ queryKey: ["plan"] }); qc.invalidateQueries({ queryKey: ["today"] }); },
  });
  const dirty = picked !== null && [...picked].sort().join() !== [...current].sort().join();

  return (
    <main className="shell">
      <p className="label"><Link to="/yo">‹ Yo</Link></p>
      <h1>Mi semana</h1>
      {experiment.data?.current?.label && <p className="hint" data-testid="experimento-linea-semana">Desde esta semana: {experiment.data.current.label}.</p>}
      {reviewOpen && (
        <section className="card" aria-label="Tu revisión" data-testid="review-card">
          <p className="label">Tu semana</p><h2 style={{ marginTop: 0 }}>Hoy cierras tu semana</h2>
          <Link className="btn select" to="/revision">Revisar mi semana</Link>
        </section>
      )}
      <section className="card" aria-label="Dos datos" data-testid="dos-datos">
        <div className="stat"><span>Entrenos esta semana</span><strong data-testid="dato-entrenos">{week}</strong></div>
        <div className="stat"><span>Regresos</span><strong data-testid="dato-regresos">{ret.data?.returns ?? 0}</strong></div>
        <p className="hint" style={{ margin: "6px 0 0" }}>Lo que importa es volver.</p>
      </section>
      {planned && (
        <section className="card" aria-label="Mis días de entreno" data-testid="mis-dias">
          <h2>Mis días de entreno</h2>
          <div className="week-pick" role="group" aria-label="Días de entrenamiento">
            {WEEK_SHORT.map((sh, d) => { const on = chosen.includes(d); return (
              <button type="button" key={sh} className="day-btn" aria-pressed={on} aria-label={`${WEEK_FULL[d]}, ${on ? "entrenas" : "libre"}`} onClick={() => togglePick(d)}><span>{sh}</span><span className="tag" aria-hidden="true">{on ? "●" : "·"}</span></button>
            ); })}
          </div>
          <p className="hint" role="status">{chosen.length === need ? `${need} días elegidos. Tu historial no cambia.` : `Elige ${need - chosen.length} día${need - chosen.length === 1 ? "" : "s"} más`}</p>
          {saveDays.error && <ErrorBox error={saveDays.error} />}
          <button className="btn select" disabled={!dirty || chosen.length !== need || saveDays.isPending} onClick={() => saveDays.mutate(chosen)} data-testid="guardar-dias">Guardar mis días</button>
        </section>
      )}
      <section className="card" aria-label="Entreno en casa" data-testid="entreno-casa">
        <Choice type="checkbox" name="train-home" checked={home.data?.home === true} onChange={(v) => setHome.mutate(v)}>Entreno en casa</Choice>
        <p className="hint" style={{ margin: "6px 0 0" }}>Tus sesiones se arman con mancuernas o tu peso corporal. Tus días y tu historial no cambian; lo apagas cuando vuelvas al gimnasio.</p>
        {setHome.isError && <ErrorBox error={setHome.error} />}
      </section>
      <p className="hint"><Link to="/yo/medidas">Medidas y meta</Link> · tu punto de partida, tu estimación y tu historial viven ahí.</p>
      <HistoryList />
    </main>
  );
}
