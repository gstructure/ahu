import { useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { onboardingComplete, safetyAnswered } from "@ahu/engine";
import type { Assessment, PriorFailureReason } from "@ahu/shared";
import { api, newKey, trackEvent, type Plan } from "../api";
import { Logotipo } from "../brand";
import { CONSENT_TEXT, MISSING_LABELS, doseText, heldNotice, reasonText } from "../copy";
import { useAssessment, useKnowledge, usePlan, useSaveAssessment } from "../hooks";
import { KnowledgeCard } from "./Aprender";
import { Loader, LoaderSteps } from "../loader";
import { BASE_STAGE, LUGAR, PRIVACY_FULL, creenciasLine, historiaCard, semanaCard } from "../onboarding-copy";
import { Choice, ErrorBox } from "../ui";
import { HelpResources } from "../components";
import { DISCLAIMER, resourcesFor } from "@ahu/content";

type Step = "bienvenida" | "cuentame" | "historia" | "contexto" | "semana" | "antes" | "cargando" | "plan";
const BAR: Step[] = ["cuentame", "historia", "contexto", "semana", "antes", "plan"]; // barra de 6 segmentos (Apéndice A)

function Bar({ step }: { step: Step }) {
  const i = BAR.indexOf(step);
  return <div className="progress" role="img" aria-label={`Paso ${i + 1} de ${BAR.length}`}>{BAR.map((s, k) => <i key={s} className={k <= i ? "on" : ""} />)}</div>;
}
const CoachCard = ({ text }: { text: string | null }) => (text ? <div className="card clay" role="note" data-testid="coach-card"><p className="label">Tu coach</p><p style={{ margin: 0 }}>{text}</p></div> : null);
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

/** A qué paso volver si la persona recarga o regresa: el primero con respuestas pendientes (los borradores se guardan en cada paso). */
function resume(v: Partial<Assessment>, plan: Plan | null | undefined): Step {
  if (!v.name || !v.sex || !v.ageYears) return "cuentame";
  if (!v.priorAttempts) return "historia";
  if (!v.experienceLevel || !v.place || !v.whoCooks) return "contexto";
  if (!v.daysPerWeek || !v.minutes) return "semana";
  if (!safetyAnswered(v)) return "antes";
  return plan ? "plan" : "cargando";
}

export default function Onboarding() {
  const { data, isLoading, error, refetch } = useAssessment();
  const planQ = usePlan();
  const save = useSaveAssessment();
  const nav = useNavigate(); const qc = useQueryClient();
  const [step, setStep] = useState<Step | null>(null);
  const [draft, setDraft] = useState<Partial<Assessment>>({});
  const [extra, setExtra] = useState<{ weight: string; waist: string; height: string }>({ weight: "", waist: "", height: "" });
  const started = useRef(false);

  useEffect(() => {
    if (started.current || isLoading || planQ.isLoading || !data) return;
    started.current = true;
    const v = data.data as Partial<Assessment>;
    // La Bienvenida abre el recorrido de quien llega por primera vez (sin nombre guardado).
    setStep(!v.name ? "bienvenida" : resume(v, planQ.data && planQ.data.status !== "superseded" ? planQ.data : null));
  }, [data, isLoading, planQ.isLoading, planQ.data]);

  if (error) return <main className="shell"><ErrorBox error={error} onRetry={() => refetch()} /></main>;
  if (!step || !data) return <Loader size="screen" label="Preparando" />;
  const v: Partial<Assessment> = { ...(data.data as Partial<Assessment>), ...draft };
  const set = (p: Partial<Assessment>) => setDraft((d) => ({ ...d, ...p }));
  const go = (s: Step) => { window.scrollTo?.(0, 0); setStep(s); };
  async function next(patch: Partial<Assessment>, to: Step) {
    try {
      await save.mutateAsync(patch); setDraft({});
      if (step === "cuentame" || step === "historia" || step === "contexto" || step === "semana") trackEvent({ name: "onboarding_step_completed", step });
      go(to);
    } catch { /* ErrorBox */ }
  }
  const pend = save.isPending;
  const person = { sex: v.sex ?? null, name: v.name ?? null };
  const nameOk = !!v.name && v.name.trim().length > 0;
  const ageOk = typeof v.ageYears === "number" && v.ageYears >= 18 && v.ageYears <= 100;
  const Btn = ({ children, ...p }: { children: React.ReactNode; onClick: () => void; disabled?: boolean }) =>
    <button className="btn primary" onClick={p.onClick} disabled={p.disabled || pend}>{pend ? <Loader size="inline" label="Guardando" /> : children}</button>;

  if (step === "bienvenida") {
    return (
      <main className="shell" aria-labelledby="t-bv">
        <div className="row" style={{ justifyContent: "space-between", alignItems: "center" }}><Logotipo on="papel" height={26} /><span className="label">DE MOAI</span></div>
        <div className="welcome-art" aria-hidden="true"><Loader size="screen" label="" /></div>
        <h1 id="t-bv">Tu base. Todos los días.</h1>
        <p>Los moai de Rapa Nui se sostienen sobre una plataforma de piedra: el ahu. Ahú es eso para ti, la base que te sostiene mientras cambias.</p>
        <p>Entrenamiento a tu medida, comida de aquí y un coach para los días difíciles. Sin culpa. Con plan.</p>
        <button className="btn primary" onClick={() => go("cuentame")}>Empecemos</button>
      </main>
    );
  }

  if (step === "cuentame") {
    return (
      <main className="shell" aria-labelledby="t-c">
        <Bar step={step} />
        <p className="label">Tu coach</p>
        <h1 id="t-c">Hola. Antes de armar nada, quiero conocerte.</h1>
        <p>Son seis pasos cortos. Lo que me cuentes cambia tu plan.</p>
        <div className="field"><label htmlFor="ob-name">¿Cómo te llamas?</label>
          <input id="ob-name" autoComplete="given-name" maxLength={40} value={v.name ?? ""} onChange={(e) => set({ name: e.target.value })} style={{ width: "100%", minHeight: 48, padding: "0 12px", borderRadius: 12, border: "2px solid var(--linea)", font: "inherit" }} /></div>
        <fieldset><legend>Sexo</legend>
          <div className="row">
            <Choice type="radio" name="sex" checked={v.sex === "female"} onChange={() => set({ sex: "female" })}>Mujer</Choice>
            <Choice type="radio" name="sex" checked={v.sex === "male"} onChange={() => set({ sex: "male" })}>Hombre</Choice>
          </div></fieldset>
        <div className="field"><label htmlFor="age">¿Qué edad tienes?</label>
          <input id="age" type="number" inputMode="numeric" min={0} max={120} value={v.ageYears ?? ""} onChange={(e) => set(e.target.value === "" ? { ageYears: undefined } : { ageYears: Number(e.target.value) })} /></div>
        {typeof v.ageYears === "number" && v.ageYears < 18 && <div className="status" role="status">Ahú, por ahora, es solo para personas adultas. Gracias por tu interés; vuelve cuando cumplas 18.</div>}
        <details className="panel"><summary>Leer el aviso de privacidad</summary>{PRIVACY_FULL.map((t) => <p key={t}>{t}</p>)}</details>
        <Btn disabled={!nameOk || !v.sex || !ageOk} onClick={() => next({ name: v.name!.trim(), sex: v.sex!, ageYears: v.ageYears! }, "historia")}>Seguir</Btn>
        {save.isError && <ErrorBox error={save.error} />}
      </main>
    );
  }

  if (step === "historia") {
    const reasons = v.priorFailureReasons ?? [];
    const tried = v.triedMethods ?? []; const heard = v.heardBad ?? [];
    const toggleIn = <T,>(list: readonly T[], x: T): T[] => (list.includes(x) ? list.filter((y) => y !== x) : [...list, x]);
    const METHODS: [NonNullable<Assessment["triedMethods"]>[number], string][] = [["calorias", "Contar calorías"], ["keto", "Keto"], ["ayuno", "Ayuno"], ["batidos", "Batidos"], ["rutinas_internet", "Rutinas de internet"], ["gimnasio_solo", "Gimnasio por mi cuenta"], ["nada", "Nada todavía"]];
    const BELIEFS: [NonNullable<Assessment["heardBad"]>[number], string][] = [["arroz", "El arroz"], ["fruta", "La fruta"], ["papa", "La papa"], ["pan", "El pan"], ["noche", "Comer de noche"], ["nada", "Nada"]];
    const toggle = (r: PriorFailureReason) => set({ priorFailureReasons: reasons.includes(r) ? reasons.filter((x) => x !== r) : [...reasons, r] });
    const REASONS: [PriorFailureReason, string][] = [["no_time", "Me quedé sin tiempo"], ["too_strict", "Era muy estricto"], ["bored", "Me aburrí"], ["injured", "Me lesioné"], ["no_results", "No vi resultados"], ["other", "Otra cosa"]];
    return (
      <main className="shell" aria-labelledby="t-h">
        <Bar step={step} />
        <h1 id="t-h">Mucho gusto, {v.name}. ¿Ya intentaste antes?</h1>
        <fieldset><legend className="sr">¿Ya intentaste antes?</legend>
          <Choice type="radio" name="att" checked={v.priorAttempts === "many"} onChange={() => set({ priorAttempts: "many" })}>Sí, varias veces</Choice>
          <Choice type="radio" name="att" checked={v.priorAttempts === "once"} onChange={() => set({ priorAttempts: "once" })}>Una vez</Choice>
          <Choice type="radio" name="att" checked={v.priorAttempts === "first_time"} onChange={() => set({ priorAttempts: "first_time", priorFailureReasons: [] })}>Es mi primera vez</Choice>
        </fieldset>
        {(v.priorAttempts === "many" || v.priorAttempts === "once") && (
          <fieldset><legend>¿Qué pasó la última vez? Elige las que apliquen</legend>
            {REASONS.map(([k, l]) => <Choice key={k} type="checkbox" name="why" checked={reasons.includes(k)} onChange={() => toggle(k)}>{l}</Choice>)}
          </fieldset>
        )}
        <CoachCard text={[historiaCard(v.priorAttempts, reasons, v.place !== "home_none"), creenciasLine(v.heardBad)].filter(Boolean).join(" ") || null} />
        {v.priorAttempts && v.priorAttempts !== "first_time" && (
          <fieldset><legend>¿Qué probaste antes?</legend>
            {METHODS.map(([k, l]) => <Choice key={k} type="checkbox" name="met" checked={tried.includes(k)} onChange={() => set({ triedMethods: k === "nada" ? (tried.includes("nada") ? [] : ["nada"]) : toggleIn(tried.filter((x) => x !== "nada"), k) })}>{l}</Choice>)}
          </fieldset>
        )}
        {v.priorAttempts && (
          <fieldset><legend>¿Qué has escuchado que es malo?</legend>
            {BELIEFS.map(([k, l]) => <Choice key={k} type="checkbox" name="bad" checked={heard.includes(k)} onChange={() => set({ heardBad: k === "nada" ? (heard.includes("nada") ? [] : ["nada"]) : toggleIn(heard.filter((x) => x !== "nada"), k) })}>{l}</Choice>)}
          </fieldset>
        )}
        <Btn disabled={!v.priorAttempts} onClick={async () => {
          const cards = heard.filter((x): x is Exclude<typeof x, "nada"> => x !== "nada");
          if (cards.length) await api("/knowledge/beliefs", { method: "POST", body: { heard: cards } }).catch(() => undefined); // las creencias quedan en el mapa para que el coach las retome
          await next({ priorAttempts: v.priorAttempts!, priorFailureReasons: v.priorAttempts === "first_time" ? [] : reasons, triedMethods: v.priorAttempts === "first_time" ? [] : tried, heardBad: heard }, "contexto");
        }}>Seguir</Btn>
        {save.isError && <ErrorBox error={save.error} />}
      </main>
    );
  }

  if (step === "contexto") {
    const LEVELS: [NonNullable<Assessment["experienceLevel"]>, string][] = [["never", "Nunca he entrenado fuerza"], ["returning", "Estoy volviendo después de una pausa"], ["active_lt6m", "Entreno ahora, menos de 6 meses seguidos"], ["active_6m_plus", "Llevo 6 meses o más sin parar"]];
    return (
      <main className="shell" aria-labelledby="t-x">
        <Bar step={step} />
        <h1 id="t-x">¿Dónde estás hoy con el entrenamiento?</h1>
        <fieldset><legend className="sr">Tu experiencia</legend>
          {LEVELS.map(([k, l]) => <Choice key={k} type="radio" name="lvl" checked={v.experienceLevel === k} onChange={() => set({ experienceLevel: k })}>{l}</Choice>)}
        </fieldset>
        <fieldset><legend>¿Dónde entrenas?</legend>
          <Choice type="radio" name="place" checked={v.place === "gym"} onChange={() => set({ place: "gym" })}>Gimnasio</Choice>
          <Choice type="radio" name="place" checked={v.place === "home_dumbbells"} onChange={() => set({ place: "home_dumbbells" })}>Casa con pesas</Choice>
          <Choice type="radio" name="place" checked={v.place === "home_none"} onChange={() => set({ place: "home_none" })}>Casa sin equipo</Choice>
        </fieldset>
        <fieldset><legend>¿Quién cocina en tu casa?</legend>
          {([["me", "Yo"], ["other", "Otra persona"], ["shared", "Compartido"], ["buy_out", "Compro fuera"]] as const).map(([k, l]) => <Choice key={k} type="radio" name="cooks" checked={v.whoCooks === k} onChange={() => set({ whoCooks: k })}>{l}</Choice>)}
        </fieldset>
        <Btn disabled={!v.experienceLevel || !v.place || !v.whoCooks} onClick={() => next({ experienceLevel: v.experienceLevel!, place: v.place!, whoCooks: v.whoCooks! }, "semana")}>Seguir</Btn>
        {save.isError && <ErrorBox error={save.error} />}
      </main>
    );
  }

  if (step === "semana") {
    return (
      <main className="shell" aria-labelledby="t-s">
        <Bar step={step} />
        <h1 id="t-s">¿Cuánto tiempo le das a esto?</h1>
        <p>Elige lo que de verdad cabe en tu semana. Si cambia, lo ajustamos el domingo.</p>
        <fieldset><legend>Días por semana</legend><div className="row">
          {([2, 3, 4] as const).map((d) => <label key={d} className="choice" style={{ flex: 1, justifyContent: "center" }}><input type="radio" name="days" checked={v.daysPerWeek === d} onChange={() => set({ daysPerWeek: d })} /><span className="big">{d}</span></label>)}
        </div></fieldset>
        <fieldset><legend>Minutos por sesión</legend><div className="row">
          {([20, 30, 45, 60] as const).map((m) => <label key={m} className="choice" style={{ flex: 1, justifyContent: "center" }}><input type="radio" name="mins" checked={v.minutes === m} onChange={() => set({ minutes: m })} /><span className="big">{m}</span></label>)}
        </div></fieldset>
        <CoachCard text={semanaCard(v.daysPerWeek, v.minutes)} />
        <Btn disabled={!v.daysPerWeek || !v.minutes} onClick={() => next({ daysPerWeek: v.daysPerWeek!, minutes: v.minutes! }, "antes")}>Seguir</Btn>
        {save.isError && <ErrorBox error={save.error} />}
      </main>
    );
  }

  if (step === "antes") {
    const female = v.sex === "female";
    const Q = ({ id, label, k }: { id: string; label: string; k: "concerningSymptoms" | "knownConditionOrProfessionalRestriction" | "currentPain" | "pregnancyOrPostpartum" }) => (
      <fieldset className="card"><legend className="sr">{label}</legend><p style={{ marginTop: 0 }}>{label}</p>
        <div className="row"><Choice type="radio" name={id} checked={v[k] === "yes"} onChange={() => set({ [k]: "yes" })}>Sí</Choice><Choice type="radio" name={id} checked={v[k] === "no"} onChange={() => set({ [k]: "no" })}>No</Choice></div></fieldset>
    );
    const num = (s: string) => { const n = Number(s.replace(",", ".")); return s.trim() && Number.isFinite(n) ? n : undefined; };
    return (
      <main className="shell" aria-labelledby="t-a">
        <Bar step={step} />
        <h1 id="t-a">Cuatro preguntas para cuidarte.</h1>
        <Q id="q1" k="concerningSymptoms" label="Con el esfuerzo, ¿has sentido molestia en el pecho, falta de aire inusual o mareo?" />
        <Q id="q2" k="knownConditionOrProfessionalRestriction" label="¿Tienes una condición del corazón, metabólica o renal, o una indicación profesional sobre cómo ejercitarte?" />
        <Q id="q3" k="currentPain" label="¿Tienes algún dolor o molestia en el cuerpo ahora mismo?" />
        {v.currentPain === "yes" && (
          <fieldset className="card" data-testid="dolor-detalle"><legend className="sr">Cuéntanos del dolor</legend>
            <p style={{ marginTop: 0 }}>Un dolor no siempre es una lesión. Cuéntanos un poco para armar tu plan con cuidado.</p>
            <div className="field"><label htmlFor="ob-pa">¿Dónde es?</label>
              <select id="ob-pa" value={v.painArea ?? ""} onChange={(e) => set({ painArea: (e.target.value || undefined) as Assessment["painArea"] })}>
                <option value="">Elige una zona</option>
                {PAIN_AREAS.map(([k, l]) => <option key={k} value={k}>{l}</option>)}
              </select></div>
            <p>¿Cómo lo sientes?</p>
            {PAIN_KINDS.map(([k, l]) => <div className="row" key={k}><Choice type="radio" name="painKind" checked={v.painKind === k} onChange={() => set({ painKind: k })}>{l}</Choice></div>)}
            <p className="hint">Si es una molestia muscular, armamos tu plan evitando esa zona. Si es otra cosa, te lo decimos con claridad y puedes hablarlo con el coach.</p>
          </fieldset>
        )}
        {female && <Q id="q4" k="pregnancyOrPostpartum" label="¿Estás embarazada o en posparto?" />}
        <h2>Tu punto de partida</h2>
        <p className="hint">Para ver tu camino. Puedes dejarlo para después.</p>
        <div className="grid2">
          <div className="field"><label htmlFor="ob-w">Peso (kg)</label><input id="ob-w" inputMode="decimal" value={extra.weight} onChange={(e) => setExtra((x) => ({ ...x, weight: e.target.value }))} autoComplete="off" /></div>
          <div className="field"><label htmlFor="ob-h">Estatura (cm)</label><input id="ob-h" inputMode="decimal" value={extra.height} onChange={(e) => setExtra((x) => ({ ...x, height: e.target.value }))} autoComplete="off" /></div>
          <div className="field"><label htmlFor="ob-c">Cintura (cm)</label><input id="ob-c" inputMode="decimal" value={extra.waist} onChange={(e) => setExtra((x) => ({ ...x, waist: e.target.value }))} autoComplete="off" /></div>
        </div>
        <Btn disabled={!safetyAnswered(v)} onClick={() => {
          const w = num(extra.weight), c = num(extra.waist), h = num(extra.height);
          setDraft((d) => ({ ...d, ...(w !== undefined ? { weightKg: w } : {}), ...(c !== undefined ? { waistCm: c } : {}), ...(h !== undefined && h >= 120 && h <= 220 ? { heightCm: h } : {}) }));
          trackEvent({ name: "onboarding_step_completed", step: "antes" });
          go("cargando");
        }}>Armar mi plan</Btn>
      </main>
    );
  }

  if (step === "cargando") {
    return <Preparing v={v} onDone={() => { setDraft({}); go("plan"); }} onBack={() => go("antes")} />;
  }

  // step === "plan"
  return <PlanScreen person={person} v={v} plan={planQ.data ?? null} onRedo={() => go("cuentame")} onGoHome={() => nav("/", { replace: true })} qc={qc} />;
}

const PAIN_AREAS: [NonNullable<Assessment["painArea"]>, string][] = [["foot_ankle", "Pie o tobillo"], ["knee", "Rodilla"], ["hip", "Cadera"], ["low_back", "Espalda baja"], ["neck_upper_back", "Cuello o espalda alta"], ["shoulder", "Hombro"], ["elbow_wrist", "Codo o muñeca"], ["other", "Otra zona"]];
const PAIN_KINDS: [NonNullable<Assessment["painKind"]>, string][] = [["soreness", "Es una molestia muscular o de cansancio, y mejora al moverme"], ["joint_or_sharp", "Es un dolor punzante, de articulación, con hinchazón o que empeora"], ["diagnosed", "Es una lesión que ya me diagnosticaron o me atendieron"]];

/** «Armando tu plan»: pasos REALES del servidor, nada de esperas inventadas (mínimo 900 ms para que se lea). */
function Preparing({ v, onDone, onBack }: { v: Partial<Assessment>; onDone: () => void; onBack: () => void }) {
  const qc = useQueryClient(); const save = useSaveAssessment();
  const [done, setDone] = useState([false, false, false]); const [fail, setFail] = useState<unknown>(null);
  const ran = useRef(false);
  useEffect(() => {
    if (ran.current) return; ran.current = true;
    const mark = (i: number) => setDone((d) => d.map((x, k) => (k === i ? true : x)));
    (async () => {
      const t0 = Date.now();
      try {
        await save.mutateAsync({ concerningSymptoms: v.concerningSymptoms!, knownConditionOrProfessionalRestriction: v.knownConditionOrProfessionalRestriction!, currentPain: v.currentPain!,
          ...(v.currentPain === "yes" ? { painKind: v.painKind!, ...(v.painArea ? { painArea: v.painArea } : {}) } : {}), ...(v.sex === "female" ? { pregnancyOrPostpartum: v.pregnancyOrPostpartum! } : {}), ...(v.weightKg !== undefined ? { weightKg: v.weightKg } : {}), ...(v.waistCm !== undefined ? { waistCm: v.waistCm } : {}), ...(v.heightCm !== undefined ? { heightCm: v.heightCm } : {}) });
        if (v.weightKg !== undefined || v.waistCm !== undefined) {
          await api("/body/baseline", { method: "PUT", body: { ...(v.weightKg !== undefined ? { weightKg: v.weightKg } : {}), ...(v.waistCm !== undefined ? { waistCm: v.waistCm } : {}) } }).catch(() => undefined); // opcional: nunca bloquea
        }
        mark(0);
        const plan = await api<Plan>("/plan/propose", { method: "POST" }); qc.setQueryData(["plan"], plan); mark(1);
        await qc.fetchQuery({ queryKey: ["plan"], queryFn: () => api<Plan | null>("/plan"), staleTime: 0 }); mark(2);
        await sleep(Math.max(0, 900 - (Date.now() - t0)));
        onDone();
      } catch (e) { setFail(e); }
    })();
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const lugar = LUGAR[v.place ?? ""] ?? "tu equipo";
  return (
    <main className="shell" aria-labelledby="t-p" data-testid="preparing">
      <div style={{ display: "flex", justifyContent: "center", padding: "8px 0" }}><Loader size="card" label="Armando tu plan" /></div>
      <h1 id="t-p">Armando tu plan, {v.name}</h1>
      <LoaderSteps steps={[{ label: "Revisando tus respuestas", done: done[0]! }, { label: `Eligiendo ejercicios para tu ${lugar}`, done: done[1]! }, { label: "Ordenando tu semana", done: done[2]! }]} />
      <p className="label">TU BASE SE ESTÁ ARMANDO</p>
      {fail !== null && <><ErrorBox error={fail} onRetry={onBack} /></>}
    </main>
  );
}

const WEEK = ["L", "M", "X", "J", "V", "S", "D"];
const WEEK_DAYS: Record<number, number[]> = { 2: [0, 3], 3: [0, 2, 4], 4: [0, 1, 3, 4] };

function PlanScreen({ person, v, plan, onRedo, onGoHome, qc }: { person: { sex: "female" | "male" | null; name: string | null }; v: Partial<Assessment>; plan: Plan | null; onRedo: () => void; onGoHome: () => void; qc: ReturnType<typeof useQueryClient> }) {
  const key = useRef(newKey()); const [consent, setConsent] = useState(false);
  useEffect(() => { if (plan?.status === "proposed") trackEvent({ name: "plan_viewed" }); }, [plan?.status]);
  const accept = useMutation({
    mutationFn: (p: Plan) => api<Plan>(`/plan/${p.id}/accept`, { method: "POST", idempotencyKey: key.current, body: { consentTextVersion: "aviso-1.0", accepted: true } }),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["plan"] }); onGoHome(); },
  });
  if (!plan) return <Loader size="screen" label="Un momento" />;
  const sel = plan.selection;
  if (plan.status !== "proposed") {
    const n = heldNotice(sel);
    return (
      <main className="shell" aria-labelledby="t-held">
        <h1 id="t-held">{n.title}</h1><p>{n.body}</p>
        {sel.screening.missing.length > 0 && <div className="card clay"><p className="label">Pendiente</p><ul>{sel.screening.missing.map((m) => <li key={m}>{MISSING_LABELS[m] ?? m}</li>)}</ul></div>}
        {n.urgent && <HelpResources resources={resourcesFor("urgent")} disclaimer={DISCLAIMER} />}
        <div className="row"><button className="btn primary" onClick={onGoHome}>Ir a Hoy</button><button className="btn ghost" onClick={onRedo}>Revisar mis respuestas</button></div>
      </main>
    );
  }
  const A = sel.sessions?.A ?? []; const days = v.daysPerWeek ?? sel.calendarPattern?.length ?? 2; const pattern = sel.calendarPattern ?? [];
  const slots = WEEK_DAYS[days] ?? WEEK_DAYS[2]!;
  return (
    <main className="shell" aria-labelledby="t-plan">
      <Bar step="plan" />
      <p className="label">TU PLAN · SEMANA 1 DE BASE</p>
      <p className="hint" style={{ marginTop: 0 }}>Esto es lo que elegimos para empezar. Puedes cambiarlo cuando quieras.</p>
      <h1 id="t-plan">{person.name}, esta es tu primera semana.</h1>
      <section className="card plan-card" aria-label="Resumen de tu plan">
        <p className="plan-line">{days} días · {v.minutes} min · {LUGAR[v.place ?? ""] ?? ""}</p>
        <p style={{ margin: 0 }}>{BASE_STAGE[sel.startStage ?? "A0"]}</p>
        {sel.painArea && <p className="hint" data-testid="plan-dolor">Por tu molestia ({PAIN_AREAS.find(([k]) => k === sel.painArea)?.[1].toLowerCase() ?? "esa zona"}) dejamos fuera los ejercicios que la cargan. Si cambia o empeora, cuéntaselo al coach.</p>}
        {(sel.cardioMinutes ?? 0) > 0 && <p className="hint">Si te queda energía, suma {sel.cardioMinutes} minutos de caminata ligera al final.</p>}
      </section>
      <div className="week" role="list" aria-label="Tu semana">
        {WEEK.map((d, i) => { const k = slots.indexOf(i); const letter = k >= 0 ? pattern[k] ?? "" : i === 6 ? "REV" : ""; return <div key={d} role="listitem" className={`wd ${k >= 0 ? "on" : ""}`}><b>{d}</b><span>{letter}</span></div>; })}
      </div>
      <section className="card" aria-label="Sesión A"><p className="label">Sesión A</p>
        <ol style={{ paddingLeft: 20, margin: 0 }}>{A.map((e) => <li key={e.id} style={{ marginBottom: 8 }}><strong>{e.name}</strong><div className="dose">{doseText(e.dose)}</div></li>)}</ol></section>
      <PlanChoices />
      <details className="panel"><summary>¿Por qué este plan?</summary>
        <ul>{A.map((e) => <li key={e.id}><strong>{e.name}:</strong> {reasonText(e.reason)}</li>)}</ul>
        <p className="hint">{/* lint-lang-allow: why */}Las demostraciones visuales de cada ejercicio están en producción; por ahora verás instrucciones escritas. Esto es un Alfa: lo estamos probando contigo, y Ahú no es atención clínica.</p>
      </details>
      <div className="card soft">
        <Choice type="checkbox" name="consent" checked={consent} onChange={setConsent}>He leído el aviso de riesgos y decido participar de forma voluntaria.</Choice>
        <details className="panel"><summary>Leer el aviso</summary>{CONSENT_TEXT.map((t) => <p key={t}>{t}</p>)}</details>
      </div>
      {accept.isError && <ErrorBox error={accept.error} onRetry={() => accept.mutate(plan)} />}
      <button className="btn primary" disabled={!consent || accept.isPending} onClick={() => accept.mutate(plan)}>{accept.isPending ? <Loader size="inline" label="Guardando" /> : "Empezar mi semana"}</button>
      <p style={{ marginTop: 12 }}><Link className="btn ghost" to="/">Ahora no</Link></p>
    </main>
  );
}

