import { Link } from "react-router-dom";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { api, newKey } from "../api";
import { heldNotice } from "../copy";
import { useAssessment, useCoachMoment, useExperiment, useCurrentSession, useHistory, useMoment, usePlates, usePlan, useProgression, useProtection, useTodayFacts, useWeekly } from "../hooks";
import { HelpResources } from "../components";
import { ErrorBox, Loading } from "../ui";
import { byId } from "@ahu/content";
import { dayLabel, localDay, saludo } from "../voice";
import { useEffect, useRef, useState } from "react";
import { KnowledgeCard } from "./Aprender";
import { nextLine, nextTrainingDayAfterToday } from "@ahu/engine";
import { DEFAULT_DAYS, nextSessionLine, weekdayIndex } from "../training/days";
import { nextAction, type TodayInput } from "../today/nextAction";
import { TodayPrimaryAction } from "../today/TodayPrimaryAction";
import { WeekRow, type StoneState } from "../today/WeekRow";
import { CantToday } from "../today/CantToday";

/** «Hoy no puedo así → Necesito descansar»: se recuerda por día en este dispositivo (el evento ya queda contado en el servidor). */
const restKey = (day: string) => `ahu.rest.${day}`;
const restedToday = (day: string): boolean => { try { return localStorage.getItem(restKey(day)) === "1"; } catch { return false; } };

