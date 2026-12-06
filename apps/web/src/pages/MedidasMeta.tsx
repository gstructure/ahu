import { useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { navyBodyFat, navyMissing, type NavyField } from "@ahu/engine";
import { GOAL_CHOICE_COPY } from "@ahu/content";
import { api } from "../api";
import { useProgress, useRefreshWeekly } from "../hooks";
import { ErrorBox, Loading } from "../ui";
import { fmtDay, fmtKg, parseNum } from "../weekly-ui";

type Sex = "male" | "female" | "undisclosed" | null;
type Profile = {
  sex: Sex; heightCm: number | null; navyOk: boolean; numbersVisible: boolean;
  latest: { weightKg: number | null; waistCm: number | null; neckCm: number | null; hipCm: number | null; takenOn: string | null };
};
type Choice = { available: false } | { available: true; kind: "baja" | "mantener" | "fuerza" | null; text: string | null; numbersVisible: boolean };
type K = "peso" | "cintura" | "cuello" | "cadera";
const FIELDS: { k: K; label: string; unit: string; start: number; min: number; max: number }[] = [
  { k: "peso", label: "Peso", unit: "kg", start: 70, min: 25, max: 300 },
  { k: "cintura", label: "Cintura", unit: "cm", start: 85, min: 40, max: 250 },
  { k: "cuello", label: "Cuello", unit: "cm", start: 36, min: 20, max: 80 },
  { k: "cadera", label: "Cadera", unit: "cm", start: 95, min: 50, max: 250 },
];
const GOALS = [["baja", GOAL_CHOICE_COPY.labels.baja], ["mantener", GOAL_CHOICE_COPY.labels.mantener], ["fuerza", GOAL_CHOICE_COPY.labels.fuerza]] as const;
const SEX_LABEL: Record<string, string> = { male: "Hombre", female: "Mujer", undisclosed: "Sin indicar" };
const MISSING: Record<NavyField, string> = {
  sex: "Falta tu sexo (arriba, en «cambiar»).", height: "Falta tu estatura (arriba, en «cambiar»).",
  waist: "Falta tu cintura.", neck: "Falta tu cuello.", hip: "Falta tu cadera.",
};
const r1 = (n: number) => Math.round(n * 10) / 10;
const show = (n: number | null) => (n === null ? "—" : String(n).replace(".", ","));

/** «Medidas y meta»: medidas con − / +, grasa estimada en vivo (fórmula Marina), la meta la elige la persona y se guarda todo junto. */
export default function MedidasMeta() {
  const nav = useNavigate(); const qc = useQueryClient(); const refresh = useRefreshWeekly();
  const progress = useProgress();
  const available = progress.data?.available === true;
  const profile = useQuery({ queryKey: ["body-profile"], queryFn: () => api<Profile>("/body/profile"), enabled: available });
  const choice = useQuery({ queryKey: ["goal-choice"], queryFn: () => api<Choice>("/goal/choice"), enabled: available });
  const [vals, setVals] = useState<Record<K, number | null>>({ peso: null, cintura: null, cuello: null, cadera: null });
  const touched = useRef(false);
  const [draft, setDraft] = useState<Partial<Record<K, string>>>({}); // lo que se está tecleando (para poder escribir «92,»)
  const [editing, setEditing] = useState(false);
  const [sexIn, setSexIn] = useState<string>(""); const [hIn, setHIn] = useState("");
  const [saved, setSaved] = useState(false);
  const refs = useRef<Partial<Record<K, HTMLInputElement | null>>>({});

  const lt = profile.data?.latest;
  useEffect(() => {
    if (!lt || touched.current) return;
    setVals({ peso: lt.weightKg, cintura: lt.waistCm, cuello: lt.neckCm, cadera: lt.hipCm });
  }, [lt?.weightKg, lt?.waistCm, lt?.neckCm, lt?.hipCm]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (profile.data) { setSexIn(profile.data.sex ?? ""); setHIn(profile.data.heightCm !== null ? String(profile.data.heightCm) : ""); } }, [profile.data?.sex, profile.data?.heightCm]); // eslint-disable-line react-hooks/exhaustive-deps

  const saveProfile = useMutation({
    mutationFn: (b: object) => api("/body/profile", { method: "PUT", body: b }),
    onSuccess: () => { setEditing(false); qc.invalidateQueries({ queryKey: ["body-profile"] }); qc.invalidateQueries({ queryKey: ["goal"] }); qc.invalidateQueries({ queryKey: ["goal-choice"] }); },
  });
  const pick = useMutation({
    mutationFn: (kind: string) => api<Choice>("/goal/choice", { method: "PUT", body: { kind } }),
    onSuccess: (r) => { qc.setQueryData(["goal-choice"], r); qc.invalidateQueries({ queryKey: ["goal"] }); },
  });
  const hasBaseline = progress.data?.available === true && progress.data.hasBaseline;
  const save = useMutation({
    mutationFn: () => {
      const body: Record<string, number> = {};
      if (vals.peso !== null) body.weightKg = vals.peso; if (vals.cintura !== null) body.waistCm = vals.cintura;
      if (vals.cuello !== null) body.neckCm = vals.cuello; if (vals.cadera !== null && profile.data?.sex === "female") body.hipCm = vals.cadera;
      return api(hasBaseline ? "/body/checkin" : "/body/baseline", { method: hasBaseline ? "POST" : "PUT", body });
    },
    onSuccess: async () => { touched.current = false; refresh(); await qc.invalidateQueries({ queryKey: ["body-profile"] }); await qc.invalidateQueries({ queryKey: ["goal-choice"] }); setSaved(true); },
  });

  const back = <button type="button" className="armar-back" aria-label="Volver" onClick={() => nav("/yo")}><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" aria-hidden="true"><path d="M15 5l-7 7 7 7" /></svg></button>;
  if (progress.isLoading) return <main className="shell"><Loading /></main>;
  if (progress.error) return <main className="shell"><ErrorBox error={progress.error} onRetry={() => progress.refetch()} /></main>;
  if (!available) return <main className="shell medidas"><div className="armar-head">{back}<h1>Medidas y meta</h1></div><p>Esta sección no está disponible ahora. <Link to="/yo">Volver a Yo</Link></p></main>;
  const p = progress.data!.available ? progress.data! : null; if (!p || !profile.data) return <main className="shell"><Loading /></main>;
  const pr = profile.data; const female = pr.sex === "female";
  const fields = FIELDS.filter((f) => f.k !== "cadera" || female);
  const setV = (k: K, v: number | null) => { touched.current = true; setDraft((d) => ({ ...d, [k]: undefined })); setSaved(false); setVals((s) => ({ ...s, [k]: v })); };
  const step = (f: (typeof FIELDS)[number], d: number) => { const cur = vals[f.k]; setV(f.k, Math.min(f.max, Math.max(f.min, r1((cur ?? f.start - d) + d)))); };
  const navyIn = { sex: pr.sex, heightCm: pr.heightCm, waistCm: vals.cintura, neckCm: vals.cuello, hipCm: vals.cadera };
  const missing = navyMissing(navyIn);
  const bf = missing.length === 0 ? navyBodyFat({ ...navyIn, pregnancyUnknownOrYes: !pr.navyOk, protectedMode: false }) : null;
  const showBf = pr.numbersVisible && pr.navyOk;
  const circ = 2 * Math.PI * 34; const ch = choice.data?.available === true ? choice.data : null;
  const focusField = (m: NavyField) => { if (m === "sex" || m === "height") { setEditing(true); return; } refs.current[m === "waist" ? "cintura" : m === "neck" ? "cuello" : "cadera"]?.focus(); };
  const canSave = vals.peso !== null || vals.cintura !== null;
  const needProfile = pr.sex === null || pr.heightCm === null;
  const last = p.numbersVisible && pr.latest.weightKg !== null && pr.latest.takenOn ? `Tu historial: ${fmtKg(pr.latest.weightKg)} el ${fmtDay(pr.latest.takenOn)}` : null;

  return (
    <main className="shell medidas" data-testid="medidas-meta">
      <div className="armar-head">{back}<h1>Medidas y meta</h1></div>
      <p className="medidas-perfil" data-testid="medidas-perfil">
        {pr.sex && pr.sex !== "undisclosed" ? SEX_LABEL[pr.sex] : "Sexo sin indicar"} · {pr.heightCm !== null ? `${show(pr.heightCm)} cm` : "estatura sin indicar"} · <button type="button" className="linkish" onClick={() => setEditing(!editing)} aria-expanded={editing}>cambiar</button>
      </p>
      {(editing || needProfile) && (
        <div className="medidas-editar" role="group" aria-label="Tu perfil">
          {needProfile && !editing && <p className="hint">Cuéntame tu sexo y tu estatura, una sola vez, para la estimación y para cuidar tu meta.</p>}
          <div className="grid2">
            <div className="field"><label htmlFor="pf-sex">Sexo (para la fórmula)</label>
              <select id="pf-sex" value={sexIn} onChange={(e) => setSexIn(e.target.value)}>
                <option value="">Sin indicar</option><option value="female">Mujer</option><option value="male">Hombre</option><option value="undisclosed">Prefiero no decir</option>
              </select></div>
            <div className="field"><label htmlFor="pf-h">Estatura (cm)</label><input id="pf-h" inputMode="decimal" value={hIn} onChange={(e) => setHIn(e.target.value)} autoComplete="off" /></div>
          </div>
          <button type="button" className="btn select" disabled={saveProfile.isPending} onClick={() => saveProfile.mutate({ sex: sexIn || null, ...(parseNum(hIn) !== undefined ? { heightCm: parseNum(hIn) } : {}) })}>Guardar</button>
          {saveProfile.isError && <ErrorBox error={saveProfile.error} />}
        </div>
      )}

      <div className="medidas-grid" role="group" aria-label="Tus medidas">
        {fields.map((f) => (
          <div className="medida" key={f.k}>
            <label htmlFor={`m-${f.k}`}>{f.label}</label>
            <input id={`m-${f.k}`} ref={(el) => { refs.current[f.k] = el; }} inputMode="decimal" autoComplete="off" placeholder="—" value={draft[f.k] ?? (vals[f.k] === null ? "" : String(vals[f.k]).replace(".", ","))}
              onChange={(e) => { const t = e.target.value; const n = parseNum(t); touched.current = true; setSaved(false); setDraft((d) => ({ ...d, [f.k]: t })); setVals((s) => ({ ...s, [f.k]: t.trim() === "" ? null : n === undefined ? s[f.k] : n })); }}
              onBlur={() => setDraft((d) => ({ ...d, [f.k]: undefined }))} />
            <span className="u">{f.unit}</span>
            <div className="paso">
              <button type="button" onClick={() => step(f, -1)} aria-label={`Bajar ${f.label.toLowerCase()}`}>−</button>
              <button type="button" onClick={() => step(f, 1)} aria-label={`Subir ${f.label.toLowerCase()}`}>+</button>
            </div>
          </div>
        ))}
      </div>

      {showBf && (
        <section className="medidas-bf" aria-label="Grasa corporal estimada" data-testid="medidas-bf">
          <svg width="84" height="84" viewBox="0 0 84 84" aria-hidden="true">
            <circle cx="42" cy="42" r="34" fill="none" stroke="#123326" strokeWidth="12" />
            {bf !== null && <circle cx="42" cy="42" r="34" fill="none" stroke="#7CC6A0" strokeWidth="12" strokeLinecap="round" strokeDasharray={`${(circ * Math.min(bf, 50) / 50).toFixed(1)} ${circ.toFixed(1)}`} transform="rotate(-90 42 42)" />}
          </svg>
          <div>
            <span className="t">Grasa corporal estimada</span>
            {bf !== null ? <><b data-testid="navy-estimate">≈ {bf} %</b><span className="n">Con cinta métrica puede variar unos puntos.</span></>
              : <><b>—</b><span className="n" data-testid="navy-falta">{missing.length > 0 ? <>{MISSING[missing[0]!]} <button type="button" className="linkish" onClick={() => focusField(missing[0]!)}>Ir ahí</button></> : "Con estos datos no puedo estimarla."}</span></>}
          </div>
        </section>
      )}

      {ch && (
        <section className="medidas-meta" aria-label="Tu meta" data-testid="meta-eleccion">
          <div className="cab"><h2>{GOAL_CHOICE_COPY.title}</h2><span>{GOAL_CHOICE_COPY.tag}</span></div>
          <div className="opc" role="group" aria-label="Elige tu meta">
            {GOALS.map(([id, label]) => <button key={id} type="button" aria-pressed={ch.kind === id} disabled={pick.isPending} onClick={() => pick.mutate(id)}>{label}</button>)}
          </div>
          <p data-testid="meta-frase" role="status">{ch.text ?? "Elige lo que quieres lograr; puedes cambiarlo cuando quieras."}</p>
          {pick.isError && <ErrorBox error={pick.error} />}
        </section>
      )}

      <div className="medidas-pie">
        <button type="button" className="btn primary" disabled={!canSave || save.isPending} onClick={() => save.mutate()}>Guardar medidas</button>
        {save.isError && <ErrorBox error={save.error} />}
        {saved && <p role="status" className="armar-nota" data-testid="medidas-guardado">{hasBaseline ? "Medidas guardadas." : "Guardado como tu punto de partida."}</p>}
        {last && <p className="armar-nota" data-testid="medidas-historial">{last}</p>}
      </div>
    </main>
  );
}
