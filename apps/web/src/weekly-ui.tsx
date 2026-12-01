import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { useMutation } from "@tanstack/react-query";
import { MEASURES_COPY, OFFER } from "@ahu/content";
import { api } from "./api";
import type { BodyDelta, BodyMeasure, ProgressRes, WeekSummary } from "./api";
import { useOffer, useProgress, useRefreshWeekly } from "./hooks";
import { ErrorBox } from "./ui";

/** Acepta «92,8» o «92.8»; vacío o ilegible = no informado (nunca 0). */
export function parseNum(s: string): number | undefined {
  const t = s.trim().replace(",", "."); if (!t) return undefined;
  const n = Number(t); return Number.isFinite(n) ? n : undefined;
}
const dec = (n: number) => String(Math.abs(n)).replace(".", ",");
export const fmtKg = (n: number) => `${dec(n)} kg`;
export const fmtCm = (n: number) => `${dec(n)} cm`;
/** Delta con signo, sin color ni flechas: es un hecho, no un veredicto. */
export const fmtDeltaKg = (n: number) => `${n < 0 ? "-" : n > 0 ? "+" : ""}${dec(n)} kg`;
export const fmtDeltaCm = (n: number) => `${n < 0 ? "-" : n > 0 ? "+" : ""}${dec(n)} cm`;
export const fmtDay = (d: string) => new Date(`${d}T12:00:00Z`).toLocaleDateString("es-EC", { day: "numeric", month: "short", timeZone: "UTC" });
export const WEEKDAY = ["lun", "mar", "mié", "jue", "vie", "sáb", "dom"];

/** Formulario de medidas: línea base («punto de partida neutro») o check-in. Todo opcional salvo peso o cintura. */
export function MeasureForm({ kind, extra = false, onDone, label }: { kind: "baseline" | "checkin"; extra?: boolean; onDone?: () => void; label: string }) {
  const [w, setW] = useState(""); const [c, setC] = useState(""); const [n, setN] = useState(""); const [h, setH] = useState("");
  const refresh = useRefreshWeekly();
  const save = useMutation({
    mutationFn: () => {
      const body = { weightKg: parseNum(w), waistCm: parseNum(c), ...(extra ? { neckCm: parseNum(n), hipCm: parseNum(h) } : {}) };
      return api(kind === "baseline" ? "/body/baseline" : "/body/checkin", { method: kind === "baseline" ? "PUT" : "POST", body: Object.fromEntries(Object.entries(body).filter(([, v]) => v !== undefined)) });
    },
    onSuccess: () => { refresh(); setW(""); setC(""); setN(""); setH(""); onDone?.(); },
  });
  const empty = parseNum(w) === undefined && parseNum(c) === undefined;
  return (
    <form onSubmit={(e) => { e.preventDefault(); save.mutate(); }} aria-label={label}>
      <div className="grid2">
        <div className="field"><label htmlFor={`${kind}-w`}>Peso (kg)</label><input id={`${kind}-w`} inputMode="decimal" value={w} onChange={(e) => setW(e.target.value)} autoComplete="off" /></div>
        <div className="field"><label htmlFor={`${kind}-c`}>Cintura (cm, opcional)</label><input id={`${kind}-c`} inputMode="decimal" value={c} onChange={(e) => setC(e.target.value)} autoComplete="off" /></div>
      </div>
      {extra && (
        <div className="grid2">
          <div className="field"><label htmlFor={`${kind}-n`}>Cuello (cm, opcional)</label><input id={`${kind}-n`} inputMode="decimal" value={n} onChange={(e) => setN(e.target.value)} autoComplete="off" /></div>
          <div className="field"><label htmlFor={`${kind}-h`}>Cadera (cm, mujeres)</label><input id={`${kind}-h`} inputMode="decimal" value={h} onChange={(e) => setH(e.target.value)} autoComplete="off" /></div>
        </div>
      )}
      <button type="submit" className="btn select" disabled={empty || save.isPending}>{label}</button>
      {save.isError && <ErrorBox error={save.error} />}
    </form>
  );
}

function hasValues(m: BodyMeasure | null): m is BodyMeasure { return !!m && (m.weightKg !== null || m.waistCm !== null); }

