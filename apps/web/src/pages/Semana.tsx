import { useState } from "react";
import { Link } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { MEASURES_COPY } from "@ahu/content";
import { api } from "../api";
import { useAssessment, useExperiment, useGoal, useHistory, usePlan, useProgress, useRefreshWeekly, useReturns } from "../hooks";
import { localDay } from "../voice";
import { DEFAULT_DAYS, WEEK_FULL, WEEK_SHORT } from "../training/days";
import { GoalCard, GoalSetup, RetireGoal } from "../goal-ui";
import { Choice, ErrorBox, Loading } from "../ui";
import { HistoryList } from "./History";
import { MeasureForm, ProgressCard, fmtCm, fmtDay, fmtKg, parseNum } from "../weekly-ui";

/** Lunes de la semana en hora de Guayaquil (para contar los entrenos de «esta semana»). */
const mondayOf = (d: Date) => { const day = localDay(d); const dow = (new Date(`${day}T12:00:00Z`).getUTCDay() + 6) % 7; return localDay(new Date(new Date(`${day}T12:00:00Z`).getTime() - dow * 86_400_000)); };

export default function Semana() {
  const hist = useHistory(); const ret = useReturns();
  const monday = mondayOf(new Date());
  const week = (hist.data ?? []).filter((s) => ["completed", "partial", "external"].includes(s.status) && localDay(new Date(s.startedAt)) >= monday).length;
  const experiment = useExperiment();
  const qc = useQueryClient(); const refresh = useRefreshWeekly();
  const progress = useProgress(); const goal = useGoal();
  const available = progress.data?.available === true;
  const profile = useQuery({ queryKey: ["body-profile"], queryFn: () => api<{ sex: "male" | "female" | "undisclosed" | null; heightCm: number | null }>("/body/profile"), enabled: available });
  const [height, setHeight] = useState("");
  const saveProfile = useMutation({
    mutationFn: (b: object) => api("/body/profile", { method: "PUT", body: b }),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["body-profile"] }); qc.invalidateQueries({ queryKey: ["goal"] }); qc.removeQueries({ queryKey: ["body-estimate"] }); },
  });
  const [wantEstimate, setWantEstimate] = useState(false);
  const estimate = useQuery({ queryKey: ["body-estimate"], queryFn: () => api<{ estimate: number | null }>("/body/estimate"), enabled: available && wantEstimate && progress.data?.available === true && progress.data.numbersVisible });
  const del = useMutation({ mutationFn: (id: string) => api(`/body/measures/${id}`, { method: "DELETE" }), onSuccess: () => { refresh(); qc.removeQueries({ queryKey: ["body-estimate"] }); } });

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

  if (progress.isLoading) return <main className="shell"><Loading /></main>;
  if (progress.error) return <main className="shell"><ErrorBox error={progress.error} onRetry={() => progress.refetch()} /></main>;
  const p = progress.data!;
  return (
    <main className="shell">
      <p className="label"><Link to="/yo">‹ Yo</Link></p>
      <h1>Mi semana y medidas</h1>
      {experiment.data?.current?.label && <p className="hint" data-testid="experimento-linea-semana">Desde esta semana: {experiment.data.current.label}.</p>}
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
      {p.available && (
        <>
          <ProgressCard progress={p} compact={false} />
          {goal.data?.available === true && (goal.data.goal ? <><GoalCard goal={goal.data.goal} numbersVisible={goal.data.numbersVisible} compact={false} /><RetireGoal /></> : <GoalSetup info={goal.data} />)}
          {p.hasBaseline && (
            <section className="card" aria-label="Medidas de la semana">
              <h3>{MEASURES_COPY.checkinTitle}</h3>
              <p className="hint">{MEASURES_COPY.checkinBody}</p>
              <MeasureForm kind="checkin" extra label="Guardar medidas de esta semana" />
            </section>
          )}
          {p.numbersVisible && p.history.length > 0 && (
            <section className="card" aria-label="Historial de medidas">
              <h3>Tus medidas</h3>
              <ul style={{ listStyle: "none", padding: 0 }}>
                {p.history.map((h) => (
                  <li key={h.id} className="stat">
                    <span>{h.kind === "baseline" ? "Punto de partida" : "Check-in"} · {fmtDay(h.takenOn)}</span>
                    <span>{h.weightKg !== null ? fmtKg(h.weightKg) : ""}{h.weightKg !== null && h.waistCm !== null ? " · " : ""}{h.waistCm !== null ? fmtCm(h.waistCm) : ""}
                      {" "}<button className="btn ghost" style={{ minHeight: 44, padding: "0 12px" }} aria-label={`Borrar medida del ${fmtDay(h.takenOn)}`} onClick={() => del.mutate(h.id)}>Borrar</button></span>
                  </li>
                ))}
              </ul>
            </section>
          )}
          {p.numbersVisible && (
            <section className="card" aria-label="Estimación de grasa corporal">
              <h3>{MEASURES_COPY.navyTitle}</h3>
              <p className="hint">{MEASURES_COPY.navyNote}</p>
              <div className="grid2">
                <div className="field"><label htmlFor="pf-sex">Sexo (para la fórmula)</label>
                  <select id="pf-sex" value={profile.data?.sex ?? ""} onChange={(e) => saveProfile.mutate({ sex: e.target.value || null })}>
                    <option value="">Sin indicar</option><option value="female">Mujer</option><option value="male">Hombre</option><option value="undisclosed">Prefiero no decir</option>
                  </select></div>
                <div className="field"><label htmlFor="pf-h">Estatura (cm)</label>
                  <input id="pf-h" inputMode="decimal" defaultValue={profile.data?.heightCm ?? ""} key={profile.data?.heightCm ?? "x"} onChange={(e) => setHeight(e.target.value)} onBlur={() => { const v = parseNum(height); if (v !== undefined) saveProfile.mutate({ heightCm: v }); }} /></div>
              </div>
              {!wantEstimate ? <button className="btn ghost" onClick={() => setWantEstimate(true)}>Ver estimación</button>
                : estimate.isLoading ? <Loading /> : estimate.data?.estimate != null ? <p data-testid="navy-estimate">≈ {estimate.data.estimate} % (estimación aproximada)</p> : <p className="hint">{MEASURES_COPY.noEstimate}</p>}
            </section>
          )}
        </>
      )}
      <HistoryList />
    </main>
  );
}
