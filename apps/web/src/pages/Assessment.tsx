import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { EXERCISES } from "@ahu/content";
import type { Assessment, Equipment } from "@ahu/shared";
import { api, type Plan } from "../api";
import { heldNotice } from "../copy";
import { useAssessment, useSaveAssessment } from "../hooks";
import { HelpResources } from "../components";
import { Choice, ErrorBox, Loading, Progress, TriQuestion } from "../ui";
import { DISCLAIMER, resourcesFor } from "@ahu/content";

const EQUIP: Record<string, [Equipment, string][]> = {
  gym: [["dumbbells", "Mancuernas"], ["adjustable_bench", "Banco ajustable"], ["leg_press", "Prensa de piernas"], ["cable_pulley", "Polea"], ["trap_bar", "Barra trap bar"], ["stable_support", "Un apoyo estable (pared, barra o máquina)"], ["seat_with_back", "Asiento con respaldo"], ["floor_space", "Espacio en el suelo para acostarme"]],
  home_dumbbells: [["dumbbells", "Mancuernas"], ["adjustable_bench", "Banco ajustable"], ["stable_support", "Un apoyo estable (pared o mueble firme)"], ["seat_with_back", "Asiento con respaldo"], ["floor_space", "Espacio en el suelo para acostarme"], ["firm_chair", "Silla firme sin ruedas"]],
};
const EXPERIENCE: [NonNullable<Assessment["experience"]>, string][] = [
  ["none", "Nunca he entrenado fuerza, o hace mucho"],
  ["returning_unverified", "Entrené antes y retomo (no recuerdo bien cargas ni ejercicios)"],
  ["returning_stable", "Entrené antes y retomo con claridad de lo que hacía"],
  ["recent_continuous", "Entreno fuerza de forma continua hoy"],
];
const STEPS = 4;

