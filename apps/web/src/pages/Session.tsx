import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { byId } from "@ahu/content";
import { api, type PlannedEx, type SessionRow } from "../api";
import { useCurrentSession } from "../hooks";
import { doseText, restText, stageText } from "../copy";
import { HelpResources } from "../components";
import { Choice, ErrorBox, Loading } from "../ui";
import { InstallInvite } from "../pwa/InstallUI";
import { DISCLAIMER, HELP_RESOURCES } from "@ahu/content";

type Started = SessionRow & { replayed?: boolean; sets?: { exerciseId: string; setIndex: number }[] };
const fmt = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;

export default function SessionPage() {
  const qc = useQueryClient();
  const [session, setSession] = useState<Started | null>(null);
  const [idx, setIdx] = useState(0);
  const [done, setDone] = useState<Set<string>>(new Set());
  const [stopped, setStopped] = useState(false);
  const [closing, setClosing] = useState(false);
  const [result, setResult] = useState<(SessionRow & { followUp?: string | null }) | null>(null);
  const [elapsed, setElapsed] = useState(0);
  const [paused, setPaused] = useState(false);
  const [rest, setRest] = useState(0);

  // /sesion solo LEE la sesión abierta: crearla es cosa de «Empezar» o «Retomar» en Hoy (useStartSession).
  const cur = useCurrentSession();
  useEffect(() => {
    const s = cur.data;
    if (!s || session) return;
    setSession(s);
    // Recupera lo ya registrado si la sesión estaba abierta.
    setDone(new Set((s.sets ?? []).map((x) => x.exerciseId)));
    setElapsed(Math.max(0, Math.round((Date.now() - new Date(s.startedAt).getTime()) / 1000)));
  }, [cur.data, session]);

  useEffect(() => {
    const t = setInterval(() => { if (!paused && session && !result && !stopped) setElapsed((e) => e + 1); setRest((r) => (r > 0 ? r - 1 : 0)); }, 1000);
    return () => clearInterval(t);
  }, [paused, session, result, stopped]);

  const exercises = session?.snapshot.exercises ?? [];
  const ex = exercises[idx];

  if (cur.isLoading) return <main className="shell"><Loading what="Preparando tu sesión" /></main>;
  if (cur.isError) return <main className="shell"><ErrorBox error={cur.error} onRetry={() => cur.refetch()} /></main>;
  if (!session && !cur.data) {
    return <main className="shell" data-testid="sin-sesion"><h1>Empieza desde Hoy</h1><p>Tu sesión se arma cuando tocas «Empezar» en Hoy.</p><Link className="btn primary" to="/">Ir a Hoy</Link></main>;
  }
  if (!session) return null;

  if (result) {
    const trained = result.status === "completed" || result.status === "partial";
    const label = result.status === "completed" ? "¡Entreno hecho!" : result.status === "partial" ? "Entreno parcial: cuenta igual" : "Sesión sin ejercicios registrados";
    return (
      <main className="shell session-end" aria-labelledby="t-fin">
        {trained && <div className="stone-big" aria-hidden="true"><svg width="72" height="72" viewBox="0 0 28 28" focusable="false"><circle cx="14" cy="14" r="12" fill="var(--selva)" /><path d="M8.5 14.5l3.8 3.8 7.2-7.6" fill="none" stroke="var(--papel)" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" /></svg></div>}
        {trained && <p className="label">¡Ahú!</p>}
        <h1 id="t-fin" ref={(el) => el?.focus()} tabIndex={-1}>{label}</h1>
        {trained && <p><strong>Una piedra más en tu base.</strong></p>}
        <p>{result.status === "not_done" ? "No pasa nada: hoy no se pudo. Tu plan sigue igual y no hay nada que compensar." : "Cuenta como día cumplido. Lo que registraste nos sirve para ajustar con datos, no con suposiciones."}</p>
        {result.followUp === "REVIEW_DISCOMFORT" && <div className="status" role="status">Anotamos que sentiste una molestia. Si se repite o te preocupa, consúltalo con un profesional antes de seguir con ese ejercicio.</div>}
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

  if (closing) return <CloseForm session={session} exercises={exercises} done={done} elapsed={elapsed} onResult={setResult} />;
  if (!ex) return <main className="shell"><p>Esta sesión no tiene ejercicios.</p></main>;

  const last = idx >= exercises.length - 1;
  const exDone = done.has(ex.id);
  const progress = Math.round(((idx + (exDone ? 1 : 0)) / exercises.length) * 100);
  return (
    <main className="shell session" aria-labelledby="exname">
      <div className="session-top">
        <p className="label" style={{ margin: 0 }}>Ejercicio {idx + 1} de {exercises.length}</p>
        <span className="mono" aria-label="Tiempo de sesión">{fmt(elapsed)}</span>
        <button type="button" className="link-btn" onClick={() => setPaused((p) => !p)} aria-pressed={paused}>{paused ? "Reanudar" : "Pausa"}</button>
      </div>
      <div className="bar" role="progressbar" aria-label="Avance de la sesión" aria-valuemin={0} aria-valuemax={100} aria-valuenow={progress}><i style={{ width: `${progress}%` }} /></div>
      <ExerciseCard key={ex.id} ex={ex} sessionId={session.id} done={exDone} rest={rest} initialSets={(session.sets ?? []).filter((x) => x.exerciseId === ex.id).map((x) => x.setIndex)}
        onRest={(s) => setRest(s)} onDone={() => setDone((d) => new Set(d).add(ex.id))} onStop={() => setStopped(true)} />
      <div className="session-nav">
        {last
          ? <button type="button" className={`btn ${exDone ? "primary" : "select"} big`} onClick={() => setClosing(true)}>Terminar sesión</button>
          : <button type="button" className={`btn ${exDone ? "primary" : "select"} big`} onClick={() => setIdx(idx + 1)}>Siguiente ejercicio</button>}
        <div className="row" style={{ justifyContent: "space-between" }}>
          <button type="button" className="link-btn" disabled={idx === 0} onClick={() => setIdx(idx - 1)}>Anterior</button>
          {!last && <button type="button" className="link-btn" onClick={() => setClosing(true)}>Terminar aquí</button>}
        </div>
      </div>
    </main>
  );
}

function ExerciseCard(props: { ex: PlannedEx; sessionId: string; done: boolean; rest: number; initialSets: number[]; onRest: (s: number) => void; onDone: () => void; onStop: () => void }) {
  const { ex } = props;
  const card = byId(ex.id);
  const sets = ex.dose.sets;
  const [saved, setSaved] = useState<Record<number, boolean>>(() => Object.fromEntries(props.initialSets.map((i) => [i, true])));
  const [note, setNote] = useState({ reps: "", load: "", unit: "per_dumbbell", margin: false, control: false });
  const next = Array.from({ length: sets }, (_, i) => i).find((i) => !saved[i]);
  const allDone = next === undefined;

  const [tipsOff, setTipsOff] = useState(() => { try { return localStorage.getItem("ahu.restTips") === "off"; } catch { return false; } });
  const [tipIdx, setTipIdx] = useState(() => Math.floor(Math.random() * 3));
  const [confirmed, setConfirmed] = useState<Set<string>>(new Set());
  const confirmMove = useMutation({
    mutationFn: (id: string) => api("/movements/confirm", { method: "POST", body: { id } }),
    onSuccess: (_r, id) => setConfirmed((c) => new Set(c).add(id)),
  });
  const saveSet = useMutation({
    mutationFn: ({ i, symptom }: { i: number; symptom?: boolean }) => {
      const x = note;
      const hasLoad = x.load !== "";
      return api<{ stop: boolean }>(`/sessions/${props.sessionId}/sets`, { method: "PUT", body: {
        exerciseId: ex.id, setIndex: i, reps: x.reps === "" ? null : Number(x.reps),
        load: hasLoad ? Number(x.load) : null, unit: hasLoad ? x.unit : null,
        effortMargin: x.margin ? true : null, controlOk: x.control ? true : null, symptom: symptom ?? false,
      } });
    },
    onSuccess: (r, { i, symptom }) => {
      if (r.stop || symptom) { props.onStop(); return; }
      setSaved((s) => ({ ...s, [i]: true })); props.onDone(); props.onRest(ex.restSeconds[0]);
      setNote({ reps: "", load: note.load, unit: note.unit, margin: false, control: false }); // la carga se recuerda para la serie siguiente
    },
  });

  return (
    <section className="card exercise" aria-labelledby="exname">
      <h1 id="exname" ref={(el) => el?.focus()} tabIndex={-1} style={{ fontSize: 28, outline: "none" }}>{ex.name}</h1>
      <div className="dose">{doseText(ex.dose)} · {stageText(ex.stage)}</div>
      <p style={{ marginTop: 10 }}>{card?.instruction}</p>
      <p className="hint">Termina cada serie con margen: deberías poder hacer varias repeticiones más. {restText(ex.restSeconds)}.</p>
      {ex.targetLoad && <p className="hint">Carga acordada: {ex.targetLoad.load}.</p>}

      <div className="set-dots" role="group" aria-label="Series">
        {Array.from({ length: sets }, (_, i) => (
          <button key={i} type="button" className={`set-dot${saved[i] ? " on" : ""}`} aria-pressed={!!saved[i]} aria-label={`Serie ${i + 1} de ${sets}${saved[i] ? ", hecha" : ""}`}
            disabled={saveSet.isPending || !!saved[i]} onClick={() => saveSet.mutate({ i })}>
            <span aria-hidden="true">{saved[i] ? "✓" : i + 1}</span>
          </button>
        ))}
      </div>
      <p className="hint" role="status" aria-live="polite">{allDone ? "Ejercicio hecho ✓" : `Toca el círculo cuando termines la serie ${next! + 1}.`}</p>

      {!allDone && (
        <details className="note">
          <summary>Anotar repeticiones y carga (opcional)</summary>
          <div className="row">
            <label style={{ flex: 1 }}>Repeticiones<input type="number" inputMode="numeric" min={0} value={note.reps} onChange={(e) => setNote({ ...note, reps: e.target.value })} /></label>
            <label style={{ flex: 1 }}>Carga<input type="number" inputMode="decimal" min={0} step="0.5" value={note.load} onChange={(e) => setNote({ ...note, load: e.target.value })} /></label>
          </div>
          {note.load !== "" && (
            <label>La carga es…<select value={note.unit} onChange={(e) => setNote({ ...note, unit: e.target.value })}>
              <option value="per_dumbbell">por mancuerna</option><option value="total">total</option><option value="machine_selector">selector de máquina</option>
            </select></label>
          )}
          <Choice type="checkbox" name="m" checked={note.margin} onChange={(v) => setNote({ ...note, margin: v })}>Me quedó margen (podía hacer más)</Choice>
          <Choice type="checkbox" name="c" checked={note.control} onChange={(v) => setNote({ ...note, control: v })}>Lo hice con control</Choice>
        </details>
      )}

      {props.rest > 0 && (
        <div className="rest-panel" data-testid="descanso">
          <p className="label">Descansa</p>
          <p role="timer" className="timer" aria-label="Descanso">{fmt(props.rest)}</p>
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
        <button type="button" className="btn ghost" data-testid="algo-me-duele" onClick={() => saveSet.mutate({ i: next ?? 0, symptom: true })}>Algo me duele</button>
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

function CloseForm(props: { session: Started; exercises: PlannedEx[]; done: Set<string>; elapsed: number; onResult: (r: SessionRow & { followUp?: string | null }) => void }) {
  const [doneIds, setDoneIds] = useState<Set<string>>(new Set(props.done));
  const [effort, setEffort] = useState("");
  const [difficulty, setDifficulty] = useState("");
  const [discomfort, setDiscomfort] = useState(false);
  const key = useMemo(() => props.session.id, [props.session.id]);
  const close = useMutation({
    mutationFn: () => api<SessionRow & { followUp?: string | null }>(`/sessions/${key}/close`, { method: "POST", body: {
      durationSeconds: props.elapsed, exercisesCompleted: doneIds.size,
      ...(effort ? { effort: Number(effort) } : {}), ...(difficulty ? { difficulty } : {}), discomfort } }),
    onSuccess: props.onResult,
  });
  return (
    <main className="shell">
      <h1>¿Cómo te fue?</h1>
      <fieldset>
        <legend>¿Qué ejercicios hiciste?</legend>
        {props.exercises.map((e) => (
          <Choice key={e.id} type="checkbox" name={`d-${e.id}`} checked={doneIds.has(e.id)} onChange={(on) => setDoneIds((s) => { const n = new Set(s); if (on) n.add(e.id); else n.delete(e.id); return n; })}>{e.name}</Choice>
        ))}
        <p className="hint">Si no hiciste ninguno, se guarda como no realizada y no pasa nada.</p>
      </fieldset>
      <label>Esfuerzo percibido (1 a 10)<select value={effort} onChange={(e) => setEffort(e.target.value)}>
        <option value="">Prefiero no decirlo</option>{Array.from({ length: 10 }, (_, i) => <option key={i} value={i + 1}>{i + 1}</option>)}</select></label>
      <fieldset style={{ marginTop: 14 }}>
        <legend>La dificultad fue…</legend>
        {([["easy", "Fácil"], ["adequate", "Adecuada"], ["hard", "Difícil"]] as const).map(([k, l]) => <Choice key={k} type="radio" name="diff" checked={difficulty === k} onChange={() => setDifficulty(k)}>{l}</Choice>)}
      </fieldset>
      <Choice type="checkbox" name="disc" checked={discomfort} onChange={setDiscomfort}>Sentí dolor o una molestia</Choice>
      {close.isError && <ErrorBox error={close.error} onRetry={() => close.mutate()} />}
      <button className="btn primary" disabled={close.isPending} onClick={() => close.mutate()}>{close.isPending ? "Guardando…" : "Guardar y cerrar"}</button>
    </main>
  );
}
