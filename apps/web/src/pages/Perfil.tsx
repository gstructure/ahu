import { Link } from "react-router-dom";
import { useBase, useOffer, usePlan, useProtection, useWeekly } from "../hooks";
import { TuBase, type StoneAction } from "../base-ui";
import { OfferCard } from "../weekly-ui";
import { DEFAULT_DAYS, weekdayIndex } from "../training/days";
import { useAssessment } from "../hooks";

const ic = { fill: "none", strokeWidth: 2, strokeLinecap: "round", "aria-hidden": true } as const;

/** «Yo»: tu moai con sus ocho piedras y tres entradas. Lo demás vive un paso más adentro. */
export default function Perfil() {
  const weekly = useWeekly(); const offer = useOffer(); const plan = usePlan(); const assess = useAssessment(); const prot = useProtection(); useBase();
  const reviewOpen = weekly.data?.window.state === "open" || weekly.data?.window.state === "pending_overdue";
  const protectedMode = !!prot.data && prot.data.mode !== "standard";
  const p = plan.data?.status === "accepted" ? plan.data : null;
  const need = (p?.selection as { calendarPattern?: unknown[] } | undefined)?.calendarPattern?.length ?? assess.data?.data.daysPerWeek ?? 2;
  const days = p?.trainingDays?.length ? p.trainingDays : (DEFAULT_DAYS[need] ?? DEFAULT_DAYS[2]!);
  const trainToday = days.includes(weekdayIndex(new Date()));
  const train: StoneAction = trainToday ? { label: "Ir a mi entreno de hoy", to: "/" } : { label: "Ver mi semana", to: "/yo/semana" };
  // Cada piedra pendiente lleva a la acción que la gana; las que llegan solas (regreso, día difícil) no llevan botón.
  const actions: Partial<Record<string, StoneAction>> = {
    semana: { label: "Elegir mis días", to: "/propuesta" },
    entreno: train, tres: train,
    ...(protectedMode ? {} : { decision: { label: "Ir a Aprender", to: "/coach" }, mito: { label: "Ir a Aprender", to: "/coach" } }),
    ...(reviewOpen ? { revision: { label: "Revisar mi semana", to: "/revision" } } : {}),
  };
  return (
    <main className="shell yo">
      <TuBase actions={actions} />
      {reviewOpen && (
        <section className="card main-card" aria-label="Tu revisión" data-testid="review-card">
          <p className="label">Tu semana</p><h2>Tu semana está lista para revisar</h2>
          <Link className="btn primary" to="/revision">Revisar mi semana</Link>
        </section>
      )}
      <nav className="yo-accesos" aria-label="Más de ti" style={protectedMode ? { gridTemplateColumns: "repeat(2, minmax(0, 1fr))" } : undefined}>
        {!protectedMode && <Link className="acceso" to="/yo/medidas"><svg width="26" height="26" viewBox="0 0 24 24" stroke="#FFB547" {...ic}><path d="M3 17l6-6 4 4 8-8M15 7h6v6" /></svg><span>Medidas y meta</span></Link>}
        <Link className="acceso" to="/yo/semana"><svg width="26" height="26" viewBox="0 0 24 24" stroke="#7CC6A0" {...ic}><rect x="3" y="5" width="18" height="16" rx="3" /><path d="M3 10h18M8 3v4M16 3v4" /></svg><span>Mi semana</span></Link>
        <Link className="acceso" to="/yo/ajustes"><svg width="26" height="26" viewBox="0 0 24 24" stroke="#8FA7FF" {...ic}><circle cx="12" cy="12" r="3" /><path d="M12 2v3M12 19v3M2 12h3M19 12h3M5 5l2 2M17 17l2 2M5 19l2-2M17 7l2-2" /></svg><span>Ajustes y datos</span></Link>
      </nav>
      <OfferCard />
      {offer.data?.eligible && !offer.data.auto && <section className="card"><h3>El plan</h3><Link className="btn select" to="/plan">Conocer el plan</Link></section>}
    </main>
  );
}
