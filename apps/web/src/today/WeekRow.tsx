import { WEEK_FULL, WEEK_SHORT } from "../training/days";

export type StoneState = "done" | "today" | "pending" | "free";
const LABEL: Record<StoneState, string> = { done: "hecho", today: "hoy", pending: "pendiente", free: "libre" };

/** Siete piedras: la forma (no solo el color) dice el estado. Hecho = círculo con marca · hoy = círculo con anillo · pendiente = rombo · libre = punto. */
export function WeekRow({ days }: { days: readonly StoneState[] }) {
  return (
    <ol className="week-row" aria-label="Tu semana" data-testid="hoy-semana">
      {days.map((s, i) => (
        <li key={i} className={`stone ${s}`} aria-label={`${WEEK_FULL[i]}: ${LABEL[s]}`}>
          <svg width="28" height="28" viewBox="0 0 28 28" aria-hidden="true" focusable="false">
            {s === "done" && <><circle cx="14" cy="14" r="12" fill="currentColor" /><path d="M8.5 14.5l3.8 3.8 7.2-7.6" fill="none" stroke="var(--papel)" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" /></>}
            {s === "today" && <><circle cx="14" cy="14" r="11" fill="none" stroke="currentColor" strokeWidth="3" /><circle cx="14" cy="14" r="4" fill="currentColor" /></>}
            {s === "pending" && <path d="M14 3l11 11-11 11L3 14z" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinejoin="round" />}
            {s === "free" && <circle cx="14" cy="14" r="3" fill="currentColor" />}
          </svg>
          <span aria-hidden="true">{WEEK_SHORT[i]}</span>
        </li>
      ))}
    </ol>
  );
}
