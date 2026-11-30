import { useHistory } from "../hooks";
import { ErrorBox, Loading } from "../ui";

const LABEL: Record<string, string> = {
  in_progress: "En curso", completed: "Completa", partial: "Parcial", not_done: "No realizada", external: "Hecha fuera de la app", unknown: "Sin dato",
};

export default function History() {
  const { data, isLoading, error, refetch } = useHistory();
  if (isLoading) return <main className="shell"><Loading /></main>;
  if (error) return <main className="shell"><ErrorBox error={error} onRetry={() => refetch()} /></main>;
  return (
    <main className="shell">
      <p className="label">Historial</p>
      <h1>Lo que has hecho.</h1>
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
