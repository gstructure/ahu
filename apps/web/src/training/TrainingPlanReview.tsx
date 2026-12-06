import { useEffect, useMemo, useRef, useState } from "react";
import { Link, Navigate, useNavigate } from "react-router-dom";
import { ApiError, type Plan } from "../api";
import { MISSING_LABELS, doseText, heldNotice } from "../copy";
import { useAcceptTrainingPlan, useAssessment, usePlan } from "../hooks";
import { HelpResources } from "../components";
import { Loader } from "../loader";
import { ErrorBox } from "../ui";
import { ParticipationConsent } from "../privacy/ParticipationConsent";
import { DEFAULT_DAYS, WEEK_FULL, WEEK_SHORT, dayName, letterFor } from "./days";
import { DISCLAIMER, resourcesFor } from "@ahu/content";
import { trackEvent } from "../api";

/**
 * La única revisión del plan (`/propuesta`, también al final del onboarding): paso 1 «Tu primera semana» (la persona toca sus días; el motor reparte A y B)
 * y paso 2 «Antes de empezar» (un solo consentimiento). Aceptar escribe el plan aceptado en la caché antes de navegar.
 */
export default function TrainingPlanReview({ onRedo }: { onRedo?: () => void } = {}) {
  const planQ = usePlan(); const assessment = useAssessment(); const nav = useNavigate();
  const accept = useAcceptTrainingPlan();
  const [step, setStep] = useState<"dias" | "acuerdo">("dias");
  const [days, setDays] = useState<number[] | null>(null);
  const [list, setList] = useState(false);
  const [version, setVersion] = useState("");
  const [leaving, setLeaving] = useState(false); // desde el toque de aceptar: nunca redirigir a Hoy antes de ir al puente
  const title = useRef<HTMLHeadingElement>(null);
  const plan: Plan | null | undefined = planQ.data;
  const sel = plan?.selection;
  const need = sel?.calendarPattern?.length ?? assessment.data?.data.daysPerWeek ?? 2;
  const chosen = days ?? DEFAULT_DAYS[need] ?? DEFAULT_DAYS[2]!;
  const pattern = sel?.calendarPattern ?? [];
  const letters = useMemo(() => letterFor(chosen, pattern), [chosen, pattern]);
  useEffect(() => { if (plan?.status === "proposed") trackEvent({ name: "plan_viewed" }); }, [plan?.status]);
  useEffect(() => { title.current?.focus(); }, [step]);

  if (planQ.isLoading || assessment.isLoading) return <Loader size="screen" label="Revisando tus respuestas" />;
  if (planQ.error) return <main className="shell"><ErrorBox error={planQ.error} onRetry={() => planQ.refetch()} /></main>;
  if (!plan) return <main className="shell"><p>Tu propuesta aparecerá cuando termines tus respuestas.</p><Link className="btn primary" to="/onboarding">Terminar de armar mi plan</Link></main>;
  if (plan.status === "accepted" && !leaving) return <Navigate to="/" replace />;

  if (plan.status !== "proposed" && plan.status !== "accepted") {
    const n = heldNotice(plan.selection);
    return (
      <main className="shell" aria-labelledby="t-held">
        <h1 id="t-held" ref={title} tabIndex={-1}>{n.title}</h1><p>{n.body}</p>
        {plan.selection.screening.missing.length > 0 && <div className="card clay"><p className="label">Pendiente</p><ul>{plan.selection.screening.missing.map((m) => <li key={m}>{MISSING_LABELS[m] ?? m}</li>)}</ul></div>}
        {n.urgent && <HelpResources resources={resourcesFor("urgent")} disclaimer={DISCLAIMER} />}
        <div className="row"><Link className="btn primary" to="/">Ir a Hoy</Link><Link className="btn ghost" to="/onboarding">Revisar mis respuestas</Link></div>
      </main>
    );
  }

  const toggle = (d: number) => setDays((cur) => {
    const base = cur ?? chosen;
    if (base.includes(d)) return base.filter((x) => x !== d);
    return base.length >= need ? [...base.slice(1), d] : [...base, d]; // al pasarse, sale el primero elegido: siempre hay una selección válida de tocar
  });
  const left = need - chosen.length;
  const countText = left === 0 ? `${need} días elegidos` : left > 0 ? `Elige ${left} día${left === 1 ? "" : "s"} más` : "";
  const A = sel?.sessions?.A ?? []; const B = sel?.sessions?.B ?? [];
  // Sin «A/B» a la vista: cada día lleva la inicial de su foco (T, P, C); si los dos son iguales, se numeran (C1, C2).
  const ini = (items: typeof A) => dayName(items).focus.charAt(0).toUpperCase();
  const mark: Record<"A" | "B", string> = ini(A) === ini(B) ? { A: `${ini(A)}1`, B: `${ini(B)}2` } : { A: ini(A), B: ini(B) };
  // Si el plan dura menos de lo que la persona dijo que tenía y vuelve tras una pausa, se explica en vez de prometer «hasta N minutos».
  const shortBase = assessment.data?.data.experienceLevel === "returning" && Math.max(dayName(A).minutes, dayName(B).minutes) < (assessment.data?.data.minutes ?? 0);
  const stale = accept.error instanceof ApiError && (accept.error.code === "STALE_PROPOSAL" || accept.error.code === "CONSENT_VERSION_MISMATCH");

  if (step === "acuerdo") {
    return (
      <ParticipationConsent
        pending={accept.isPending}
        onBack={() => setStep("dias")}
        error={stale
          ? <div className="status" role="alert"><p>{accept.error instanceof ApiError && accept.error.code === "STALE_PROPOSAL" ? "Cambiaste tus respuestas después de armar este plan. Lo actualizamos para que lo veas de nuevo." : "El aviso cambió mientras lo leías. Vuelve a leerlo y acepta de nuevo."}</p>
              <button className="btn select" onClick={() => { accept.reset(); accept.renewKey(); void planQ.refetch(); setStep("dias"); }}>Ver el plan actualizado</button></div>
          : accept.isError ? <ErrorBox error={accept.error} onRetry={() => { setLeaving(true); accept.mutate({ plan, trainingDays: chosen, consentTextVersion: version }, { onSuccess: () => nav("/primera-semana", { replace: true }), onError: () => setLeaving(false) }); }} /> : null}
        onAccept={(version) => {
          setLeaving(true); setVersion(version);
          accept.mutate({ plan, trainingDays: chosen, consentTextVersion: version }, { onSuccess: () => nav("/primera-semana", { replace: true }), onError: () => setLeaving(false) });
        }}
      />
    );
  }

  return (
    <main className="shell" aria-labelledby="t-semana">
      <div className="step-top"><span className="logo" style={{ fontSize: "1.375rem" }}>ahú</span><span className="label">Paso 1 de 2</span></div>
      <h1 id="t-semana" ref={title} tabIndex={-1} style={{ marginBottom: 6 }}>Tu primera semana</h1>
      <p style={{ color: "var(--tinta-2)" }}>Toca los días en que vas a entrenar.</p>
      <div className="week-pick" role="group" aria-label="Días de entrenamiento">
        {WEEK_SHORT.map((s, d) => {
          const on = chosen.includes(d);
          return (
            <button type="button" key={s} className="day-btn" aria-pressed={on} aria-label={`${WEEK_FULL[d]}, ${on ? "entrenas" : "libre"}`} onClick={() => toggle(d)}>
              <span>{s}</span><span className="tag" aria-hidden="true">{on ? mark[letters[d]!] : "·"}</span>
            </button>
          );
        })}
      </div>
      <p className="count-text" role="status">{countText}</p>
      {[["A", A], ["B", B]].map(([l, items]) => {
        const n = dayName(items as typeof A);
        return (
          <div className="day-card" key={l as string}>
            <div className={`letter ${l === "B" ? "b" : ""}`} aria-hidden="true">{mark[l as "A" | "B"]}</div>
            <div><p className="name">{n.title} · unos {n.minutes} min</p><p className="sub">{n.sub}</p></div>
          </div>
        );
      })}
      <button type="button" className="link-btn" aria-expanded={list} onClick={() => setList((x) => !x)}>{list ? "Ocultar los ejercicios" : "Ver ejercicios"}</button>
      {list && (
        <div className="full-notice" style={{ color: "var(--tinta)", fontSize: "0.875rem", lineHeight: 1.6 }}>
          {[["A", A], ["B", B]].map(([l, items]) => (
            <p key={l as string} style={{ margin: "0 0 6px" }}><b>{dayName(items as typeof A).title.replace(/^D/, "d")}</b> · {(items as typeof A).map((e) => `${e.name} (${doseText(e.dose)})`).join(" · ")}</p>
          ))}
        </div>
      )}
      <div className="cta-col">
        <button type="button" className="btn primary big" disabled={left !== 0} onClick={() => setStep("acuerdo")}>Me queda bien</button>
        <p className="hint" style={{ textAlign: "center", margin: 0 }}>{shortBase ? "Vuelves con base corta: dos semanas y sube solo." : `Unos ${Math.max(dayName(A).minutes, dayName(B).minutes)} min por sesión.`} Lo puedes cambiar luego.</p>
        {onRedo
          ? <button type="button" className="link-btn" style={{ alignSelf: "center", textDecoration: "none" }} onClick={onRedo}>Corregir mis respuestas</button>
          : <Link className="link-btn" style={{ alignSelf: "center", textDecoration: "none", display: "inline-flex", alignItems: "center" }} to="/onboarding">Corregir mis respuestas</Link>}
      </div>
    </main>
  );
}