export default function Today() {
  const plan = usePlan();
  const current = useCurrentSession();
  const accepted = plan.data?.status === "accepted";
  const prog = useProgression(accepted);
  const protection = useProtection();
  const assessment = useAssessment();
  const weekly = useWeekly();
  const historyQ = useHistory(); const platesQ = usePlates();
  const momentQ = useCoachMoment(); const factsQ = useTodayFacts(); const facts = factsQ.data; const experiment = useExperiment();
  const moment = momentQ.data?.moment ?? null;
  const [sheet, setSheet] = useState(false);
  const [rested, setRested] = useState(() => restedToday(localDay(new Date())));
  const qc = useQueryClient();
  const keys = useRef<Record<string, string>>({});
  // "Mantener" descarta la propuesta en esta visita; el servidor no cambia nada sin aceptación.
  const [kept, setKept] = useState<Set<string>>(new Set());
  const keep = (k: string) => setKept((s) => new Set(s).add(k));

  const accept = useMutation({
    mutationFn: (v: { exerciseId: string; body: object; k: string }) =>
      api(`/progression/${v.exerciseId}/accept`, { method: "POST", body: v.body, idempotencyKey: (keys.current[v.k] ??= newKey()) }),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["progression"] }); },
  });

  const clearSymptom = useMutation({
    mutationFn: (exerciseId: string) => api(`/progression/${exerciseId}/clear-symptom`, { method: "POST" }),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["progression"] }); },
  });

  if (plan.isLoading || current.isLoading || factsQ.isLoading) return <main className="shell"><Loading /></main>;
  if (plan.error || current.error) return <main className="shell"><ErrorBox error={plan.error ?? current.error} onRetry={() => { plan.refetch(); current.refetch(); }} /></main>;

  const p = plan.data;
  const open = current.data;
  const proposals = (prog.data ?? []).filter((i) => (i.load.action === "propose" && !kept.has(`l-${i.exerciseId}`)) || (i.stageGate.action === "propose" && !kept.has(`s-${i.exerciseId}`)));

  const now = new Date();
  const name = assessment.data?.data.name;
  const history = historyQ.data ?? [];
  const planned = p?.selection?.sessions;
  const doneCount = history.filter((s) => s.status === "completed" || s.status === "partial").length;
  const nextLetter: "A" | "B" = open ? open.letter : doneCount % 2 === 0 ? "A" : "B";
  const todaySession = planned?.[nextLetter] ?? [];
  const minutes = assessment.data?.data.minutes ?? 30;
  const daysPerWeek = assessment.data?.data.daysPerWeek ?? p?.selection?.calendarPattern?.length ?? 2;
  const trainingDays = p?.trainingDays && p.trainingDays.length ? p.trainingDays : (DEFAULT_DAYS[daysPerWeek] ?? DEFAULT_DAYS[2]!);
  const today = localDay(now);
  const doneToday = history.some((s) => (s.status === "completed" || s.status === "partial" || s.status === "external") && localDay(new Date(s.startedAt)) === today);
  const protectedMode = !!protection.data && protection.data.mode !== "standard";
  const reviewDue = weekly.data?.window.state === "open" || weekly.data?.window.state === "pending_overdue";
  const input: TodayInput = {
    now, planStatus: !p ? "none" : p.status === "proposed" ? "proposed" : p.status === "accepted" ? "accepted" : "held", protectedMode, openSession: !!open, trainingDays, daysPerWeek,
    doneToday, restToday: rested, mealGuideDone: (platesQ.data?.length ?? 0) > 0, reviewDue, comeback: facts?.comeback === true,
  };
  const primary = nextAction(input);
  const notice = p && (p.status === "held" || p.status === "not_covered") ? heldNotice(p.selection) : null;
  // Bajo protección la tarjeta de acompañamiento va primero y el entrenamiento sigue disponible, sin segundo botón rosa.
  const quiet = primary.kind === "protected" && accepted;
  const main = quiet ? nextAction({ ...input, protectedMode: false }) : primary;

  // La línea del día sale de la misma fuente que la tarjeta: nunca dicen cosas distintas. El nombre va una sola vez, en el saludo.
  const later = nextTrainingDayAfterToday(now, trainingDays, daysPerWeek);
  const line = nextLine(main, { today: todaySession, next: later && planned?.[nextLetter] ? { label: later.label, items: planned[nextLetter] } : null, short: p?.selection?.minimalSessions?.[nextLetter] ?? null });

  // Siete piedras: hecho / hoy / pendiente (día de entreno que viene) / libre. Un día pasado sin entreno no se marca: sin culpa.
  const t = weekdayIndex(now);
  const doneDays = new Set(history.filter((s) => s.status === "completed" || s.status === "partial" || s.status === "external").map((s) => weekdayOfDay(localDay(new Date(s.startedAt)), today, t)).filter((d): d is number => d !== null));
  const stones: StoneState[] = Array.from({ length: 7 }, (_, i) => doneDays.has(i) || (i === t && doneToday) ? "done" : i === t ? "today" : i > t && trainingDays.includes(i) ? "pending" : "free");

  return (
    <main className="shell">
      {accepted && <p className="label" data-testid="dia-semana">{dayLabel(now, p?.acceptedAt)}</p>}
      <h1 data-testid="saludo" style={{ marginTop: 0 }}>{saludo(now, name)}</h1>
      {accepted && !notice && !quiet && <p data-testid="coach-linea" style={{ marginTop: 0 }}>{line}</p>}
      {accepted && !quiet && experiment.data?.current?.label && <p className="hint" data-testid="experimento-linea">Desde esta semana: {experiment.data.current.label}.</p>}
      {accepted && !notice && <WeekRow days={stones} />}

      {quiet && <ProtectionCard />}
      <TodayPrimaryAction primary={main ?? primary} now={now} exercises={todaySession} trainingDays={trainingDays} notice={notice} quiet={quiet} short={p?.selection?.minimalSessions?.[nextLetter] ?? []} overdue={facts?.overdue === true && !doneToday} />
      {accepted && !notice && (main.kind === "train" || main.kind === "resume") && (
        <button type="button" className="link-btn block" data-testid="no-puedo" onClick={() => setSheet(true)}>Hoy no puedo así</button>
      )}
      {sheet && <CantToday nextLine={(kind) => nextSessionLine({ now, trainingDays, planned, letter: nextLetter, sameLetter: kind === "rest", counts: kind === "rest" ? "Hoy cuenta como descanso." : "Cuenta como tu entreno de hoy." })} onClose={() => setSheet(false)} onRest={() => { try { localStorage.setItem(restKey(today), "1"); } catch { /* sin almacenamiento */ } setRested(true); }} />}

      {accepted && !notice && (!!moment || momentQ.isLoading) && (
        <div className={`slot-pregunta${momentQ.isLoading ? " reserve" : ""}`}>
          {moment?.id === "minuto" && <MomentCard intro={moment.text} />}
          {/* Los momentos del coach (regreso, día difícil…) van aquí, debajo de la tarea: lo que carga después nunca mueve el botón principal. */}
          {moment && moment.id !== "minuto" && <section className="card clay" aria-label="Del coach" data-testid="momento-voz"><p style={{ margin: 0 }}>{moment.text}</p></section>}
        </div>
      )}
      {!accepted && !notice && <p style={{ marginTop: 12 }} className="row"><Link className="btn ghost" to="/comer">Armar un plato</Link><Link className="btn ghost" to="/coach">Hablar con el coach</Link></p>}

      {protectedMode && !quiet && <ProtectionCard />}
      {(prog.data ?? []).filter((i) => i.symptomHold).map((i) => (
        <section key={`s-${i.exerciseId}`} className="card clay" aria-label={`Molestia en ${byId(i.exerciseId)?.name ?? i.exerciseId}`} data-testid="symptom-card">
          <h3>¿Cómo sigue tu molestia?</h3>
          <p>Reportaste una molestia con «{byId(i.exerciseId)?.name ?? i.exerciseId}». Mientras no me digas que ya pasó, no subimos la carga de ese ejercicio.</p>
          <div className="row">
            <button className="btn select" disabled={clearSymptom.isPending} onClick={() => clearSymptom.mutate(i.exerciseId)}>Ya no tengo la molestia</button>
          </div>
        </section>
      ))}
      {proposals.map((it) => (
        <section key={it.exerciseId} className="card soft" aria-label={`Propuesta para ${it.exerciseId}`}>
          {it.stageGate.action === "propose" && !kept.has(`s-${it.exerciseId}`) && (
            <>
              <h3>¿Quieres aumentar un poco la demanda?</h3>
              <p>Llevas varias sesiones con buen control. Podemos pasar este ejercicio a dos series. Mantenerlo como está también es una buena decisión.</p>
              <div className="row">
                <button className="btn select" onClick={() => accept.mutate({ exerciseId: it.exerciseId, k: `stage-${it.exerciseId}`, body: { kind: "stage", wantsMoreDemand: true } })}>Sí, aumentar</button>
                <button className="btn ghost" onClick={() => keep(`s-${it.exerciseId}`)}>Mantener</button>
              </div>
            </>
          )}
          {it.load.action === "propose" && !kept.has(`l-${it.exerciseId}`) && (
            <>
              <h3>Un incremento pequeño de carga</h3>
              <p>Podrías pasar de {it.load.from} a {it.load.to} (+{Math.round((it.load.pct ?? 0) * 1000) / 10} %). Tú decides.</p>
              <div className="row">
                <button className="btn select" onClick={() => accept.mutate({ exerciseId: it.exerciseId, k: `load-${it.exerciseId}-${it.load.to}`, body: { kind: "load", to: it.load.to } })}>Aceptar</button>
                <button className="btn ghost" onClick={() => keep(`l-${it.exerciseId}`)}>Mantener</button>
              </div>
            </>
          )}
        </section>
      ))}
      {accept.isError && <ErrorBox error={accept.error} />}
    </main>
  );
}

