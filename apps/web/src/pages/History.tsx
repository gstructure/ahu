import { Link } from "react-router-dom";
import { useHistory, useWeeklyHistory } from "../hooks";
import { ErrorBox, Loading } from "../ui";

const LABEL: Record<string, string> = {
  in_progress: "En curso", completed: "Completa", partial: "Parcial", not_done: "No realizada", external: "Hecha fuera de la app", unknown: "Sin dato",
};

export default function History() {
  const { data, isLoading, error, refetch } = useHistory();
  const reviews = useWeeklyHistory();
  if (isLoading) return <main className="shell"><Loading /></main>;
  if (error) return <main className="shell"><ErrorBox error={error} onRetry={() => refetch()} /></main>;
  return (
    <main className="shell">
      <p className="label">Historial</p>
      <h1>Lo que has hecho.</h1>
      {(reviews.data ?? []).length > 0 && (
        <section aria-label="Revisiones">
          <h2>Tus revisiones</h2>
          <ul style={{ listStyle: "none", padding: 0 }}>
            {(reviews.data ?? []).map((r) => (
              <li key={r.id} className="card">Semana del {new Date(`${r.periodStart}T12:00:00Z`).toLocaleDateString("es-EC", { day: "numeric", month: "long", timeZone: "UTC" })}{r.short ? " (periodo inicial)" : ""}
                <div className="hint">{r.summary.sessions.completed + r.summary.sessions.partial + r.summary.sessions.external} sesiones · {r.summary.plates.saved} platos guardados</div></li>
            ))}
          </ul>
          <p className="hint"><Link to="/revision">Abrir la revisión actual</Link></p>
          <h2>Tus sesiones</h2>
        </section>
      )}
      {(data ?? []).length === 0 && <p>Aún no hay sesiones. Cuando empieces, aparecerán aquí.</p>}
      <ul style={{ listStyle: "none", padding: 0 }}>
        {(data ?? []).map((s) => (
          <li key={s.id} className="card">
            <strong>{s.status === "external" ? "Actividad externa" : `Sesión ${s.letter}`}</strong> · {LABEL[s.status] ?? s.status}
            <div className="hint">{new Date(s.startedAt).toLocaleDateString("es-EC", { weekday: "long", day: "numeric", month: "long" })}
              {s.durationSeconds != null && ` · ${Math.round(s.durationSeconds / 60)} min`}</div>
          </li>
        ))}
      </ul>
    </main>
  );
}
