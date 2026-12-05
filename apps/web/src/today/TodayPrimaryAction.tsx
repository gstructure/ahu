import { Link, useNavigate } from "react-router-dom";
import { HelpResources } from "../components";
import { ErrorBox } from "../ui";
import { DISCLAIMER, resourcesFor } from "@ahu/content";
import { heldNotice } from "../copy";
import { useQueryClient, useMutation } from "@tanstack/react-query";
import { useEffect } from "react";
import { api, trackEvent } from "../api";
import { useStartSession } from "../hooks";
import { dayName, firstTrainingDay } from "../training/days";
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
}

/** La única tarea de Hoy: una tarjeta, un botón. */
export function TodayPrimaryAction({ primary, now, exercises, trainingDays, notice, quiet, short, overdue }: Props) {
  const nav = useNavigate(); const start = useStartSession(); const qc = useQueryClient();
  useEffect(() => { if (primary.kind === "comeback") trackEvent({ name: "comeback_viewed" }); }, [primary.kind]); // para medir cuántas personas ven la pantalla de regreso
  const ack = useMutation({ mutationFn: () => api("/return/ack", { method: "POST" }), onSuccess: () => { qc.invalidateQueries({ queryKey: ["today-facts"] }); qc.invalidateQueries({ queryKey: ["base"] }); qc.invalidateQueries({ queryKey: ["returns"] }); } });
  const anyway = overdue ? <button type="button" className="link-btn block" data-testid="entrenar-igual" disabled={start.isPending} onClick={() => go()}>Entrenar hoy de todas formas</button> : null;
  const go = (o: { minimal?: boolean; home?: boolean } = {}) => start.mutate(o, { onSuccess: () => nav("/sesion") });
  const btn = "btn primary";
  const next = firstTrainingDay(new Date(now.getTime() + 86_400_000), trainingDays);
  const nextText = next ? (next.label === "mañana" ? "mañana" : next.label === "hoy" ? "hoy" : next.label) : null;
  switch (primary.kind) {
    case "plan_pending":
      return (
        <section className="card main-card" aria-label="Tu plan" data-testid="hoy-plan">
          <p className="label">{primary.to === "/propuesta" ? "Tu primera semana" : "Armemos tu plan"}</p>
          <h2>{primary.to === "/propuesta" ? "Elige tus días y empieza" : "Me faltan unas respuestas"}</h2>
          {primary.to === "/onboarding" && <p>Lo que ya contaste está guardado.</p>}
          <Link className="btn primary big" to={primary.to}>{primary.to === "/propuesta" ? "Ver mi semana" : "Terminar de armar mi plan"}</Link>
        </section>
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
        <section className="card main-card" aria-label="Sesión de hoy" data-testid="hoy-sesion">
          <p className="label">Tu sesión sigue abierta</p>
          <h2>Sigue donde la dejaste</h2>
          <button type="button" className={`${btn} big`} disabled={start.isPending} onClick={() => go()}>Retomar</button>
          {start.isError && <ErrorBox error={start.error} onRetry={() => go()} />}
        </section>
      );
    case "comeback": {
      const d = exercises.length ? dayName(exercises) : null; const mins = short && short.length ? dayName(short).minutes : 10;
      return (
        <section className="card main-card" aria-label="Tu primer paso de hoy" data-testid="hoy-regreso">
          <p className="label">Hoy, tu primer paso es este:</p>
          <h2>{mins} minutos {d ? `del ${d.title.replace(/^D/, "d")}` : "de entrenamiento"}</h2>
          <p style={{ margin: "0 0 12px" }}>Nada más.</p>
          <button type="button" className={`${btn} big`} disabled={start.isPending} onClick={() => go({ minimal: true })}>Empezar {mins} minutos</button>
          {start.isError && <ErrorBox error={start.error} onRetry={() => go({ minimal: true })} />}
          <button type="button" className="link-btn block" data-testid="ya-volvi" disabled={ack.isPending} onClick={() => ack.mutate()}>Hoy no, pero ya volví</button>
          {ack.isError && <ErrorBox error={ack.error} onRetry={() => ack.mutate()} />}
        </section>
      );
    }
    case "train": {
      const d = dayName(exercises);
      return (
        <section className="card main-card" aria-label="Sesión de hoy" data-testid="hoy-sesion">
          <p className="label">Hoy toca</p>
          <h2>{d.title}</h2>
          <p style={{ margin: "0 0 12px" }}><strong>Unos {d.minutes} min</strong> · {exercises.length} ejercicios</p>
          <button type="button" className={`${btn} big`} disabled={start.isPending} onClick={() => go()}>Empezar</button>
          {start.isError && <ErrorBox error={start.error} onRetry={() => go()} />}
        </section>
      );
    }
    case "trained":
      return (
        <section className="card main-card done" aria-label="Entreno de hoy" data-testid="hoy-hecho">
          <p className="label">Hecho</p>
          <h2>Entreno hecho por hoy</h2>
          <p>{nextText ? `Tu próximo entreno es ${nextText}.` : "Descansa y come bien."}</p>
          <Link className="btn primary big" to="/comer">Ver mi comida</Link>
        </section>
      );
    case "meal_guide":
      return (
        <section className="card main-card" aria-label="Tu almuerzo" data-testid="hoy-almuerzo">
          <p className="label">Hoy descansas del entreno</p>
          <h2>Arma tu almuerzo</h2>
          <p>Un plato de los de siempre, en un minuto.</p>
          <Link className="btn primary big" to="/comer">Armar mi almuerzo</Link>
          {anyway}
        </section>
      );
    case "review":
      return (
        <section className="card main-card" aria-label="Tu revisión" data-testid="review-card">
          <p className="label">Tu semana</p>
          <h2>Tu semana está lista para revisar</h2>
          <p>Un vistazo a la semana completa, con calma.</p>
          <Link className="btn primary big" to="/revision">Revisar mi semana</Link>
          {anyway}
        </section>
      );
    case "rest":
      return (
        <section className="card main-card done" aria-label="Hoy descansas" data-testid="hoy-descanso">
          <p className="label">Día libre</p>
          <h2>Hoy descansas</h2>
          <p>{nextText ? `Tu próximo entreno es ${nextText}.` : "Descansar también es parte del plan."}</p>
          <Link className="link-btn" to="/comer">Ver mi comida</Link>
          {anyway}
        </section>
      );
  }
}
