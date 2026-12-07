import { useRef, useState } from "react";
import { Link } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api, newKey, type NutCatalog, type Nut, type Sel } from "../api";
import { Choice, ErrorBox, Loading } from "../ui";
import { useDay } from "../hooks";
import PlatoAnotado from "./PlatoAnotado";
import { InstallInvite } from "../pwa/InstallUI";

export interface GuideState { status: "not_started" | "in_progress" | "completed"; step: "elegir" | "aprende" | "guarda"; deferredAt: string | null; plate?: Plate | null }
export interface FoodProfile { foodMode: "mano" | "plato" | "calorias" | "macros"; numbersVisible: boolean; protected: boolean; whoCooks: "me" | "other" | "buy_out" | null }
interface PartOption { qty: number; label: string }
interface AnalyzedPart { raw: string; normalized: string; componentId: string | null; status: "known" | "maybe" | "unknown"; mods: string[]; label: string | null; unit: string | null; options: PartOption[]; similar?: { id: string; label: string }[]; suggest?: { name: string; parts: { id: string; label: string }[] } }
interface PartQuestion { id: string; component: string; ask: string; options: { id: string; label: string; add?: { id: string; qty: number }; swap?: string }[] }
interface PartsView { numbersHidden: boolean; complete: boolean; unknown: string[]; missingNote: string | null; assumedNote?: string | null; rows: { id: string; label: string; short: string; unit: string; qty: number; hand: "palma" | "puño" | "pulgar" | null; handText: string | null; est?: Nut }[]; total?: { est: Nut; min: Nut; max: Nut }; macroLines?: { protein: string; carbs: string; fat: string } }
export interface CustomPlate { id: string; name: string; createdAt: string; eaten: boolean; view: PartsView }
export type Plate = { kind: "dish"; dishId: string; size: "P" | "M" | "G"; sel?: Sel } | { kind: "parts"; parts: { id: string; qty: number }[]; unknown: string[]; name: string };
// Frases fijas del encargo («todavía no lo tengo»): son el nombre de un estado, no una promesa que se limita sola.
const NO_LO_TENGO = "todavía no lo tengo"; // lint-lang-allow:why

export const useGuide = () => useQuery({ queryKey: ["nut-guide"], queryFn: () => api<GuideState>("/nutrition/guide") });
export const useFoodProfile = () => useQuery({ queryKey: ["food-profile"], queryFn: () => api<FoodProfile>("/nutrition/profile") });
export const useCustomPlates = () => useQuery({ queryKey: ["custom-plates"], queryFn: () => api<CustomPlate[]>("/plates/custom") });


