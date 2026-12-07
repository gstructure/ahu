import { useEffect, useMemo, useRef } from "react";
import { Link, Navigate, useNavigate } from "react-router-dom";
import { useQueryClient } from "@tanstack/react-query";
import { api } from "../api";
import { useAssessment, useFirstWeek, usePlan, useStartSession } from "../hooks";
import { Loader } from "../loader";
import { DEFAULT_DAYS, dayName, firstTrainingDay, letterFor } from "../training/days";

/** «Tu semana está lista.»: el puente entre aceptar el plan y la primera guía de comida. Se muestra una sola vez por persona. */
export default function FirstWeek() {
  const plan = usePlan(); const seen = useFirstWeek(); const a = useAssessment(); const nav = useNavigate(); const qc = useQueryClient(); const start = useStartSession();
  const title = useRef<HTMLHeadingElement>(null);
  const p = plan.data;
  const sel = p?.selection;
  const days = p?.trainingDays ?? DEFAULT_DAYS[sel?.calendarPattern?.length ?? a.data?.data.daysPerWeek ?? 2] ?? [0, 3];
  const first = useMemo(() => firstTrainingDay(new Date(), days), [days]);
  const letter = first ? letterFor(days, sel?.calendarPattern ?? [])[first.day] : undefined;
  const type = letter && sel?.sessions ? (() => { const d = dayName(sel.sessions[letter]); return `${d.title.replace("Día de ", "día de ")}, unos ${d.minutes} min`; })() : null;
  // Se marca como visto al llegar: recargar o volver no repite el puente.
  const marked = useRef(false);
  useEffect(() => {
    if (!seen.data || seen.data.seen || marked.current || p?.status !== "accepted") return;
    marked.current = true;
    void api("/first-week/seen", { method: "POST" }).then(() => qc.setQueryData(["first-week"], { seen: true })).catch(() => { marked.current = false; });
  }, [seen.data, p?.status, qc]);
  useEffect(() => { title.current?.focus(); }, [p?.status]);
  const alreadySeen = useRef<boolean | null>(null);
  if (seen.data && alreadySeen.current === null) alreadySeen.current = seen.data.seen; // lo que había al llegar, no lo que marcamos nosotros

  if (plan.isLoading || seen.isLoading) return <Loader size="screen" label="Un momento" />;
  if (p?.status !== "accepted" || alreadySeen.current === true) return <Navigate to="/" replace />;
  return (
    <div className="ready">
      <span className="logo" style={{ color: "#fff", fontSize: "1.375rem" }}>ahú</span>
      <div className="hero">
        <svg width="200" height="150" viewBox="0 0 200 150" aria-hidden="true">
          <rect x="20" y="118" width="160" height="22" rx="6" fill="#0F2A22" /><rect x="34" y="96" width="40" height="22" rx="6" fill="#F3E6DA" />
          {[[80, 96], [126, 96], [57, 74], [103, 74]].map(([x, y]) => <rect key={`${x}-${y}`} x={x} y={y} width="40" height="22" rx="6" fill="#DCE8E0" opacity="0.35" />)}
          <path d="M86 60V30a14 14 0 0 1 28 0v30z" fill="#DCE8E0" opacity="0.2" />
        </svg>
        <h1 id="t-listo" ref={title} tabIndex={-1}>Tu semana está lista.</h1>
        <p>Pusiste la primera piedra.{first ? <> Tu primer entreno es <b>{first.label}</b>{type ? <>: {type}</> : null}.</> : null}</p>
      </div>
      {first?.label === "hoy" ? (
        <div className="sheet">
          <p>Hoy es tu primer día de entreno. Empieza ahora y la guía de comida te espera el primer día libre.</p>
          <button type="button" className="btn primary big" data-testid="primer-entreno" disabled={start.isPending} onClick={() => start.mutate({}, { onSuccess: () => nav("/sesion", { replace: true }) })}>Empezar mi primer entreno</button>
          <Link className="link-btn" data-testid="ver-tu-plan" style={{ alignSelf: "center", textDecoration: "underline", display: "inline-flex", alignItems: "center" }} to="/yo/plan">Ver cómo armamos tu plan</Link>
          <Link className="link-btn" style={{ alignSelf: "center", textDecoration: "none", display: "inline-flex", alignItems: "center" }} to="/" replace>Mejor después, ir a Hoy</Link>
        </div>
      ) : (
      <div className="sheet">
        <div className="row-ico">
          <div className="coin" aria-hidden="true"><svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><circle cx="12" cy="12" r="9" /><circle cx="12" cy="12" r="5" /></svg></div>
          <p>Ahora veamos un almuerzo que <b>sí comes</b>. Son 3 toques.</p>
        </div>
        <button type="button" className="btn primary big" onClick={() => nav("/comer", { replace: true })}>Ver mi comida</button>
        <Link className="link-btn" data-testid="ver-tu-plan" style={{ alignSelf: "center", textDecoration: "underline", display: "inline-flex", alignItems: "center" }} to="/yo/plan">Ver cómo armamos tu plan</Link>
        <Link className="link-btn" style={{ alignSelf: "center", textDecoration: "none", display: "inline-flex", alignItems: "center" }} to="/" replace>Mejor después, ir a Hoy</Link>
      </div>
      )}
    </div>
  );
}
