import { Link } from "react-router-dom";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { api, newKey } from "../api";
import { heldNotice } from "../copy";
import { useAssessment, useBase, useCurrentSession, useHistory, usePlates, usePlan, useProgression, useProtection, useTodayFacts, useWeekly } from "../hooks";
import { HelpResources } from "../components";
import { ErrorBox, Loading } from "../ui";
import { byId } from "@ahu/content";
import { localDay, weekdayName } from "../voice";
import { useRef, useState } from "react";
import { DEFAULT_DAYS, dayName, nextSessionLine, nextTrainingDayAfterToday, weekdayIndex } from "../training/days";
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
  const factsQ = useTodayFacts(); const facts = factsQ.data; const base = useBase();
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

  // El titular sale del mismo «qué sigue» que la tarjeta: nunca dicen cosas distintas.
  const minsShort = (p?.selection?.minimalSessions?.[nextLetter] ?? []).length ? dayName(p!.selection!.minimalSessions![nextLetter]).minutes : 10;
  const titular = ((): string => {
    switch (main.kind) {
      case "train": { if (!todaySession.length) return "Hoy toca entrenar."; const f = dayName(todaySession).focus; return f.length > 6 ? `Hoy: ${f}.` : `Hoy toca ${f}.`; }
      case "resume": return "Tu sesión sigue abierta.";
      case "comeback": return `Hoy vuelves con ${minsShort} minutos.`;
      case "trained": return "Hoy ya entrenaste.";
      case "review": return "Hoy cierras tu semana.";
      case "plan_pending": return main.to === "/propuesta" ? "Tu primera semana." : "Armemos tu plan.";
      case "protected": return "Hoy, paso a paso.";
      default: return "Hoy descansas.";
    }
  })();
  const dayNum = Number(today.slice(8)); const wd = weekdayName(now);
  const greeting = `${wd.charAt(0).toUpperCase()}${wd.slice(1)} ${dayNum}${name ? ` · Hola, ${name}` : ""}`;

  // Siete cuadros: hecho / toca hoy / se pasó sin hacer / por hacer / descanso.
  const t = weekdayIndex(now);
  const doneDays = new Set(history.filter((s) => s.status === "completed" || s.status === "partial" || s.status === "external").map((s) => weekdayOfDay(localDay(new Date(s.startedAt)), today, t)).filter((d): d is number => d !== null));
  const stones: StoneState[] = Array.from({ length: 7 }, (_, i) => {
    const isDone = doneDays.has(i) || (i === t && doneToday); const planned_ = trainingDays.includes(i);
    if (isDone) return "done";
    if (i === t) return planned_ && !rested ? "today" : "todayFree";
    if (!planned_) return "free";
    return i < t && history.length > 0 ? "missed" : "pending"; // sin historial, los días anteriores de la semana siguen por entrenar
  });
  const doneN = stones.filter((x) => x === "done").length; const totalN = Math.max(trainingDays.length, doneN);
  // Antes del primer entreno de la persona la semana todavía no cuenta: «Empieza mañana» / «Empieza el lunes».
  const nextFirst = nextTrainingDayAfterToday(now, trainingDays, trainingDays.length);
  const startsLater = doneN === 0 && history.length === 0 && (main.kind === "rest" || main.kind === "meal_guide") && nextFirst ? `Empieza ${nextFirst.label}` : null;
  const piedras = base.data?.earned ?? 0;
  const initial = (name ?? "").trim().charAt(0).toUpperCase() || "·";

  return (
    <main className="shell hoy">
      <header className="hoy-top">
        <span className="hoy-logo" aria-hidden="true">ahú</span>
        <Link to="/yo" className="hoy-avatar" aria-label="Tu perfil" data-testid="hoy-avatar">{initial}</Link>
      </header>
      <div className="hoy-head">
        <p className="hoy-saludo" data-testid="saludo">{greeting}</p>
        <h1 className={`hoy-titular${titular.length > 16 ? " largo" : ""}`} data-testid="hoy-titular">{titular}</h1>
      </div>

      {quiet && <ProtectionCard />}
      <TodayPrimaryAction primary={main ?? primary} now={now} exercises={todaySession} trainingDays={trainingDays} notice={notice} quiet={quiet} short={p?.selection?.minimalSessions?.[nextLetter] ?? []} stones={piedras} />
      {accepted && !notice && (main.kind === "train" || main.kind === "resume") && (
        <button type="button" className="link-btn block hoy-no-puedo" data-testid="no-puedo" onClick={() => setSheet(true)}>Hoy no puedo así</button>
      )}
      {sheet && <CantToday nextLine={(kind) => nextSessionLine({ now, trainingDays, planned, letter: nextLetter, sameLetter: kind === "rest", counts: kind === "rest" ? "Hoy cuenta como descanso." : "Cuenta como tu entreno de hoy." })} onClose={() => setSheet(false)} onRest={() => { try { localStorage.setItem(restKey(today), "1"); } catch { /* sin almacenamiento */ } setRested(true); }} />}

      {accepted && !notice && <WeekRow days={stones} done={doneN} total={totalN} {...(startsLater ? { note: startsLater } : {})} />}
      {accepted && !notice && (
        <div className="hoy-accesos">
          <Link to="/comer" className="acceso" data-testid="acceso-comer">
            <svg width="40" height="40" viewBox="0 0 40 40" aria-hidden="true" focusable="false"><circle cx="20" cy="20" r="18" fill="#F2F0EA" /><path d="M20 20 L20 3 A17 17 0 0 1 37 20 Z" fill="#FFB547" /><path d="M20 20 L37 20 A17 17 0 0 1 12 35 Z" fill="#7CC6A0" /><path d="M20 20 L12 35 A17 17 0 0 1 20 3 Z" fill="#FF8FAE" /></svg>
            <span>Anota lo que comiste</span>
          </Link>
          <Link to="/yo" className="acceso" data-testid="acceso-moai">
            <svg width="44" height="40" viewBox="0 0 44 40" aria-hidden="true" focusable="false"><g transform="translate(13 0) scale(0.19)"><rect x="12" y="34" width="13" height="42" rx="6" fill="#7CC6A0" /><rect x="75" y="34" width="13" height="42" rx="6" fill="#7CC6A0" /><rect x="20" y="2" width="60" height="138" rx="16" fill="#7CC6A0" /><rect x="22" y="34" width="56" height="9" rx="4.5" fill="#0D1311" opacity="0.45" /><rect x="29" y="45" width="15" height="7" rx="3.5" fill="#0D1311" opacity="0.4" /><rect x="56" y="45" width="15" height="7" rx="3.5" fill="#0D1311" opacity="0.4" /><path d="M45 44 L55 44 L60 80 Q50 87 40 80 Z" fill="#FFFFFF" opacity="0.18" /><rect x="37" y="92" width="26" height="6" rx="3" fill="#0D1311" opacity="0.5" /><rect x="33" y="108" width="34" height="4" rx="2" fill="#0D1311" opacity="0.25" /></g><rect x="2" y="30" width="12" height="9" rx="2.5" fill="#F2F0EA" /><rect x="16" y="30" width="12" height="9" rx="2.5" fill="#F2F0EA" /><rect x="30" y="30" width="12" height="9" rx="2.5" fill="#F2F0EA" /></svg>
            <span>Tu moai · {piedras === 1 ? "1 piedra" : `${piedras} piedras`}</span>
          </Link>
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
