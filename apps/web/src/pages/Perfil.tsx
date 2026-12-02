import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { MEASURES_COPY } from "@ahu/content";
import { api, tokenStore } from "../api";
import { useGoal, useOffer, useProgress, useRefreshWeekly } from "../hooks";
import { GoalCard, GoalSetup, RetireGoal } from "../goal-ui";
import { ErrorBox, Loading } from "../ui";
import { HistoryList } from "./History";
import { ReportProblem } from "../support-ui";
import { MeasureForm, ProgressCard, fmtCm, fmtDay, fmtKg, parseNum } from "../weekly-ui";

export default function Perfil() {
  const nav = useNavigate(); const qc = useQueryClient(); const refresh = useRefreshWeekly();
  const progress = useProgress(); const offer = useOffer(); const goal = useGoal();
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

  if (progress.isLoading) return <main className="shell"><Loading /></main>;
  if (progress.error) return <main className="shell"><ErrorBox error={progress.error} onRetry={() => progress.refetch()} /></main>;
  const p = progress.data!;
  return (
    <main className="shell">
      <p className="label">Progreso</p>
      <h1>Tu progreso</h1>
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
                      {" "}<button className="btn ghost" style={{ minHeight: 36, padding: "0 10px" }} aria-label={`Borrar medida del ${fmtDay(h.takenOn)}`} onClick={() => del.mutate(h.id)}>Borrar</button></span>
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
      {offer.data?.eligible && <section className="card"><h3>El plan</h3><Link className="btn select" to="/plan">Conocer el plan</Link></section>}
      <ReportProblem />
      <p style={{ marginTop: 18 }}><button className="btn ghost" onClick={() => { tokenStore.clear(); qc.clear(); nav("/entrar"); }}>Salir</button></p>
    </main>
  );
}