/** «Desde tu inicio»: compacta, sin rojo ni flechas. Bajo D10 o sin permiso no se muestra nada. */
export function ProgressCard({ progress, compact = true }: { progress: ProgressRes | undefined; compact?: boolean }) {
  if (!progress || !progress.available) return null;
  if (!progress.hasBaseline) {
    return (
      <section className="card soft" aria-label="Tu punto de partida">
        <h3>{MEASURES_COPY.baselineTitle}</h3>
        <p>{MEASURES_COPY.baselineBody}</p>
        <MeasureForm kind="baseline" label="Guardar mi punto de partida" />
      </section>
    );
  }
  if (!progress.numbersVisible) {
    return <section className="card soft" aria-label="Desde tu inicio"><h3>{MEASURES_COPY.sinceStart}</h3><p>{MEASURES_COPY.hidden}</p></section>;
  }
  const { baseline, latest, sinceStart } = progress;
  return (
    <section className="card soft" aria-label="Desde tu inicio" data-testid="progress-card">
      <h3>{MEASURES_COPY.sinceStart}</h3>
      {hasValues(baseline) && baseline.weightKg !== null && (
        <p>
          Inicio: {fmtKg(baseline.weightKg)}
          {latest?.weightKg != null && sinceStart?.weightKg != null ? <> → Hoy: {fmtKg(latest.weightKg)} ({fmtDeltaKg(sinceStart.weightKg)})</> : <> · aún sin check-in</>}
        </p>
      )}
      {baseline?.waistCm != null && latest?.waistCm != null && sinceStart?.waistCm != null && <p>Cintura: {fmtDeltaCm(sinceStart.waistCm)} desde tu inicio.</p>}
      {progress.weekNumber !== null && <p className="hint">Semana {progress.weekNumber} desde tu punto de partida.</p>}
      {!compact && progress.feedback && <p>{progress.feedback}</p>}
      {compact && <p className="hint"><Link to="/revision">Ver mi revisión</Link></p>}
    </section>
  );
}

/** Oferta ilustrativa: una sola exposición automática; no usa el color de acción principal. */
export function OfferCard() {
  const offer = useOffer(); const viewed = useRef(false);
  const auto = offer.data?.eligible === true && offer.data.auto;
  useEffect(() => { if (auto && !viewed.current) { viewed.current = true; api("/offer/viewed", { method: "POST" }).catch(() => undefined); } }, [auto]);
  if (!auto) return null;
  return (
    <section className="card clay" aria-label="Plan" data-testid="offer-card">
      <p>{OFFER.card}</p>
      <Link className="btn select" to="/plan">{OFFER.cta}</Link>
    </section>
  );
}

const SESSION_NOTES: Record<WeekSummary["sessions"]["plannedNote"], string> = {
  full_week: "", short_period: "En un periodo corto no contamos sesiones previstas.", plan_changed: "Cambiaste el plan durante la semana; no contamos un número de previstas.", no_plan: "",
};
export function SummaryBlock({ s }: { s: WeekSummary }) {
  const x = s.sessions;
  return (
    <>
      <div className="days" role="list" aria-label="Días de la semana">
        {s.days.map((d) => (
          <div key={d.day} role="listitem" className={`day ${d.sessions > 0 || d.plateRecorded ? "known" : ""}`}>
            <b>{WEEKDAY[d.weekday]}</b>
            {d.sessions > 0 || d.plateRecorded ? <span>{d.sessions > 0 ? "● " : ""}{d.plateRecorded ? "◐" : ""}</span> : <span className="hint">—</span>}
          </div>
        ))}
      </div>
      <p className="hint">● sesión · ◐ plato guardado · — sin dato. Un día sin dato no es un día «malo».</p>
      <div>
        {x.planned !== null && <div className="stat"><span>Sesiones previstas</span><span>{x.planned}</span></div>}
        <div className="stat"><span>Completas</span><span>{x.completed}</span></div>
        <div className="stat"><span>Parciales</span><span>{x.partial}</span></div>
        <div className="stat"><span>Hechas fuera de la app</span><span>{x.external}</span></div>
        <div className="stat"><span>No realizadas</span><span>{x.notDone}</span></div>
        {x.unknown !== null && <div className="stat"><span>Sin dato</span><span>{x.unknown}</span></div>}
      </div>
      {SESSION_NOTES[x.plannedNote] && <p className="hint">{SESSION_NOTES[x.plannedNote]}</p>}
      <div className="stat"><span>Platos guardados</span><span>{s.plates.saved}</span></div>
      <div className="stat"><span>Confirmaste que los comiste</span><span>{s.plates.eaten}</span></div>
      <div className="stat"><span>Días con plato guardado</span><span>{s.plates.daysWithRecord} de {s.plates.observedDays} (parcial)</span></div>
    </>
  );
}
export type { BodyDelta };