/** Día de la semana (0 = lunes) de una fecha local «AAAA-MM-DD», si cae en la semana actual; si no, null. */
function weekdayOfDay(day: string, today: string, todayIdx: number): number | null {
  const diff = Math.round((Date.parse(`${today}T00:00:00Z`) - Date.parse(`${day}T00:00:00Z`)) / 86_400_000);
  const idx = todayIdx - diff;
  return diff >= 0 && idx >= 0 ? idx : null;
}

/** Acompañamiento bajo protección: calmado, con recursos; el entrenamiento y el historial siguen disponibles. */
function ProtectionCard() {
  const protection = useProtection(); const qc = useQueryClient();
  const clarify = useMutation({
    mutationFn: () => api("/protection/clarify", { method: "POST", body: { misunderstanding: true } }),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["protection"] }); },
  });
  if (!protection.data || protection.data.mode === "standard") return null;
  return (
    <section className="card clay" aria-label="Acompañamiento" style={{ marginBottom: 12 }}>
      <h3>Vamos con calma</h3>
      <p>Por ahora pausamos las sugerencias sobre comida y cualquier oferta. Tu entrenamiento y tu historial siguen disponibles, y no se borra nada.</p>
      {protection.data.mode === "clarify_safety"
        ? <p className="hint">Si fue un malentendido, puedes decírnoslo.</p>
        : <p className="hint">Ahú no es atención clínica. Si lo que sientes se repite, hablarlo con un profesional con experiencia en conducta alimentaria puede ayudarte.</p>}
      {protection.data.resources.length > 0 && <HelpResources resources={protection.data.resources} disclaimer={protection.data.disclaimer} />}
      {protection.data.canClarify && <button className="btn ghost" disabled={clarify.isPending} onClick={() => clarify.mutate()}>Fue un malentendido</button>}
      {clarify.isError && <ErrorBox error={clarify.error} />}
    </section>
  );
}

/** «Un minuto con tu coach»: un solo momento de aprendizaje al día, saltable. La tarjeta se queda mientras la miras, aunque ya cuente como hecha. */
function MomentCard({ intro }: { intro: string }) {
  const q = useMoment(); const qc = useQueryClient();
  const [card, setCard] = useState<import("../api").KnowledgeCardView | null>(null); const [skipped, setSkipped] = useState(false);
  useEffect(() => { if (q.data?.moment && !card) setCard(q.data.moment.card); }, [q.data, card]);
  const skip = useMutation({ mutationFn: (id: string) => api("/knowledge/moment/skip", { method: "POST", body: { cardId: id } }), onSuccess: () => { setSkipped(true); qc.invalidateQueries({ queryKey: ["moment"] }); } });
  if (!card || skipped) return null;
  return (
    <section aria-label="Un minuto con tu coach" data-testid="momento">
      <p className="label">Un minuto con tu coach</p>
      <p className="hint" style={{ marginTop: 0 }}>{intro}</p>
      <KnowledgeCard card={card} compact />
      <button className="btn ghost" style={{ marginBottom: 12 }} onClick={() => skip.mutate(card.id)}>Saltar por hoy</button>
    </section>
  );
}
