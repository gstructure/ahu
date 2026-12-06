import { Link, useNavigate } from "react-router-dom";
import { HelpResources } from "../components";
import { ErrorBox } from "../ui";
import { DISCLAIMER, resourcesFor } from "@ahu/content";
import { heldNotice } from "../copy";
import { useQueryClient, useMutation } from "@tanstack/react-query";
import { useEffect, type ReactNode } from "react";
import { api, trackEvent } from "../api";
import { useStartSession } from "../hooks";
import { dayName, nextTrainingDayAfterToday, WEEK_FULL, weekdayIndex } from "../training/days";
import { localDay } from "../voice";
import type { PlannedEx } from "../api";
import type { Primary } from "./nextAction";

interface Props {
  primary: Primary;
  now: Date;
  exercises: readonly PlannedEx[];
  trainingDays: readonly number[];
  notice: ReturnType<typeof heldNotice> | null;
  /** Bajo protección la tarjeta de acompañamiento va antes; su botón no es rosa, así que sigue habiendo uno solo. */
  quiet?: boolean;
  /** La versión corta que el motor armó para volver. */
  short?: readonly PlannedEx[];
  /** Hay una sesión atrasada esta semana: en un día libre se ofrece «Entrenar hoy de todas formas». */
  overdue?: boolean;
  /** Piedras puestas (para el cierre del día). */
  stones?: number;
}

/** Dibujo del héroe (copiado del diseño): barra con discos y la figura levantándola. */
function HeroArt() {
  return (
    <svg className="hero-art" width="172" height="188" viewBox="0 0 210 230" aria-hidden="true" focusable="false">
      <circle cx="128" cy="104" r="96" fill="#1F5A45" /><circle cx="128" cy="104" r="62" fill="#246B51" />
      <rect x="40" y="96" width="176" height="14" rx="7" fill="#F2F0EA" />
      <rect x="30" y="74" width="20" height="58" rx="6" fill="#FF5C8A" /><rect x="52" y="82" width="14" height="42" rx="5" fill="#FF8FAE" />
      <rect x="190" y="74" width="20" height="58" rx="6" fill="#FF5C8A" /><rect x="174" y="82" width="14" height="42" rx="5" fill="#FF8FAE" />
      <circle cx="122" cy="150" r="17" fill="#F2F0EA" /><path d="M98 230 C98 192 106 172 122 172 C138 172 146 192 146 230 Z" fill="#F2F0EA" />
      <path d="M106 178 L84 118 M138 178 L160 118" stroke="#F2F0EA" strokeWidth="12" strokeLinecap="round" fill="none" />
    </svg>
  );
}
const Play = () => <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" focusable="false"><path d="M7 4l13 8-13 8z" /></svg>;

/** Tarjeta héroe: rótulo, nombre y músculos, dos chips y (si hay) la acción principal. Todos los estados de Hoy usan esta misma estructura. */
function Hero({ label, title, sub, chips, testid, aria, children, extra }: { label: string; title: string; sub?: string | undefined; chips?: string[]; testid: string; aria: string; children?: ReactNode; extra?: ReactNode }) {
  return (
    <section className="main-card hero" aria-label={aria} data-testid={testid}>
      <HeroArt />
      <div className="hero-body">
        <span className="hero-pill">{label}</span>
        <h2 className={`hero-title${title.length > 9 ? " largo" : ""}`}>{title}</h2>
        {sub && <p className="hero-sub">{sub}</p>}
      </div>
      {chips && chips.length > 0 && <div className="hero-chips">{chips.map((c) => <span key={c} className="hero-chip">{c}</span>)}</div>}
      {children}
      {extra}
    </section>
  );
}

