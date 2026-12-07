import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { PLAN_BREAKS, PLAN_BREAKS_LABEL, type PlanBreaks } from "@ahu/shared";
import { api } from "../api";
import { ErrorBox, Loading } from "../ui";

interface WhyBlock { id: "entreno" | "comida" | "ritmo" | "dificil"; tag: string; title: string; why: string; to: string; note?: string }
const COLOR: Record<WhyBlock["id"], string> = { entreno: "#7CC6A0", comida: "#FFB547", ritmo: "#FF8FAE", dificil: "#8FA7FF" };

/** «Yo › Tu plan»: cómo se usaron las respuestas del onboarding. Las frases y cifras vienen del motor (GET /plan/why). */
export default function TuPlan() {
  const nav = useNavigate(); const qc = useQueryClient();
  const q = useQuery({ queryKey: ["plan-why"], queryFn: () => api<{ blocks: WhyBlock[] }>("/plan/why") });
  const [ask, setAsk] = useState(false);
  const save = useMutation({
    mutationFn: (k: PlanBreaks) => api("/assessment", { method: "PUT", body: { planBreaksWhen: k } }),
    onSuccess: () => { setAsk(false); for (const k of ["plan-why", "assessment"]) qc.invalidateQueries({ queryKey: [k] }); },
  });
  return (
    <main className="shell tuplan" data-testid="tu-plan">
      <div className="armar-head">
        <button type="button" className="armar-back" aria-label="Volver" onClick={() => nav("/yo")}><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" aria-hidden="true"><path d="M15 5l-7 7 7 7" /></svg></button>
        <h1>Tu plan</h1>
      </div>
      <p className="tuplan-intro">Así usamos lo que nos contaste. Toca cualquier parte para cambiarla.</p>
      {q.isLoading && <Loading />}
      {q.isError && <ErrorBox error={q.error} onRetry={() => q.refetch()} />}
      {(q.data?.blocks ?? []).map((b) => (
        <section key={b.id} className="tuplan-card" data-testid={`tuplan-${b.id}`}>
          <button type="button" className="tuplan-btn" aria-expanded={b.id === "dificil" ? ask : undefined} onClick={() => (b.id === "dificil" ? setAsk((o) => !o) : nav(b.to))}>
            <span className="tuplan-ico" style={{ background: COLOR[b.id] }} aria-hidden="true" />
            <span className="tuplan-txt"><small style={{ color: COLOR[b.id] }}>{b.tag}</small><b>{b.title}</b></span>
            <svg className="tuplan-chev" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" aria-hidden="true"><path d="M9 5l7 7-7 7" /></svg>
          </button>
          <p>{b.why}</p>
          {b.note && <p className="care-line" data-testid="care-line">{b.note}</p>}
          {b.id === "dificil" && ask && (
            <div className="tuplan-opts" role="group" aria-label="¿Cuándo se te suele caer el plan?" data-testid="tuplan-opciones">
              {PLAN_BREAKS.map((k) => <button key={k} type="button" disabled={save.isPending} onClick={() => save.mutate(k)}>{PLAN_BREAKS_LABEL[k]}</button>)}
              {save.isError && <ErrorBox error={save.error} />}
            </div>
          )}
        </section>
      ))}
    </main>
  );
}