/** «No está mi plato»: arma el plato por partes y lo guarda con la misma tarjeta de la mano (v7.2). Ya no es una guía de pasos. */
export default function FoodGuide({ onDirect }: { cat?: NutCatalog; guide?: GuideState; startParts?: boolean; onDirect: () => void; onFreeConstructor?: (sel: Sel) => void }) {
  const qc = useQueryClient();
  const [plate, setPlate] = useState<Extract<Plate, { kind: "parts" }> | null>(null);
  const [done, setDone] = useState<null | { eaten: boolean; id: string }>(null);
  const keyRef = useRef(newKey());
  const titleRef = useRef<HTMLHeadingElement>(null);
  const view = useQuery({
    queryKey: ["parts-card", JSON.stringify(plate)], enabled: !!plate,
    queryFn: () => api<PartsView>("/nutrition/parts/compute", { method: "POST", body: { parts: plate!.parts, unknown: plate!.unknown } }),
  });
  const dayNow = useDay();
  const save = useMutation({
    mutationFn: async (w: "ate" | "will") => { const r = await api<{ id: string }>("/plates/custom", { method: "POST", body: { parts: plate!.parts, unknown: plate!.unknown, name: plate!.name || undefined, ate: w === "ate", moment: dayNow.data?.suggestedMoment } }); return { w, id: r.id }; },
    onSuccess: ({ w, id }) => { setDone({ eaten: w === "ate", id }); for (const k of ["plates", "custom-plates", "energy-today", "day"]) qc.invalidateQueries({ queryKey: [k] }); },
  });
  const COLOR = { palma: "var(--elefante-suave)", puño: "var(--sol)", pulgar: "var(--lila)" } as const;

  if (done) {
    return (
      <main className="shell" data-testid="guide-done">
        <h1 tabIndex={-1} ref={titleRef}>{done.eaten ? "Plato registrado." : "Plato guardado."}</h1>
        <p>{done.eaten ? "Quedó anotado como comido." : "Cuando lo comas, márcalo en «Lo que has guardado»."}</p>
        <PlatoAnotado entryId={done.id} onClose={onDirect} />
        <InstallInvite />
        <div className="stack"><Link className="btn primary" to="/">Ir a Hoy</Link><button className="btn ghost" onClick={onDirect}>Registrar otro plato</button></div>
      </main>
    );
  }

  if (!plate) {
    return (
      <main className="shell" data-testid="guide-elegir">
        <button type="button" className="armar-back" aria-label="Volver" onClick={onDirect}><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" aria-hidden="true"><path d="M15 5l-7 7 7 7" /></svg></button>
        <h1 tabIndex={-1} ref={titleRef}>¿Qué tiene tu plato?</h1>
        <PartsBuilder onBack={onDirect} onDone={(p) => { setPlate(p); setTimeout(() => titleRef.current?.focus(), 0); }} />
      </main>
    );
  }

  const v = view.data;
  const lines = (v?.rows ?? []).filter((r) => r.hand && r.handText).map((r) => { const m = /· (\S+) (palma|puño|pulgar)/.exec(r.handText!); return { id: r.id, hand: r.hand!, n: m?.[1] ?? "1", what: r.short, text: r.handText! }; });
  return (
    <main className="shell registro" data-testid="guide-guarda">
      <button type="button" className="armar-back" aria-label="Volver" onClick={() => setPlate(null)}><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" aria-hidden="true"><path d="M15 5l-7 7 7 7" /></svg></button>
      <h1 tabIndex={-1} ref={titleRef}>{plate.name || "Tu plato"}</h1>
      {!v ? <Loading what="Armando tu plato" /> : (
        <section className="registro-mano" data-testid="tab-mano" aria-label="Tu plato, medido con tu mano">
          <p className="registro-rot">TU PLATO, MEDIDO CON TU MANO</p>
          {lines.map((l) => <div key={l.id} className="registro-fila"><span className="n" style={{ background: COLOR[l.hand] }}>{l.n}</span><span className="t"><b>{l.text.split(" · ")[1]}</b><small>{l.what}</small></span></div>)}
          {v.assumedNote && <p className="hint" role="status" data-testid="mezclador-supuesto">{v.assumedNote}</p>}
          {!v.complete && <p className="hint" role="status" data-testid="parcial">{v.missingNote ?? (v.unknown.length ? `No sumamos «${v.unknown.join("», «")}» porque ${NO_LO_TENGO} y queda sin cifras.` : "Falta algún dato del plato, así que queda sin sumar.")}</p>}
        </section>
      )}
      {save.isError && <ErrorBox error={save.error} onRetry={() => save.mutate(save.variables ?? "will")} />}
      {save.isPending ? <Loading what="Guardando" /> : (
        <div className="registro-pie" data-testid="cuando-guia">
          <button className="btn primary" onClick={() => save.mutate("ate")}>Ya lo comí</button>
          <button className="btn grey" onClick={() => save.mutate("will")}>Lo voy a comer</button>
        </div>
      )}
    </main>
  );
}

