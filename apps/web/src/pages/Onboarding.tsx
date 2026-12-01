import { useState } from "react";
import { useNavigate } from "react-router-dom";
import type { Assessment } from "@ahu/shared";
import { useAssessment, useSaveAssessment } from "../hooks";
import { NO_EQUIPMENT_NOTICE } from "../copy";
import { Choice, ErrorBox, Loading, Progress } from "../ui";

/** Onboarding de cuatro pantallas: objetivo → contexto → frecuencia y minutos → Hoy. Cada paso se guarda. */
export default function Onboarding() {
  const { data, isLoading, error, refetch } = useAssessment();
  const save = useSaveAssessment();
  const nav = useNavigate();
  const [step, setStep] = useState(0);
  const [draft, setDraft] = useState<Partial<Assessment>>({});

  if (isLoading) return <main className="shell"><Loading /></main>;
  if (error) return <main className="shell"><ErrorBox error={error} onRetry={() => refetch()} /></main>;
  const v: Partial<Assessment> = { ...data?.data, ...draft };
  const set = (p: Partial<Assessment>) => setDraft((d) => ({ ...d, ...p }));

  async function next(patch: Partial<Assessment>, last = false) {
    try { await save.mutateAsync(patch); setDraft({}); if (last) nav("/", { replace: true }); else setStep((s) => s + 1); } catch { /* ErrorBox */ }
  }

  const ageOk = typeof v.ageYears === "number" && v.ageYears >= 18 && v.ageYears <= 100;
  return (
    <main className="shell">
      <Progress step={step} total={4} />
      {step === 0 && (
        <section aria-labelledby="t0">
          <p className="label">Tu objetivo</p>
          <h1 id="t0">Perder grasa, a tu ritmo.</h1>
          <p>Entrenamiento guiado, comida de aquí y un coach para los días difíciles. Sin culpa y sin prohibiciones. No prometemos kilos en un plazo.</p>
          <p className="hint">Esto es un Alfa: lo estamos probando contigo. Ahú no es atención clínica.</p>
          <label htmlFor="age"><strong>¿Qué edad tienes?</strong></label>
          <input id="age" type="number" inputMode="numeric" min={0} max={120} value={v.ageYears ?? ""} onChange={(e) => set(e.target.value === "" ? {} : { ageYears: Number(e.target.value) })} />
          {typeof v.ageYears === "number" && v.ageYears < 18 && <div className="status" role="status">El Alfa es solo para adultos. Gracias por tu interés.</div>}
          <div style={{ marginTop: 16 }}><button className="btn primary" disabled={!ageOk || save.isPending} onClick={() => next({ ageYears: v.ageYears! })}>Empezar</button></div>
        </section>
      )}
      {step === 1 && (
        <section aria-labelledby="t1">
          <p className="label">Tu contexto</p>
          <h1 id="t1">Cuéntanos dónde y con quién.</h1>
          <fieldset>
            <legend>¿Dónde entrenas?</legend>
            <Choice type="radio" name="place" checked={v.place === "gym"} onChange={() => set({ place: "gym" })}>Gimnasio</Choice>
            <Choice type="radio" name="place" checked={v.place === "home_dumbbells"} onChange={() => set({ place: "home_dumbbells" })}>Casa con mancuernas</Choice>
            <Choice type="radio" name="place" checked={v.place === "home_none"} onChange={() => set({ place: "home_none" })}>Casa sin equipo</Choice>
          </fieldset>
          {v.place === "home_none" && <div className="status" role="status">{NO_EQUIPMENT_NOTICE} Puedes seguir y usar el resto de la app.</div>}
          <fieldset>
            <legend>¿Quién cocina en tu casa?</legend>
            {([["me", "Yo"], ["other", "Otra persona"], ["shared", "Compartido"], ["buy_out", "Compro fuera"]] as const).map(([k, l]) => (
              <Choice key={k} type="radio" name="cooks" checked={v.whoCooks === k} onChange={() => set({ whoCooks: k })}>{l}</Choice>
            ))}
          </fieldset>
          <button className="btn primary" disabled={!v.place || !v.whoCooks || save.isPending} onClick={() => next({ place: v.place!, whoCooks: v.whoCooks! })}>Siguiente</button>
        </section>
      )}
      {step === 2 && (
        <section aria-labelledby="t2">
          <p className="label">Tu semana</p>
          <h1 id="t2">¿Cuánto tiempo tienes?</h1>
          <fieldset>
            <legend>Días de fuerza por semana</legend>
            <Choice type="radio" name="days" checked={v.daysPerWeek === 2} onChange={() => set({ daysPerWeek: 2 })}>2 días</Choice>
            <Choice type="radio" name="days" checked={v.daysPerWeek === 3} onChange={() => set({ daysPerWeek: 3 })}>3 días</Choice>
          </fieldset>
          <fieldset>
            <legend>Minutos por sesión</legend>
            <Choice type="radio" name="mins" checked={v.minutes === 20} onChange={() => set({ minutes: 20 })}>20 minutos</Choice>
            <Choice type="radio" name="mins" checked={v.minutes === 30} onChange={() => set({ minutes: 30 })}>30 minutos</Choice>
            <p className="hint">Por ahora solo hay sesiones de 20 y de 30 minutos.</p>
          </fieldset>
          <button className="btn primary" disabled={!v.daysPerWeek || !v.minutes || save.isPending} onClick={() => next({ daysPerWeek: v.daysPerWeek!, minutes: v.minutes! }, false)}>Siguiente</button>
        </section>
      )}
      {step === 3 && (
        <section aria-labelledby="t3">
          <p className="label">Listo</p>
          <h1 id="t3">Ya estás dentro.</h1>
          <p>Lo siguiente es preparar tu entrenamiento: unas preguntas cortas para elegir ejercicios que encajen contigo. Puedes salir y volver cuando quieras; lo que contestes se guarda.</p>
          <button className="btn primary" onClick={() => nav("/", { replace: true })}>Ir a Hoy</button>
        </section>
      )}
      {save.isError && <ErrorBox error={save.error} />}
    </main>
  );
}
