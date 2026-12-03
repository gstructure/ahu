import { Link, useNavigate } from "react-router-dom";
import { useQueryClient } from "@tanstack/react-query";
import { tokenStore } from "../api";
import { useHistory, useOffer, useReturns, useWeekly } from "../hooks";
import { TuBase } from "../base-ui";
import { ReportProblem } from "../support-ui";
import { OfferCard } from "../weekly-ui";
import { localDay } from "../voice";
import { InstallEntry } from "../pwa/InstallUI";

/** Lunes de la semana en hora de Guayaquil (para contar los entrenos de «esta semana»). */
const mondayOf = (d: Date) => { const day = localDay(d); const dow = (new Date(`${day}T12:00:00Z`).getUTCDay() + 6) % 7; return localDay(new Date(new Date(`${day}T12:00:00Z`).getTime() - dow * 86_400_000)); };

/** «Yo»: tu base, dos datos y tres entradas. Lo demás vive un paso más adentro. */
export default function Perfil() {
  const nav = useNavigate(); const qc = useQueryClient();
  const hist = useHistory(); const ret = useReturns(); const weekly = useWeekly(); const offer = useOffer();
  const monday = mondayOf(new Date());
  const week = (hist.data ?? []).filter((s) => ["completed", "partial", "external"].includes(s.status) && localDay(new Date(s.startedAt)) >= monday).length;
  const reviewOpen = weekly.data?.window.state === "open" || weekly.data?.window.state === "pending_overdue";
  return (
    <main className="shell">
      <p className="label">Yo</p>
      <h1>Yo</h1>
      <TuBase />
      <section className="card" aria-label="Dos datos" data-testid="dos-datos">
        <div className="stat"><span>Entrenos esta semana</span><strong data-testid="dato-entrenos">{week}</strong></div>
        <div className="stat"><span>Regresos</span><strong data-testid="dato-regresos">{ret.data?.returns ?? 0}</strong></div>
        <p className="hint" style={{ margin: "6px 0 0" }}>Lo que importa es volver.</p>
      </section>
      {reviewOpen && (
        <section className="card main-card" aria-label="Tu revisión" data-testid="review-card">
          <p className="label">Tu semana</p><h2>Tu semana está lista para revisar</h2>
          <Link className="btn primary" to="/revision">Revisar mi semana</Link>
        </section>
      )}
      <ul className="dish-list" aria-label="Más de ti" style={{ listStyle: "none", padding: 0 }}>
        <li><Link className="btn ghost dish-btn" to="/yo/semana"><span><strong>Mi semana y medidas</strong></span></Link></li>
        <li><Link className="btn ghost dish-btn" to="/yo/platos"><span><strong>Mis platos guardados</strong></span></Link></li>
        <li><Link className="btn ghost dish-btn" to="/yo/privacidad"><span><strong>Privacidad y datos</strong></span></Link></li>
        <li><InstallEntry /></li>
      </ul>
      <OfferCard />
      {offer.data?.eligible && !offer.data.auto && <section className="card"><h3>El plan</h3><Link className="btn select" to="/plan">Conocer el plan</Link></section>}
      <ReportProblem />
      <p style={{ marginTop: 18 }}><button className="btn ghost" onClick={() => { tokenStore.clear(); qc.clear(); nav("/entrar"); }}>Salir</button></p>
    </main>
  );
}