/** La única tarea de Hoy: una tarjeta, un botón. */
export function TodayPrimaryAction({ primary, now, exercises, trainingDays, notice, quiet, short, stones }: Props) {
  const nav = useNavigate(); const start = useStartSession(); const qc = useQueryClient();
  useEffect(() => { if (primary.kind === "comeback") trackEvent({ name: "comeback_viewed" }); }, [primary.kind]); // para medir cuántas personas ven la pantalla de regreso
  const ack = useMutation({ mutationFn: () => api("/return/ack", { method: "POST" }), onSuccess: () => { qc.invalidateQueries({ queryKey: ["today-facts"] }); qc.invalidateQueries({ queryKey: ["base"] }); qc.invalidateQueries({ queryKey: ["returns"] }); } });
  // Fuera de la tarjeta (nunca sobre el dibujo) y en todo día libre: abre la próxima sesión pendiente.
  const anyway = <button type="button" className="hoy-link" data-testid="entrenar-igual" disabled={start.isPending} onClick={() => go()}>Entrenar hoy de todas formas</button>;
  const go = (o: { minimal?: boolean; home?: boolean } = {}) => start.mutate(o, { onSuccess: () => nav("/sesion") });
  const btn = "btn primary big";
  // El próximo entreno a partir de MAÑANA (hoy ya está resuelto): nunca dice «hoy» si hoy no hay sesión.
  const next = trainingDays.length ? nextTrainingDayAfterToday(now, trainingDays, trainingDays.length) : null;
  const nextText = next ? next.label : null;
  const nextDate = next ? (() => { const k = ((next.day - weekdayIndex(now) + 7) % 7) || 7; return { abbr: WEEK_FULL[next.day]!.slice(0, 3).toUpperCase(), n: Number(localDay(new Date(now.getTime() + k * 86_400_000)).slice(8)) }; })() : null;
  switch (primary.kind) {
    case "plan_pending":
      return (
        <Hero testid="hoy-plan" aria="Tu plan" label={primary.to === "/propuesta" ? "Tu primera semana" : "Armemos tu plan"} title={primary.to === "/propuesta" ? "Elige tus días y empieza" : "Me faltan unas respuestas"} sub={primary.to === "/onboarding" ? "Lo que ya contaste está guardado." : undefined}>
          <Link className={btn} to={primary.to}>{primary.to === "/propuesta" ? "Ver mi semana" : "Terminar de armar mi plan"}</Link>
        </Hero>
      );
    case "protected":
      return notice ? (
        <section className="card main-card" aria-label="Tu plan" data-testid="hoy-retenido">
          <h2>{notice.title}</h2><p>{notice.body}</p>
          {notice.urgent ? <HelpResources resources={resourcesFor("urgent")} disclaimer={DISCLAIMER} /> : <Link className="btn select" to="/onboarding">Revisar mis respuestas</Link>}
        </section>
      ) : null;
    case "resume":
      return (
        <Hero testid="hoy-sesion" aria="Sesión de hoy" label="Tu sesión sigue abierta" title="Sigue donde la dejaste">
          <button type="button" className={btn} disabled={start.isPending} onClick={() => go()}><Play />Retomar</button>
          {start.isError && <ErrorBox error={start.error} onRetry={() => go()} />}
        </Hero>
      );
    case "comeback": {
      const d = exercises.length ? dayName(exercises) : null; const mins = short && short.length ? dayName(short).minutes : 10;
      return (<>
        <Hero testid="hoy-regreso" aria="Tu primer paso de hoy" label="Tu primer paso" title={`${mins} minutos ${d ? `del ${d.title.replace(/^D/, "d")}` : "de entrenamiento"}`} sub="Hoy, tu primer paso es este. Nada más.">
          <button type="button" className={btn} disabled={start.isPending} onClick={() => go({ minimal: true })}><Play />Empezar {mins} minutos</button>
          {start.isError && <ErrorBox error={start.error} onRetry={() => go({ minimal: true })} />}
        </Hero>
        <button type="button" className="hoy-link" data-testid="ya-volvi" disabled={ack.isPending} onClick={() => ack.mutate()}>Hoy no, pero ya volví</button>
        {ack.isError && <ErrorBox error={ack.error} onRetry={() => ack.mutate()} />}
      </>);
    }
    case "train": {
      const d = dayName(exercises); const muscles = d.sub.split(" · ")[0] ?? "";
      return (
        <Hero testid="hoy-sesion" aria="Sesión de hoy" label="Tu entreno de hoy" title={d.focus.charAt(0).toUpperCase() + d.focus.slice(1)} sub={muscles} chips={[`≈ ${d.minutes} min`, `${exercises.length} ejercicio${exercises.length === 1 ? "" : "s"}`]}>
          <button type="button" className={btn} disabled={start.isPending} onClick={() => go()}><Play />Empezar</button>
          {start.isError && <ErrorBox error={start.error} onRetry={() => go()} />}
        </Hero>
      );
    }
    case "trained":
      return (
        <Hero testid="hoy-hecho" aria="Entreno de hoy" label="Hecho" title="Entreno hecho" sub="Esta piedra es tu entreno de hoy." chips={[stones === 1 ? "1 piedra" : `${stones ?? 0} piedras`, nextText ? `Próximo: ${nextText}` : "Descansa y come bien"]} />
      );
    case "review":
      return (<>
        <Hero testid="review-card" aria="Tu revisión" label="Tu semana" title="Hoy cierras tu semana" sub="Un vistazo a la semana completa, con calma.">
          <Link className={btn} to="/revision">Revisar mi semana</Link>
        </Hero>
        {anyway}
      </>);
    case "meal_guide":
    case "rest": {
      const d = exercises.length ? dayName(exercises) : null;
      const title = next ? (next.label === "mañana" ? "Recuperas para mañana" : `Recuperas para ${next.label}`) : "Recuperas hoy";
      return (<>
        <section className="main-card hero noche" aria-label="Hoy descansas" data-testid="hoy-descanso">
          <svg className="hero-art luna" width="150" height="150" viewBox="0 0 150 150" aria-hidden="true" focusable="false">
            <circle cx="86" cy="70" r="62" fill="#283063" />
            <path d="M104 30 A40 40 0 1 0 120 92 A32 32 0 1 1 104 30 Z" fill="#F2F0EA" />
            <circle cx="40" cy="36" r="3" fill="#8FA7FF" /><circle cx="58" cy="18" r="2" fill="#8FA7FF" /><circle cx="30" cy="70" r="2" fill="#8FA7FF" />
          </svg>
          <div className="hero-body">
            <span className="hero-pill">Día libre</span>
            <h2 className="hero-title">{title}</h2>
            <p className="hero-sub">El músculo crece mientras descansas.</p>
          </div>
          {nextDate && (
            <div className="proximo" data-testid="proximo-entreno">
              <span className="dia" aria-hidden="true">{nextDate.abbr}<br />{nextDate.n}</span>
              <span className="txt"><span className="rot">Tu próximo entreno</span><b>{d ? `${d.focus.charAt(0).toUpperCase() + d.focus.slice(1)} · ≈ ${d.minutes} min` : `${WEEK_FULL[next!.day]}`}</b></span>
            </div>
          )}
        </section>
        {anyway}
      </>);
    }
  }
}