function PartsBuilder({ onDone, onBack }: { onDone: (p: Extract<Plate, { kind: "parts" }>) => void; onBack: () => void }) {
  const [text, setText] = useState(""); const [name, setName] = useState("");
  const [qty, setQty] = useState<Record<string, number>>({});
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [maybe, setMaybe] = useState<Record<string, string>>({}); // «¿qué quisiste decir?»: id de la parte elegida o "none"
  const [armed, setArmed] = useState<Record<string, string[]>>({}); // fragmento sin datos → armado con las partes que sí tenemos
  const [asIs, setAsIs] = useState<Record<string, true>>({});
  const an = useMutation({
    mutationFn: (t: string) => api<{ parts: AnalyzedPart[]; questions: PartQuestion[] }>("/nutrition/parts/analyze", { method: "POST", body: { text: t } }),
    onSuccess: (r) => { setQty(Object.fromEntries(r.parts.filter((p) => p.componentId).map((p, i) => [`${i}`, 1]))); setAnswers({}); setMaybe({}); setArmed({}); setAsIs({}); },
  });
  const missing = useMutation({ mutationFn: (n: string) => api("/nutrition/parts/missing", { method: "POST", body: { name: n } }) });
  const parts = an.data?.parts; const questions = an.data?.questions ?? [];

  // La lista final de partes sale de lo que la persona fue contestando (todo cambia el cálculo de verdad).
  const build = (): { parts: { id: string; qty: number }[]; unknown: string[] } => {
    let list: { id: string; qty: number }[] = []; const unknown: string[] = [];
    parts?.forEach((p, i) => {
      if (p.componentId) list.push({ id: p.componentId, qty: qty[`${i}`] ?? 1 });
      else if (p.status === "maybe") { const m = maybe[`${i}`]; if (m && m !== "none") list.push({ id: m, qty: 1 }); else if (m === "none") unknown.push(p.normalized); }
      else if (armed[`${i}`]) for (const id of armed[`${i}`]!) list.push({ id, qty: 1 });
      else unknown.push(p.normalized);
    });
    for (const q of questions) {
      const o = q.options.find((x) => x.id === answers[q.id]); if (!o) continue;
      if (o.swap) list = list.map((x) => (x.id === q.component ? { ...x, id: o.swap! } : x));
      if (o.add) list.push({ ...o.add });
    }
    const seen = new Map<string, number>(); for (const x of list) seen.set(x.id, (seen.get(x.id) ?? 0) + x.qty);
    return { parts: [...seen].map(([id, q]) => ({ id, qty: Math.min(6, q) })), unknown: unknown.filter((n) => /^[a-z0-9ñ ]{2,40}$/.test(n)) };
  };
  const pendingMaybe = parts?.some((p, i) => p.status === "maybe" && !maybe[`${i}`]) ?? false;
  const final = parts ? build() : null;
  return (
    <section className="card" aria-label="Armar por partes" data-testid="armar-partes">
      <form onSubmit={(e) => { e.preventDefault(); if (text.trim().length >= 2) an.mutate(text.trim()); }}>
        <div className="field"><label htmlFor="partes-txt">¿Qué tiene tu plato?</label><input id="partes-txt" value={text} maxLength={200} onChange={(e) => setText(e.target.value)} placeholder="Por ejemplo: arroz, pollo y menestra" /></div>
        <div className="row"><button className="btn select" type="submit" disabled={text.trim().length < 2 || an.isPending}>Separar por partes</button><button type="button" className="btn ghost" onClick={onBack}>‹ Volver</button></div>
      </form>
      {an.isError && <ErrorBox error={an.error} onRetry={() => an.mutate(text.trim())} />}
      {parts && parts.length === 0 && <p className="hint" role="status">No pudimos separar partes. Escribe los alimentos separados por comas.</p>}
      {parts && parts.length > 0 && <>
        {parts.map((p, i) => p.componentId ? (
          <fieldset key={i}>
            <legend>{p.label} <span className="hint">({p.unit})</span>{p.mods.length > 0 && <span className="hint"> · {p.mods.join(", ")}</span>}</legend>
            <div className="row">{p.options.map((o) => <Choice key={o.qty} type="radio" name={`parte-${i}`} checked={qty[`${i}`] === o.qty} onChange={() => setQty({ ...qty, [`${i}`]: o.qty })}>{o.label}</Choice>)}</div>
          </fieldset>
        ) : p.status === "maybe" ? (
          <fieldset key={i} data-testid="parte-quiso-decir">
            <legend>«{p.normalized}»: ¿qué quisiste decir?</legend>
            <div className="row">
              {p.similar!.map((o) => <Choice key={o.id} type="radio" name={`quiso-${i}`} checked={maybe[`${i}`] === o.id} onChange={() => setMaybe({ ...maybe, [`${i}`]: o.id })}>{o.label}</Choice>)}
              <Choice type="radio" name={`quiso-${i}`} checked={maybe[`${i}`] === "none"} onChange={() => { setMaybe({ ...maybe, [`${i}`]: "none" }); missing.mutate(p.normalized); }}>Ninguna</Choice>
            </div>
          </fieldset>
        ) : (
          <div key={i} className="card clay coach-card" role="note" data-testid="parte-desconocida">
            <p className="label">Tu coach</p>
            <p style={{ marginTop: 0 }}>{armed[`${i}`] ? `Listo: armamos «${p.suggest?.name ?? p.normalized}» con sus partes.` : `«${p.suggest?.name ?? p.normalized}» ${NO_LO_TENGO} con sus datos. Ya lo anoté para sumarlo. Mientras tanto, ${p.suggest ? `¿lo armamos con sus partes (${p.suggest.parts.map((x) => x.label).join(", ")}) o eliges el plato más parecido?` : "¿lo armamos con otras partes o eliges el plato más parecido?"}`}</p>
            {!armed[`${i}`] && <div className="row">
              <button className="btn select" onClick={() => (p.suggest ? setArmed({ ...armed, [`${i}`]: p.suggest.parts.map((x) => x.id) }) : document.getElementById("partes-txt")?.focus())}>Armarlo por partes</button>
              <button className="btn select" onClick={onBack}>Elegir el más parecido</button>
            </div>}
            {!armed[`${i}`] && <p className="hint">{asIs[`${i}`] ? "Queda guardado sin cifras." : <button className="btn link" onClick={() => setAsIs({ ...asIs, [`${i}`]: true })}>Guardarlo así, sin cifras</button>}</p>}
          </div>
        ))}
        {questions.map((q) => (
          <fieldset key={q.id} data-testid="parte-pregunta">
            <legend>{q.ask}</legend>
            <div className="row">{q.options.map((o) => <Choice key={o.id} type="radio" name={`q-${q.id}`} checked={answers[q.id] === o.id} onChange={() => setAnswers({ ...answers, [q.id]: o.id })}>{o.label}</Choice>)}</div>
          </fieldset>
        ))}
        <div className="field"><label htmlFor="partes-nombre">Ponle nombre (opcional)</label><input id="partes-nombre" value={name} maxLength={60} onChange={(e) => setName(e.target.value)} /></div>
        <button className="btn primary" disabled={pendingMaybe || !final || (!final.parts.length && !final.unknown.length)} onClick={() => final && onDone({ kind: "parts", parts: final.parts, unknown: final.unknown, name: name.trim() })}>Seguir con este plato</button>
      </>}
    </section>
  );
}