export default function AssessmentPage() {
  const { data, isLoading, error, refetch } = useAssessment();
  const save = useSaveAssessment();
  const qc = useQueryClient();
  const nav = useNavigate();
  const [step, setStep] = useState(0);
  const [draft, setDraft] = useState<Partial<Assessment>>({});
  const propose = useMutation({ mutationFn: () => api<Plan>("/plan/propose", { method: "POST" }), onSuccess: (p) => { qc.setQueryData(["plan"], p); } });

  if (isLoading) return <main className="shell"><Loading /></main>;
  if (error) return <main className="shell"><ErrorBox error={error} onRetry={() => refetch()} /></main>;
  const v: Partial<Assessment> = { ...data?.data, ...draft };
  const set = (p: Partial<Assessment>) => setDraft((d) => ({ ...d, ...p }));
  const equipment = v.equipment ?? [];
  const place = v.place === "gym" ? "gym" : "home_dumbbells";

  // Urgencia: se detiene aquí, sin pedir más formularios.
  if (v.acuteSymptomsNow === true) {
    const n = heldNotice({ status: "held", screening: { route: "E4", codes: [], missing: [] } });
    return <main className="shell"><div className="status" role="alert"><h2>{n.title}</h2><p>{n.body}</p></div>
      <HelpResources resources={resourcesFor("urgent")} disclaimer={DISCLAIMER} />
      <button className="btn ghost" onClick={() => set({ acuteSymptomsNow: false })}>Fue un error, volver</button></main>;
  }

  async function go(patch: Partial<Assessment>, finish = false) {
    try {
      await save.mutateAsync(patch); setDraft({});
      if (finish) { await propose.mutateAsync(); nav("/propuesta"); } else setStep((s) => s + 1);
    } catch { /* ErrorBox */ }
  }
  const toggleEquip = (e: Equipment, on: boolean) => set({ equipment: on ? [...new Set([...equipment, e])] : equipment.filter((x) => x !== e) });
  const known = v.knownMovements ?? []; const excluded = v.excludedExerciseIds ?? [];
  const busy = save.isPending || propose.isPending;

  return (
    <main className="shell">
      <Progress step={step} total={STEPS} />
      {step === 0 && (
        <section aria-labelledby="a0">
          <p className="label">Revisión previa</p>
          <h1 id="a0">Primero, cómo estás.</h1>
          <p className="hint">Esto no es un examen médico: usamos lo que nos cuentas para decidir si podemos proponerte un plan o si conviene una valoración antes.</p>
          <Choice type="checkbox" name="acute" checked={false} onChange={(on) => on && set({ acuteSymptomsNow: true })}>Ahora mismo tengo dolor fuerte en el pecho, desmayo o falta de aire grave</Choice>
          <TriQuestion name="symp" legend="Con el esfuerzo, ¿has sentido molestia en el pecho, falta de aire inusual o mareo?" value={v.concerningSymptoms} onChange={(x) => set({ concerningSymptoms: x })} />
          <TriQuestion name="cond" legend="¿Tienes una condición del corazón, metabólica o renal, o una indicación profesional sobre cómo ejercitarte?" value={v.knownConditionOrProfessionalRestriction} onChange={(x) => set({ knownConditionOrProfessionalRestriction: x })} />
          <TriQuestion name="preg" legend="¿Estás embarazada, en posparto o con una restricción profesional relacionada?" value={v.pregnancyOrPostpartum} onChange={(x) => set({ pregnancyOrPostpartum: x })} />
          <TriQuestion name="pain" legend="¿Tienes dolor o molestia al moverte actualmente?" value={v.currentPain} onChange={(x) => set({ currentPain: x })} />
          <fieldset>
            <legend>¿Lesiones o cirugías previas?</legend>
            {([["none", "Ninguna"], ["resolved", "Sí, ya resueltas"], ["active", "Sí, siguen afectándome"], ["unknown", "No sé"]] as const).map(([k, l]) => (
              <Choice key={k} type="radio" name="injury" checked={v.pastInjuryStatus === k} onChange={() => set({ pastInjuryStatus: k })}>{l}</Choice>
            ))}
          </fieldset>
          <button className="btn primary" disabled={busy} onClick={() => go(stripUndef({ concerningSymptoms: v.concerningSymptoms, knownConditionOrProfessionalRestriction: v.knownConditionOrProfessionalRestriction, pregnancyOrPostpartum: v.pregnancyOrPostpartum, currentPain: v.currentPain, pastInjuryStatus: v.pastInjuryStatus }))}>Siguiente</button>
          <p className="hint" style={{ marginTop: 10 }}>Puedes dejar preguntas sin responder: quedan pendientes y no las tomamos como un "no".</p>
        </section>
      )}
      {step === 1 && (
        <section aria-labelledby="a1">
          <p className="label">Experiencia</p>
          <h1 id="a1">Tu punto de partida.</h1>
          <fieldset>
            <legend>En los últimos meses, ¿cómo ha sido tu entrenamiento de fuerza?</legend>
            {EXPERIENCE.map(([k, l]) => <Choice key={k} type="radio" name="exp" checked={v.experience === k} onChange={() => set({ experience: k })}>{l}</Choice>)}
          </fieldset>
          {v.place === "gym" && (
            <Choice type="checkbox" name="trap" checked={known.includes("AHU-E02")} onChange={(on) => set({ knownMovements: on ? [...known, "AHU-E02"] : known.filter((x) => x !== "AHU-E02") })}>Ya he hecho peso muerto con trap bar</Choice>
          )}
          <button className="btn primary" disabled={busy || !v.experience} onClick={() => go(stripUndef({ experience: v.experience, knownMovements: known }))}>Siguiente</button>
        </section>
      )}
      {step === 2 && (
        <section aria-labelledby="a2">
          <p className="label">Equipo</p>
          <h1 id="a2">Qué tienes a mano.</h1>
          <p className="hint">Marca solo lo que tienes y puedes usar con seguridad. No improvisamos con muebles inestables.</p>
          <fieldset>
            <legend>Equipo disponible</legend>
            {(EQUIP[place] ?? []).map(([e, l]) => <Choice key={e} type="checkbox" name={`eq-${e}`} checked={equipment.includes(e)} onChange={(on) => toggleEquip(e, on)}>{l}</Choice>)}
          </fieldset>
          <button className="btn primary" disabled={busy} onClick={() => go({ equipment })}>Siguiente</button>
        </section>
      )}
      {step === 3 && (
        <section aria-labelledby="a3">
          <p className="label">Preferencias</p>
          <h1 id="a3">¿Algo que no quieras hacer?</h1>
          <p className="hint">Opcional. Si descartas un ejercicio, lo cambiamos por otro compatible. No es un tema de seguridad: es tu preferencia.</p>
          <fieldset>
            <legend>Ejercicios que prefieres no hacer</legend>
            {EXERCISES.map((e) => <Choice key={e.id} type="checkbox" name={`ex-${e.id}`} checked={excluded.includes(e.id)} onChange={(on) => set({ excludedExerciseIds: on ? [...excluded, e.id] : excluded.filter((x) => x !== e.id) })}>{e.name}</Choice>)}
          </fieldset>
          <button className="btn primary" disabled={busy} onClick={() => go({ excludedExerciseIds: excluded }, true)}>{propose.isPending ? "Revisando respuestas…" : "Ver mi propuesta"}</button>
        </section>
      )}
      {(save.isError || propose.isError) && <ErrorBox error={save.error ?? propose.error} />}
      {step > 0 && <p><button className="btn ghost" onClick={() => setStep((s) => s - 1)}>Atrás</button></p>}
    </main>
  );
}

function stripUndef<T extends object>(o: T): Partial<T> {
  return Object.fromEntries(Object.entries(o).filter(([, x]) => x !== undefined)) as Partial<T>;
}
