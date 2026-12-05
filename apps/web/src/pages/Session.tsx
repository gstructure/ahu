import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { byId } from "@ahu/content";
import { api, type PlannedEx, type SessionRow, type SetRow } from "../api";
import { useCurrentSession, useExerciseSheets } from "../hooks";
import { ExerciseSheetView } from "../exercise-art";
import { doseText, restText, stageText } from "../copy";
import { BottomSheet } from "../chrome";
import { HelpResources } from "../components";
import { Choice, ErrorBox, Loading } from "../ui";
import { InstallInvite } from "../pwa/InstallUI";
import { DISCLAIMER, HELP_RESOURCES } from "@ahu/content";
import { PAIN_KINDS, PAIN_ZONES, SWAP_REASONS, painNote, zoneLabel } from "./session-copy";

type Started = SessionRow & { replayed?: boolean; sets?: SetRow[] };
type Closed = SessionRow & { followUp?: string | null; summary?: string };
const fmt = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;

/** Series ya resueltas de un ejercicio (hechas o saltadas a propósito). Una molestia no cuenta como serie. */
const resolved = (sets: SetRow[], id: string) => sets.filter((s) => s.exerciseId === id && !s.symptom).length;
/** Series realmente hechas (las saltadas no cuentan como entreno). */
const performed = (sets: SetRow[], id: string) => sets.filter((s) => s.exerciseId === id && !s.symptom && !s.skipped).length;