/** Platos armados por partes: se repiten en un toque. */
export function CustomPlates() {
  const qc = useQueryClient(); const list = useCustomPlates();
  const done = () => { qc.invalidateQueries({ queryKey: ["custom-plates"] }); qc.invalidateQueries({ queryKey: ["energy-today"] }); qc.invalidateQueries({ queryKey: ["day"] }); };
  const eaten = useMutation({ mutationFn: (id: string) => api(`/plates/custom/${id}/eaten`, { method: "POST" }), onSuccess: done });
  const del = useMutation({ mutationFn: (id: string) => api(`/plates/custom/${id}`, { method: "DELETE" }), onSuccess: done });
  const again = useMutation({ mutationFn: (p: CustomPlate) => api("/plates/custom", { method: "POST", body: { name: p.name, parts: p.view.rows.map((r) => ({ id: r.id, qty: r.qty })), unknown: p.view.unknown, ate: true } }), onSuccess: done });
  if (!list.data?.length) return null;
  return (
    <section aria-labelledby="armados" style={{ marginTop: 18 }} data-testid="platos-armados">
      <h2 id="armados">Mis platos armados</h2>
      <ul style={{ listStyle: "none", padding: 0 }}>
        {list.data.map((p) => (
          <li key={p.id} className="card"><strong>{p.name}</strong> · {p.eaten ? "comido" : "guardado"}
            {!p.view.complete && <span className="hint"> · hay partes sin cifras</span>}
            {p.view.total && <div className="hint">≈ {p.view.total.est.kcal} kcal (estimación de referencia)</div>}
            <div className="row" style={{ marginTop: 8 }}>
              <button className="btn select" disabled={again.isPending} onClick={() => again.mutate(p)}>Repetir hoy</button>
              {!p.eaten && <button className="btn ghost" onClick={() => eaten.mutate(p.id)}>Lo comí</button>}
              <button className="btn ghost" onClick={() => del.mutate(p.id)} aria-label={`Borrar ${p.name}`}>Borrar</button>
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}