const CHOICES: [string, string][] = [["dec_comida", "Comida"], ["dec_entrenar", "Entrenamiento"], ["dec_cardio", "Cardio"]];
/** «Lo que elegimos para empezar»: cada bloque se puede entender («¿Por qué?») y cambiar («Elegir otra forma»). Aprender nunca bloquea entrenar. */
function PlanChoices() {
  const q = useKnowledge(); const [open, setOpen] = useState<string | null>(null); const [why, setWhy] = useState<string | null>(null);
  if (!q.data) return null;
  return (
    <section className="card" aria-label="Lo que elegimos para empezar" data-testid="plan-choices">
      {CHOICES.map(([id, label]) => {
        const c = q.data!.cards.find((x) => x.id === id); if (!c?.options) return null;
        const cur = c.state.decision ?? c.recommended?.optionId; const o = c.options.find((x) => x.id === cur);
        return (
          <div key={id} style={{ marginBottom: 14 }}>
            <p className="label" style={{ marginBottom: 2 }}>{label}</p>
            <p style={{ margin: "0 0 6px" }}><strong>{o?.label ?? "—"}</strong>{c.state.decision ? "" : " · lo que haríamos nosotros"}</p>
            <div className="row">
              <button className="btn ghost" aria-expanded={why === id} onClick={() => setWhy(why === id ? null : id)}>¿Por qué?</button>
              <button className="btn ghost" aria-expanded={open === id} onClick={() => setOpen(open === id ? null : id)}>Elegir otra forma</button>
            </div>
            {why === id && <div className="card soft" role="region" aria-label={`Por qué: ${label}`}><p style={{ marginTop: 0 }}>{c.recommended?.why ?? c.short}</p><p className="hint">{c.short}</p></div>}
            {open === id && <KnowledgeCard card={c} />}
          </div>
        );
      })}
      <p className="hint" style={{ marginBottom: 0 }}>Aprender nunca bloquea entrenar: puedes empezar ya y decidir después.</p>
    </section>
  );
}
