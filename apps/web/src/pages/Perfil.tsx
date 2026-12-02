import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { MEASURES_COPY } from "@ahu/content";
import { PREVIEW, resetPreview } from "@ahu-preview";
import { api, tokenStore } from "../api";
import { useGoal, useKnowledge, useOffer, useProgress, useRefreshWeekly, useReturns } from "../hooks";
import { TuBase } from "../base-ui";
import { GoalCard, GoalSetup, RetireGoal } from "../goal-ui";
import { ErrorBox, Loading } from "../ui";
import { HistoryList } from "./History";
import { ReportProblem } from "../support-ui";
import { MeasureForm, ProgressCard, fmtCm, fmtDay, fmtKg, parseNum } from "../weekly-ui";

export default function Perfil() {
  const nav = useNavigate(); const qc = useQueryClient(); const refresh = useRefreshWeekly();
  const progress = useProgress(); const offer = useOffer(); const goal = useGoal(); const know = useKnowledge(); const ret = useReturns();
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
      {know.data && <TuBase cards={know.data.cards} />}
      {(ret.data?.returns ?? 0) > 0 && <section className="card" aria-label="Tus regresos" data-testid="regresos"><p className="label">Tus regresos</p><p style={{ margin: 0 }}>Has vuelto {ret.data!.returns} {ret.data!.returns === 1 ? "vez" : "veces"}. Lo que importa es volver.</p></section>}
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
      {offer.data?.eligible && <section className="card"><h3>El plan</h3><Link className="btn select" to="/plan">Conocer el plan</Link></section>}
      <PrivacyBlock />
      <ReportProblem />
      <p style={{ marginTop: 18 }}><button className="btn ghost" onClick={() => { tokenStore.clear(); qc.clear(); nav("/entrar"); }}>Salir</button></p>
    </main>
  );
}

/** Privacidad (LOPDP): descargar todo lo propio y borrar la cuenta (de verdad, con confirmación). */
function PrivacyBlock() {
  const nav = useNavigate(); const qc = useQueryClient();
  const [open, setOpen] = useState(false); const [word, setWord] = useState("");
  const download = useMutation({
    mutationFn: async () => {
      const data = await api<unknown>("/me/export");
      const url = URL.createObjectURL(new Blob([JSON.stringify(data, null, 2)], { type: "application/json" }));
      const a = document.createElement("a"); a.href = url; a.download = "mis-datos-ahu.json"; document.body.appendChild(a); a.click(); a.remove(); URL.revokeObjectURL(url);
    },
  });
  const del = useMutation({
    mutationFn: () => api("/me", { method: "DELETE", body: { confirm: "BORRAR" } }),
    onSuccess: () => { tokenStore.clear(); qc.clear(); if (PREVIEW) { void resetPreview?.().then(() => location.assign(location.pathname)); } else nav("/entrar"); },
  });
  return (
    <section className="card" aria-label="Tus datos" data-testid="privacidad">
      <h3>Tus datos</h3>
      <p className="hint">Puedes llevarte todo lo que Ahú guarda de ti, o borrar tu cuenta cuando quieras.</p>
      <div className="row"><button className="btn select" disabled={download.isPending} onClick={() => download.mutate()}>Descargar mis datos</button>
        <button className="btn ghost" onClick={() => setOpen((o) => !o)} aria-expanded={open}>Borrar mi cuenta</button></div>
      {download.isError && <ErrorBox error={download.error} onRetry={() => download.mutate()} />}
      {open && (
        <div className="card soft" role="group" aria-label="Confirmar el borrado">
          <p>Se borran tu plan, tus sesiones, tus platos, tus conversaciones y tus medidas. No se puede deshacer.</p>
          <div className="field"><label htmlFor="del-word">Escribe BORRAR para confirmar</label><input id="del-word" value={word} onChange={(e) => setWord(e.target.value)} autoComplete="off" /></div>
          <button className="btn ghost" disabled={word !== "BORRAR" || del.isPending} onClick={() => del.mutate()}>Borrar para siempre</button>
          {del.isError && <ErrorBox error={del.error} onRetry={() => del.mutate()} />}
        </div>
      )}
    </section>
  );
}