export default function SessionPage() {
  const qc = useQueryClient();
  const [session, setSession] = useState<Started | null>(null);
  const [sets, setSets] = useState<SetRow[]>([]);
  const [idx, setIdx] = useState(0);
  const [stopped, setStopped] = useState(false);
  const [closing, setClosing] = useState(false);
  const [result, setResult] = useState<Closed | null>(null);
  const [elapsed, setElapsed] = useState(0);
  const [paused, setPaused] = useState(false);
  const [rest, setRest] = useState(0);
  const [sheet, setSheet] = useState<"swap" | "pain" | null>(null);
  const [note, setNote] = useState<string | null>(null);

  // /sesion solo LEE la sesión abierta: crearla es cosa de «Empezar» o «Retomar» en Hoy (useStartSession).
  const cur = useCurrentSession();
  useEffect(() => {
    const s = cur.data;
    if (!s || session) return;
    setSession(s);
    const ss = s.sets ?? [];
    setSets(ss);
    // Retomar: se abre en el primer ejercicio que no terminó (no en el primero ni en el último).
    const first = s.snapshot.exercises.findIndex((e) => resolved(ss, e.id) < e.dose.sets);
    setIdx(first < 0 ? Math.max(0, s.snapshot.exercises.length - 1) : first);
    setElapsed(Math.max(0, Math.round((Date.now() - new Date(s.startedAt).getTime()) / 1000)));
  }, [cur.data, session]);

  useEffect(() => {
    const t = setInterval(() => { if (!paused && session && !result && !stopped) { setElapsed((e) => e + 1); setRest((r) => (r > 0 ? r - 1 : 0)); } }, 1000);
    return () => clearInterval(t);
  }, [paused, session, result, stopped]);

  const exercises = session?.snapshot.exercises ?? [];
  const ex = exercises[Math.min(idx, Math.max(0, exercises.length - 1))];

  if (cur.isLoading) return <main className="shell"><Loading what="Preparando tu sesión" /></main>;
  if (cur.isError) return <main className="shell"><ErrorBox error={cur.error} onRetry={() => cur.refetch()} /></main>;
  if (!session && !cur.data) {
    return <main className="shell" data-testid="sin-sesion"><h1>Empieza desde Hoy</h1><p>Tu sesión se arma cuando tocas «Empezar» en Hoy.</p><Link className="btn primary" to="/">Ir a Hoy</Link></main>;
  }
  if (!session) return null;

  if (result) {
    const trained = result.status === "completed" || result.status === "partial";
    const label = result.status === "completed" ? "Entreno hecho" : result.status === "partial" ? "Entreno parcial: cuenta para tu semana" : "Sesión sin ejercicios registrados";
    const pain = (result.snapshot?.removed ?? [])[0];
    return (
      <main className="shell session-end" aria-labelledby="t-fin">
        {trained && <div className="stone-big" aria-hidden="true"><svg width="72" height="72" viewBox="0 0 28 28" focusable="false"><circle cx="14" cy="14" r="12" fill="var(--selva)" /><path d="M8.5 14.5l3.8 3.8 7.2-7.6" fill="none" stroke="var(--papel)" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" /></svg></div>}
        <h1 id="t-fin" ref={(el) => el?.focus()} tabIndex={-1}>{label}</h1>
        {trained && <p><strong>{result.status === "completed" ? "Esta piedra es tu entreno de hoy." : "Esta piedra es la sesión parcial de hoy."}</strong></p>}
        {result.summary && <p data-testid="resumen-sesion">{result.summary}</p>}
        <p>{result.status === "not_done" ? "No pasa nada: hoy no se pudo. Tu plan sigue igual y no hay nada que compensar." : "Cuenta para tu semana. Lo que registraste nos sirve para ajustar con datos, no con suposiciones."}</p>
        {result.followUp === "REVIEW_DISCOMFORT" && <div className="status" role="status">Anotamos que sentiste una molestia{pain ? ` (${zoneLabel(pain.zone).toLowerCase()})` : ""}. Si se repite o te preocupa, consúltalo con un profesional antes de seguir con ese ejercicio.</div>}
        {trained && <InstallInvite />}
        <Link className="btn primary big" to="/" onClick={() => { qc.invalidateQueries(); }}>Volver a Hoy</Link>
      </main>
    );
  }

  if (stopped) {
    return (
      <main className="shell">
        <div className="status" role="alert">
          <h2>Detén el ejercicio</h2>
          <p>Si sientes dolor o un síntoma que te preocupa, para ahora. No sigas “a ver si pasa”. Si es fuerte o no cede, busca atención urgente; Ahú no puede evaluarlo por ti.</p>
        </div>
        <HelpResources resources={[HELP_RESOURCES.ecu911]} disclaimer={DISCLAIMER} title="Si el dolor es fuerte o te preocupa" />
        <button className="btn select" onClick={() => { setStopped(false); setClosing(true); }}>Cerrar la sesión</button>
      </main>
    );
  }

  const doneCount = exercises.filter((e) => performed(sets, e.id) > 0).length;
  if (closing) return <CloseForm session={session} done={doneCount} elapsed={elapsed} onResult={setResult} />;
  if (!ex) return <main className="shell"><p>Esta sesión no tiene ejercicios.</p><button className="btn primary" onClick={() => setClosing(true)}>Cerrar la sesión</button></main>;

  const last = idx >= exercises.length - 1;
  const exComplete = resolved(sets, ex.id) >= ex.dose.sets;
  const progress = Math.round((exercises.filter((e) => resolved(sets, e.id) >= e.dose.sets).length / exercises.length) * 100);
  const home = session.snapshot.home === true;
  return (
    <main className="shell session" aria-labelledby="exname">
      <div className="session-top">
        <p className="label" style={{ margin: 0 }}>Ejercicio {idx + 1} de {exercises.length}{home ? " · en casa" : ""}</p>
        <span className="mono" aria-label="Tiempo de sesión">{fmt(elapsed)}</span>
      </div>
      <div className="bar" role="progressbar" aria-label="Avance de la sesión" aria-valuemin={0} aria-valuemax={100} aria-valuenow={progress}><i style={{ width: `${progress}%` }} /></div>
      {note && <div className="status" role="status" data-testid="aviso-sesion"><p style={{ margin: 0 }}>{note}</p></div>}
      <ExerciseCard key={ex.id} ex={ex} sessionId={session.id} sets={sets} rest={rest} paused={paused}
        onRest={(s) => setRest(s)} onSaved={(row) => setSets((all) => [...all.filter((x) => !(x.exerciseId === row.exerciseId && x.setIndex === row.setIndex)), row])}
        onStop={() => setStopped(true)} onPain={() => setSheet("pain")} onSwap={() => setSheet("swap")} />
      {paused && (
        <div className="status" role="status" data-testid="en-pausa"><p style={{ margin: 0 }}><strong>En pausa.</strong> El reloj no corre hasta que reanudes.</p></div>
      )}
      <div className="session-nav session-bar">
        {last
          ? <button type="button" className={`btn ${exComplete ? "primary" : "select"} big`} onClick={() => setClosing(true)}>Terminar sesión</button>
          : <button type="button" className={`btn ${exComplete ? "primary" : "select"} big`} onClick={() => { setNote(null); setIdx(idx + 1); }}>Siguiente ejercicio</button>}
        <div className="row session-bar-row">
          <button type="button" className="btn ghost" data-testid="pausa" onClick={() => setPaused((p) => !p)} aria-pressed={paused}>{paused ? "Reanudar" : "Pausa"}</button>
          <button type="button" className="btn ghost" disabled={idx === 0} onClick={() => { setNote(null); setIdx(idx - 1); }}>Anterior</button>
          {!last && <button type="button" className="btn ghost" onClick={() => setClosing(true)}>Terminar aquí</button>}
        </div>
      </div>
      {sheet === "swap" && (
        <SwapSheet session={session} ex={ex} onClose={() => setSheet(null)}
          onSwapped={(s) => { setSession((x) => (x ? { ...x, snapshot: s.snapshot } : x)); setSheet(null); setRest(0); setNote(`Cambiamos el ejercicio solo por hoy; tu plan sigue igual.`); }} />
      )}
      {sheet === "pain" && (
        <PainSheet session={session} ex={ex} onClose={() => setSheet(null)}
          onGrave={() => { setSheet(null); setStopped(true); }}
          onDone={(r) => {
            setSheet(null); setRest(0);
            if (r.removed) { setSession((x) => (x ? { ...x, snapshot: { ...x.snapshot, exercises: x.snapshot.exercises.filter((e) => e.id !== ex.id) } } : x)); setIdx((i) => Math.max(0, Math.min(i, exercises.length - 2))); }
            else if (!last) setIdx(idx + 1);
          }} />
      )}
    </main>
  );
}

function ExerciseCard(props: { ex: PlannedEx; sessionId: string; sets: SetRow[]; rest: number; paused: boolean; onRest: (s: number) => void; onSaved: (r: SetRow) => void; onStop: () => void; onPain: () => void; onSwap: () => void }) {
  const { ex } = props;
  const card = byId(ex.id);
  const total = ex.dose.sets;
  const mine = props.sets.filter((s) => s.exerciseId === ex.id && !s.symptom);
  const savedIdx = new Set(mine.map((s) => s.setIndex));
  const skippedIdx = new Set(mine.filter((s) => s.skipped).map((s) => s.setIndex));
  const [form, setForm] = useState({ reps: "", load: "", unit: "per_dumbbell", margin: false, control: false });
  const next = Array.from({ length: total }, (_, i) => i).find((i) => !savedIdx.has(i));
  const allDone = next === undefined;
  const [askSkip, setAskSkip] = useState(false);
  const sheet = (useExerciseSheets().data ?? []).find((x) => x.id === ex.id);

  const [tipsOff, setTipsOff] = useState(() => { try { return localStorage.getItem("ahu.restTips") === "off"; } catch { return false; } });
  const [tipIdx, setTipIdx] = useState(() => Math.floor(Math.random() * 3));
  const [confirmed, setConfirmed] = useState<Set<string>>(new Set());
  const confirmMove = useMutation({
    mutationFn: (id: string) => api("/movements/confirm", { method: "POST", body: { id } }),
    onSuccess: (_r, id) => setConfirmed((c) => new Set(c).add(id)),
  });
  const saveSet = useMutation({
    mutationFn: ({ i, skipped }: { i: number; skipped?: boolean }) => {
      if (skipped) return api<{ stop: boolean }>(`/sessions/${props.sessionId}/sets`, { method: "PUT", body: { exerciseId: ex.id, setIndex: i, skipped: true } });
      const x = form;
      const hasLoad = x.load !== "";
      return api<{ stop: boolean }>(`/sessions/${props.sessionId}/sets`, { method: "PUT", body: {
        exerciseId: ex.id, setIndex: i, reps: x.reps === "" ? null : Number(x.reps),
        load: hasLoad ? Number(x.load) : null, unit: hasLoad ? x.unit : null,
        effortMargin: x.margin ? true : null, controlOk: x.control ? true : null,
      } });
    },
    onSuccess: (r, { i, skipped }) => {
      if (r.stop) { props.onStop(); return; }
      props.onSaved({ exerciseId: ex.id, setIndex: i, skipped: skipped === true });
      setAskSkip(false);
      if (!skipped) props.onRest(ex.restSeconds[0]);
      setForm({ reps: "", load: form.load, unit: form.unit, margin: false, control: false }); // la carga se recuerda para la serie siguiente
    },
  });
  // Tocar una serie más adelante de la que toca no se asume: se pregunta si se salta la que falta.
  const tapSet = (i: number) => { if (next !== undefined && i > next) setAskSkip(true); else saveSet.mutate({ i }); };

  return (
    <section className="card exercise" aria-labelledby="exname">
      <h1 id="exname" ref={(el) => el?.focus()} tabIndex={-1} style={{ fontSize: "1.75rem", outline: "none" }}>{ex.name}</h1>
      <div className="dose">{doseText(ex.dose)} · {stageText(ex.stage)}</div>
      <p style={{ marginTop: 10 }}>{card?.instruction}</p>
      <p className="hint">Termina cada serie con margen: deberías poder hacer varias repeticiones más. {restText(ex.restSeconds)}.</p>
      {ex.targetLoad && <p className="hint">Carga acordada: {ex.targetLoad.load}.</p>}
      {sheet && <details className="note" data-testid="como-se-hace"><summary>Cómo se hace</summary><ExerciseSheetView sheet={sheet} /></details>}

      <div className="set-dots" role="group" aria-label="Series">
        {Array.from({ length: total }, (_, i) => {
          const on = savedIdx.has(i); const sk = skippedIdx.has(i);
          return (
            <button key={i} type="button" className={`set-dot${on && !sk ? " on" : ""}${sk ? " skipped" : ""}`} aria-pressed={on && !sk} aria-label={`Serie ${i + 1} de ${total}${sk ? ", saltada" : on ? ", hecha" : ""}`}
              disabled={saveSet.isPending || on} onClick={() => tapSet(i)}>
              <span aria-hidden="true">{sk ? "–" : on ? "✓" : i + 1}</span>
            </button>
          );
        })}
      </div>
      <p className="hint" role="status" aria-live="polite">{allDone ? "Ejercicio resuelto ✓" : `Toca el círculo cuando termines la serie ${next! + 1}.`}</p>

      {!allDone && !askSkip && (
        <button type="button" className="link-btn" data-testid="saltar-serie" disabled={saveSet.isPending} onClick={() => setAskSkip(true)}>Saltar la serie {next! + 1}</button>
      )}
      {!allDone && askSkip && (
        <div className="status" role="group" aria-label="Saltar serie" data-testid="saltar-confirma">
          <p style={{ margin: "0 0 8px" }}><strong>¿Saltas esta serie?</strong> No cuenta como hecha y no cambia tu progresión.</p>
          <div className="row">
            <button type="button" className="btn select" disabled={saveSet.isPending} onClick={() => saveSet.mutate({ i: next!, skipped: true })}>Sí, saltarla</button>
            <button type="button" className="btn ghost" onClick={() => setAskSkip(false)}>No, la hago</button>
          </div>
        </div>
      )}

      {!allDone && (
        <details className="note">
          <summary>Anotar repeticiones y carga (opcional)</summary>
          <div className="row">
            <label style={{ flex: 1 }}>Repeticiones<input type="number" inputMode="numeric" min={0} value={form.reps} onChange={(e) => setForm({ ...form, reps: e.target.value })} /></label>
            <label style={{ flex: 1 }}>Carga<input type="number" inputMode="decimal" min={0} step="0.5" value={form.load} onChange={(e) => setForm({ ...form, load: e.target.value })} /></label>
          </div>
          {form.load !== "" && (
            <label>La carga es…<select value={form.unit} onChange={(e) => setForm({ ...form, unit: e.target.value })}>
              <option value="per_dumbbell">por mancuerna</option><option value="total">total</option><option value="machine_selector">selector de máquina</option>
            </select></label>
          )}
          <Choice type="checkbox" name="m" checked={form.margin} onChange={(v) => setForm({ ...form, margin: v })}>Me quedó margen (podía hacer más)</Choice>
          <Choice type="checkbox" name="c" checked={form.control} onChange={(v) => setForm({ ...form, control: v })}>Lo hice con control</Choice>
        </details>
      )}

      {props.rest > 0 && (
        <div className="rest-panel" data-testid="descanso">
          <p className="label">Descansa</p>
          <p role="timer" className="timer" aria-label="Descanso">{fmt(props.rest)}</p>
          <div className="row" style={{ justifyContent: "center" }}>
            <button type="button" className="btn ghost" data-testid="menos-15" onClick={() => props.onRest(Math.max(0, props.rest - 15))}>−15 s</button>
            <button type="button" className="btn ghost" data-testid="mas-15" onClick={() => props.onRest(props.rest + 15)}>+15 s</button>
          </div>
          {card && card.restTips.length > 0 && !tipsOff && (
            <aside className="card soft" aria-label="Dato del ejercicio" data-testid="rest-tip">
              <p className="label">Mientras descansas</p>
              <p style={{ margin: 0 }}>{card.restTips[tipIdx % card.restTips.length]}</p>
              <div className="row" style={{ marginTop: 8 }}>
                <button type="button" className="btn ghost" onClick={() => setTipIdx((i) => i + 1)}>Otro dato</button>
                <button type="button" className="btn ghost" onClick={() => { try { localStorage.setItem("ahu.restTips", "off"); } catch { /* sin almacenamiento */ } setTipsOff(true); }}>Ocultar datos</button>
              </div>
            </aside>
          )}
          <button type="button" className="btn select big" onClick={() => props.onRest(0)}>Ya descansé</button>
        </div>
      )}

      <div className="row exercise-aids">
        <button type="button" className="btn ghost" data-testid="algo-me-duele" onClick={props.onPain}>Algo me duele</button>
        {savedIdx.size === 0 && <button type="button" className="btn ghost" data-testid="cambiar-ejercicio" onClick={props.onSwap}>Cambiar ejercicio</button>}
        <Link className="btn ghost" to="/coach?desde=sesion">Hablar con mi coach</Link>
        {ex.upgradeTo && !confirmed.has(ex.upgradeTo) && (
          <button type="button" className="btn ghost" onClick={() => confirmMove.mutate(ex.upgradeTo!)} disabled={confirmMove.isPending}>Ya las hago sin asistencia</button>
        )}
        {ex.upgradeTo && confirmed.has(ex.upgradeTo) && <p className="hint" role="status">Listo: desde la próxima sesión las hacemos sin asistencia.</p>}
      </div>
      {saveSet.isError && <ErrorBox error={saveSet.error} />}
    </section>
  );
}

/** «Cambiar ejercicio»: motivo → hasta dos equivalentes de tu equipo. Solo por hoy; el plan no cambia. */
function SwapSheet(props: { session: Started; ex: PlannedEx; onClose: () => void; onSwapped: (s: SessionRow) => void }) {
  const [reason, setReason] = useState<string | null>(null);
  const [options, setOptions] = useState<{ id: string; name: string }[] | null>(null);
  const [err, setErr] = useState<unknown>(null);
  useEffect(() => {
    let live = true;
    api<{ options: { id: string; name: string }[] }>(`/sessions/${props.session.id}/swaps?exerciseId=${encodeURIComponent(props.ex.id)}`).then((r) => { if (live) setOptions(r.options); }).catch((e) => { if (live) setErr(e); });
    return () => { live = false; };
  }, [props.session.id, props.ex.id]);
  const swap = useMutation({
    mutationFn: (toId: string) => api<SessionRow>(`/sessions/${props.session.id}/swap`, { method: "POST", body: { exerciseId: props.ex.id, toId, reason } }),
    onSuccess: props.onSwapped,
  });
  return (
    <BottomSheet title="Cambiar ejercicio" onClose={props.onClose}>
      {err ? <ErrorBox error={err} /> : options === null ? <Loading /> : options.length === 0 ? (
        <p data-testid="sin-equivalentes">Con tu equipo no hay otro ejercicio equivalente a «{props.ex.name}». Puedes saltarlo con «Siguiente ejercicio».</p>
      ) : reason === null ? (
        <div className="sheet-options" role="group" aria-label="Por qué lo cambias">
          {SWAP_REASONS.map(([k, label]) => <button key={k} type="button" className="sheet-option" onClick={() => setReason(k)}><strong>{label}</strong></button>)}
        </div>
      ) : (
        <div className="sheet-options" role="group" aria-label="Elige el cambio" data-testid="opciones-cambio">
          <p className="hint" style={{ margin: 0 }}>Cambia «{props.ex.name}» solo por hoy:</p>
          {options.map((o) => <button key={o.id} type="button" className="sheet-option" disabled={swap.isPending} onClick={() => swap.mutate(o.id)}><strong>{o.name}</strong><span>Trabaja lo mismo</span></button>)}
        </div>
      )}
      {swap.isError && <ErrorBox error={swap.error} />}
      <button type="button" className="link-btn block" onClick={props.onClose}>Cerrar</button>
    </BottomSheet>
  );
}

/** «Algo me duele»: primero el cuestionario (zona y tipo). Solo lo fuerte abre la pantalla de emergencia; lo demás saca el ejercicio de hoy. */
function PainSheet(props: { session: Started; ex: PlannedEx; onClose: () => void; onGrave: () => void; onDone: (r: { removed: boolean }) => void }) {
  const [zone, setZone] = useState<string | null>(null);
  const [msg, setMsg] = useState<{ removed: boolean } | null>(null);
  const send = useMutation({
    mutationFn: (kind: string) => api<{ grave: boolean; removed: boolean }>(`/sessions/${props.session.id}/pain`, { method: "POST", body: { exerciseId: props.ex.id, zone, kind } }),
    onSuccess: (r) => { if (r.grave) props.onGrave(); else setMsg({ removed: r.removed }); },
  });
  return (
    <BottomSheet title="Algo me duele" onClose={props.onClose}>
      {msg ? (
        <div role="status" data-testid="dolor-resultado">
          <p>{msg.removed ? painNote(props.ex.name, zone ?? "other") : `Anoto la molestia (${zoneLabel(zone ?? "other").toLowerCase()}). Lo que ya hiciste cuenta. Si sigue o te preocupa, consúltalo con un profesional.`}</p>
          <button type="button" className="btn primary big" onClick={() => props.onDone(msg)}>Seguir</button>
        </div>
      ) : zone === null ? (
        <div className="sheet-options" role="group" aria-label="¿Dónde?" data-testid="dolor-zona">
          <p className="hint" style={{ margin: 0 }}>¿Dónde lo sientes?</p>
          {PAIN_ZONES.map(([k, label]) => <button key={k} type="button" className="sheet-option" onClick={() => setZone(k)}><strong>{label}</strong></button>)}
        </div>
      ) : (
        <div className="sheet-options" role="group" aria-label="¿Cómo se siente?" data-testid="dolor-tipo">
          <p className="hint" style={{ margin: 0 }}>¿Cómo se siente?</p>
          {PAIN_KINDS.map(([k, label, sub]) => <button key={k} type="button" className="sheet-option" disabled={send.isPending} onClick={() => send.mutate(k)}><strong>{label}</strong><span>{sub}</span></button>)}
        </div>
      )}
      {send.isError && <ErrorBox error={send.error} />}
      {!msg && <button type="button" className="link-btn block" onClick={props.onClose}>Volver al ejercicio</button>}
    </BottomSheet>
  );
}

/** Cierre: una sola pregunta. El resto lo sabe la sesión. */
function CloseForm(props: { session: Started; done: number; elapsed: number; onResult: (r: Closed) => void }) {
  const close = useMutation({
    mutationFn: (difficulty: "easy" | "adequate" | "hard" | null) => api<Closed>(`/sessions/${props.session.id}/close`, { method: "POST", body: {
      durationSeconds: props.elapsed, exercisesCompleted: props.done, ...(difficulty ? { difficulty } : {}) } }),
    onSuccess: props.onResult,
  });
  return (
    <main className="shell" aria-labelledby="t-cierre">
      <h1 id="t-cierre" ref={(el) => el?.focus()} tabIndex={-1}>¿Cómo se sintió?</h1>
      {props.done === 0 && <p className="hint">No registraste ejercicios: se guarda como no realizada y no pasa nada.</p>}
      <div className="sheet-options" role="group" aria-label="¿Cómo se sintió la sesión?">
        {([["easy", "Fácil"], ["adequate", "Adecuada"], ["hard", "Difícil"]] as const).map(([k, l]) => (
          <button key={k} type="button" className="sheet-option" disabled={close.isPending} onClick={() => close.mutate(k)}><strong>{l}</strong></button>
        ))}
      </div>
      <button type="button" className="link-btn block" disabled={close.isPending} onClick={() => close.mutate(null)}>{close.isPending ? "Guardando…" : "Prefiero no decirlo"}</button>
      {close.isError && <ErrorBox error={close.error} onRetry={() => close.mutate(null)} />}
    </main>
  );
}
