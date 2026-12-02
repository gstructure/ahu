import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { byId } from "@ahu/content";
import { api, type PlannedEx, type SessionRow } from "../api";
import { doseText, restText, stageText } from "../copy";
import { HelpResources } from "../components";
import { Choice, ErrorBox, Loading } from "../ui";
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

  const start = useMutation({
    mutationFn: () => api<Started>("/sessions", { method: "POST", body: (() => { const q = new URLSearchParams(window.location.hash.split("?")[1] ?? window.location.search); return { minimal: q.get("min") === "1", home: q.get("casa") === "1" }; })() }),
    onSuccess: (s) => {
      setSession(s);
      // Recupera lo ya registrado si la sesión estaba abierta.
      setDone(new Set((s.sets ?? []).map((x) => x.exerciseId)));
      setElapsed(Math.max(0, Math.round((Date.now() - new Date(s.startedAt).getTime()) / 1000)));
    },
  });
  // Iniciar es idempotente en el servidor: montar dos veces (modo estricto) devuelve la misma sesión.
  useEffect(() => { start.mutate(); }, []); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    const t = setInterval(() => { if (!paused && session && !result && !stopped) setElapsed((e) => e + 1); setRest((r) => (r > 0 ? r - 1 : 0)); }, 1000);
    return () => clearInterval(t);
  }, [paused, session, result, stopped]);

  const exercises = session?.snapshot.exercises ?? [];
  const ex = exercises[idx];

  if (start.isPending || (!session && !start.isError)) return <main className="shell"><Loading what="Preparando tu sesión" /></main>;
  if (start.isError) {
    const code = (start.error as { code?: string }).code;
    return <main className="shell">{code === "NO_ACCEPTED_PLAN"
      ? <><h1>Primero, acepta tu plan</h1><Link className="btn primary" to="/">Volver a Hoy</Link></>
      : <ErrorBox error={start.error} onRetry={() => start.mutate()} />}</main>;
  }
  if (!session) return null;

  if (result) {
    const label = result.status === "completed" ? "Sesión completa" : result.status === "partial" ? "Sesión parcial" : "Sesión sin ejercicios registrados";
    return (
      <main className="shell">
        {(result.status === "completed" || result.status === "partial") && <p className="label">¡Ahú!</p>}
        <h1>{label}</h1>
        <p>{result.status === "not_done" ? "No pasa nada: hoy no se pudo. Tu plan sigue igual y no hay nada que compensar." : "Cuenta como día cumplido. Lo que registraste nos sirve para ajustar con datos, no con suposiciones."}</p>
        {result.followUp === "REVIEW_DISCOMFORT" && <div className="status" role="status">Anotamos que sentiste una molestia. Si se repite o te preocupa, consúltalo con un profesional antes de seguir con ese ejercicio.</div>}
        <Link className="btn primary" to="/" onClick={() => { qc.invalidateQueries(); }}>Volver a Hoy</Link>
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

  return (
    <main className="shell">
      <p className="label">Sesión {session.letter} · ejercicio {idx + 1} de {exercises.length}</p>
      <div className="row" style={{ justifyContent: "space-between", alignItems: "center" }}>
        <span className="mono" aria-label="Tiempo de sesión">{fmt(elapsed)}</span>
        <button className="btn ghost" onClick={() => setPaused((p) => !p)} aria-pressed={paused}>{paused ? "Reanudar" : "Pausa"}</button>
      </div>
      <ExerciseCard key={ex.id} ex={ex} sessionId={session.id} done={done.has(ex.id)} rest={rest}
        onRest={(s) => setRest(s)} onDone={() => setDone((d) => new Set(d).add(ex.id))} onStop={() => setStopped(true)} />
      <div className="row">
        <button className="btn ghost" disabled={idx === 0} onClick={() => setIdx(idx - 1)}>Anterior</button>
        {idx < exercises.length - 1
          ? <button className="btn select" onClick={() => setIdx(idx + 1)}>Siguiente ejercicio</button>
          : <button className="btn primary" onClick={() => setClosing(true)}>Terminar sesión</button>}
      </div>
      {idx < exercises.length - 1 && <p style={{ marginTop: 12 }}><button className="btn ghost" onClick={() => setClosing(true)}>Terminar aquí</button></p>}
    </main>
  );
}

function ExerciseCard(props: { ex: PlannedEx; sessionId: string; done: boolean; rest: number; onRest: (s: number) => void; onDone: () => void; onStop: () => void }) {
  const { ex } = props;
  const card = byId(ex.id);
  const [saved, setSaved] = useState<Record<number, boolean>>({});
  const [form, setForm] = useState<Record<number, { reps: string; load: string; unit: string; margin: boolean; control: boolean }>>({});
  const f = (i: number) => form[i] ?? { reps: "", load: "", unit: "per_dumbbell", margin: false, control: false };
  const patch = (i: number, p: Partial<ReturnType<typeof f>>) => setForm((o) => ({ ...o, [i]: { ...f(i), ...p } }));

  const [tipsOff, setTipsOff] = useState(() => { try { return localStorage.getItem("ahu.restTips") === "off"; } catch { return false; } });
  const [tipIdx, setTipIdx] = useState(() => Math.floor(Math.random() * 3));
  const [confirmed, setConfirmed] = useState<Set<string>>(new Set());
  const confirmMove = useMutation({
    mutationFn: (id: string) => api("/movements/confirm", { method: "POST", body: { id } }),
    onSuccess: (_r, id) => setConfirmed((c) => new Set(c).add(id)),
  });
  const saveSet = useMutation({
    mutationFn: ({ i, symptom }: { i: number; symptom?: boolean }) => {
      const x = f(i);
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
    },
  });

  return (
    <section className="card" aria-labelledby="exname">
      <h1 id="exname" style={{ fontSize: 28 }}>{ex.name}</h1>
      <div className="dose">{doseText(ex.dose)} · {stageText(ex.stage)}</div>
      <p style={{ marginTop: 10 }}>{card?.instruction}</p>
      <p className="hint">Termina cada serie con margen: deberías poder hacer varias repeticiones más. {restText(ex.restSeconds)}.</p>
      {ex.targetLoad && <p className="hint">Carga acordada: {ex.targetLoad.load}.</p>}
      {Array.from({ length: ex.dose.sets }, (_, i) => (
        <fieldset key={i} aria-label={`Serie ${i + 1}`} style={{ borderTop: "1px solid var(--linea)", paddingTop: 12 }}>
          <legend>Serie {i + 1} <span className="hint">(el registro es opcional)</span></legend>
          <div className="row">
            <label style={{ flex: 1 }}>Repeticiones<input type="number" inputMode="numeric" min={0} value={f(i).reps} onChange={(e) => patch(i, { reps: e.target.value })} /></label>
            <label style={{ flex: 1 }}>Carga<input type="number" inputMode="decimal" min={0} step="0.5" value={f(i).load} onChange={(e) => patch(i, { load: e.target.value })} /></label>
          </div>
          {f(i).load !== "" && (
            <label>La carga es…<select value={f(i).unit} onChange={(e) => patch(i, { unit: e.target.value })}>
              <option value="per_dumbbell">por mancuerna</option><option value="total">total</option><option value="machine_selector">selector de máquina</option>
            </select></label>
          )}
          <Choice type="checkbox" name={`m${i}`} checked={f(i).margin} onChange={(v) => patch(i, { margin: v })}>Me quedó margen (podía hacer más)</Choice>
          <Choice type="checkbox" name={`c${i}`} checked={f(i).control} onChange={(v) => patch(i, { control: v })}>Lo hice con control</Choice>
          <button className="btn select" disabled={saveSet.isPending} onClick={() => saveSet.mutate({ i })}>{saved[i] ? "Serie guardada ✓" : "Guardar serie"}</button>
        </fieldset>
      ))}
      <div className="row">
        <button className="btn ghost" onClick={() => { props.onDone(); }} aria-pressed={props.done}>{props.done ? "Ejercicio hecho ✓" : "Marcar como hecho"}</button>
        <button className="btn ghost" onClick={() => saveSet.mutate({ i: 0, symptom: true })}>Siento dolor o molestia</button>
        <Link className="btn ghost" to="/coach?desde=sesion">Hablar con mi coach</Link>
        {ex.upgradeTo && !confirmed.has(ex.upgradeTo) && (
          <button className="btn ghost" onClick={() => confirmMove.mutate(ex.upgradeTo!)} disabled={confirmMove.isPending}>Ya las hago sin asistencia</button>
        )}
        {ex.upgradeTo && confirmed.has(ex.upgradeTo) && <p className="hint" role="status">Listo: desde la próxima sesión las hacemos sin asistencia.</p>}
      </div>
      {props.rest > 0 && <p role="timer" className="timer" aria-label="Descanso">{fmt(props.rest)}</p>}
      {props.rest > 0 && card && card.restTips.length > 0 && !tipsOff && (
        <aside className="card soft" aria-label="Dato del ejercicio" data-testid="rest-tip">
          <p className="label">Mientras descansas</p>
          <p style={{ margin: 0 }}>{card.restTips[tipIdx % card.restTips.length]}</p>
          <div className="row" style={{ marginTop: 8 }}>
            <button className="btn ghost" onClick={() => setTipIdx((i) => i + 1)}>Otro dato</button>
            <button className="btn ghost" onClick={() => { try { localStorage.setItem("ahu.restTips", "off"); } catch { /* sin almacenamiento */ } setTipsOff(true); }}>Ocultar datos</button>
          </div>
        </aside>
      )}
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
