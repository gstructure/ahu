import { WEEK_FULL } from "../training/days";

/** hecho · hoy · se pasó sin hacer · próximo entreno · descanso. La forma y la marca, no solo el color, dicen el estado. */
export type StoneState = "done" | "today" | "todayFree" | "missed" | "pending" | "free";
const LABEL: Record<StoneState, string> = { done: "hecho", today: "toca hoy", todayFree: "hoy, día libre", missed: "no se hizo", pending: "por hacer", free: "descanso" };
const LETTERS = ["L", "M", "M", "J", "V", "S", "D"] as const;

/** «Tu semana»: siete cuadros de 40 px con la letra del día debajo, y a la derecha «2 de 3 hechos». */
export function WeekRow({ days, done, total, note }: { days: readonly StoneState[]; done: number; total: number; note?: string }) {
  return (
    <section className="hoy-semana" aria-label="Tu semana">
      <div className="hoy-semana-top">
        <p className="hoy-semana-t">Tu semana</p>
        <p className="hoy-semana-n" data-testid="semana-hechos">{note ?? `${done} de ${total} hechos`}</p>
      </div>
      <ol className="week-cells" data-testid="hoy-semana">
        {days.map((s, i) => (
          <li key={i} className={`wcell ${s}`} aria-label={`${WEEK_FULL[i]}: ${LABEL[s]}`}>
            <span className="wbox" aria-hidden="true">{s === "done" ? "✓" : s === "today" || s === "todayFree" ? "HOY" : s === "pending" ? "·" : ""}</span>
            <span className="wlet" aria-hidden="true">{LETTERS[i]}</span>
          </li>
        ))}
      </ol>
    </section>
  );
}
