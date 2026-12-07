import { useEffect, useMemo, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { api, type KnowledgeCardView, type KnowledgeOptionView } from "../api";
import { useKnowledge } from "../hooks";
import { Loader } from "../loader";
import { ErrorBox } from "../ui";

export const VERDICT_LABEL: Record<NonNullable<KnowledgeCardView["verdict"]>, string> = { mito: "Mito", depende: "Depende", cierto: "Cierto", evidencia_debil: "Evidencia débil" };
const norm = (t: string) => t.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");
/** Ficha de comparación que acompaña a cada mito o decisión (las cinco cápsulas de R-01). */
export const COMPARACION: Record<string, string> = { myth_noche: "cap_cenar_tarde", myth_arroz_menestra: "cap_arroz_menestra", myth_jugo: "cap_jugo_fruta", myth_pesas_mujer: "cap_pesas_dolor", myth_dolor: "cap_pesas_dolor", dec_comida: "cap_mano_o_contar" };
const dots = (n: number) => "●".repeat(n) + "○".repeat(3 - n);

/** Una ficha con el método I-R-O: Identificar (un toque) → Reencuadrar (respuesta, veredicto, profundizar) → Optimizar (recomendación y «Elijo esta»). */
export function KnowledgeCard({ card, onAskCoach, compact = false }: { card: KnowledgeCardView; onAskCoach?: (c: KnowledgeCardView) => void; compact?: boolean }) {
  const qc = useQueryClient();
  const [answer, setAnswer] = useState<string | null>(card.state.initialAnswer);
  const [deep, setDeep] = useState<"" | "one" | "five">("");
  const [pick, setPick] = useState<string | null>(card.state.decision ?? card.recommended?.optionId ?? null);
  const [done, setDone] = useState<string | null>(null); const [work, setWork] = useState<string | null>(null);
  const refresh = () => { qc.invalidateQueries({ queryKey: ["knowledge"] }); qc.invalidateQueries({ queryKey: ["plan"] }); qc.invalidateQueries({ queryKey: ["nut-catalog"] }); qc.invalidateQueries({ queryKey: ["nut-compute"] }); qc.invalidateQueries({ queryKey: ["plates"] }); qc.invalidateQueries({ queryKey: ["assessment"] }); qc.invalidateQueries({ queryKey: ["progression"] }); qc.invalidateQueries({ queryKey: ["energy-today"] }); qc.invalidateQueries({ queryKey: ["day"] }); };
  const seen = useMutation({ mutationFn: () => api(`/knowledge/${card.id}/seen`, { method: "POST" }) });
  useEffect(() => { seen.mutate(); }, [card.id]); // eslint-disable-line react-hooks/exhaustive-deps
  const identify = useMutation({ mutationFn: (a: string) => api(`/knowledge/${card.id}/identify`, { method: "POST", body: { answer: a } }), onSuccess: (_r, a) => setAnswer(a) });
  const resolve = useMutation({ mutationFn: () => api(`/knowledge/${card.id}/resolve`, { method: "POST" }), onSuccess: refresh });
  const decide = useMutation({
    mutationFn: (v: { option: string; trial?: boolean }) => api<{ effect: string }>(`/knowledge/${card.id}/decide`, { method: "POST", body: v }),
    onSuccess: (r) => { setDone(r.effect); refresh(); },
  });
  const isDecision = card.kind === "decision";
  const nav = useNavigate(); const compara = COMPARACION[card.id];
  return (
    <section className="card" aria-label={card.title} data-testid="knowledge-card">
      <p className="label">{isDecision ? "Decisión" : card.kind === "explainer" ? "Para entender" : "Mito"}</p>
      <h3 style={{ marginTop: 0 }}>{card.title}</h3>
      {!answer ? (
        <>
          <p>{card.question}</p>
          <div className="chips" role="group" aria-label="Tu respuesta">{card.identifyOptions.map((o) => <button key={o} className="chip" onClick={() => identify.mutate(o)}>{o}</button>)}</div>
          <button className="btn ghost" onClick={() => setAnswer("—")}>Ver la respuesta</button>
        </>
      ) : (
        <>
          {card.verdict && <p><span className="verdict" data-verdict={card.verdict}>{VERDICT_LABEL[card.verdict]}</span> {card.short}</p>}
          {!card.verdict && <p>{card.short}</p>}
          {!compact && <p className="hint">{card.ecuadorExample}</p>}
          <div className="row">
            <button className="btn ghost" aria-expanded={deep !== ""} onClick={() => setDeep(deep ? "" : "one")}>Profundizar</button>
            {compara && <button className="btn ghost" data-testid="ver-comparacion" onClick={() => nav(`/coach?vista=aprender&ficha=${compara}`)}>Comparar opciones</button>}
            {onAskCoach && <button className="btn ghost" onClick={() => onAskCoach(card)}>Preguntarle a mi coach</button>}
            {!isDecision && !card.state.resolvedAt && <button className="btn select" disabled={resolve.isPending} onClick={() => resolve.mutate()}>Entendido</button>}
            {!isDecision && card.state.resolvedAt && <span className="hint" role="status">Resuelto ✓</span>}
          </div>
          {deep && (
            <div className="card soft" role="region" aria-label="Más detalle">
              <p>{card.layers.oneMinute}</p>
              {deep === "one" ? <button className="btn ghost" onClick={() => setDeep("five")}>Seguir leyendo (5 minutos)</button> : <p>{card.layers.fiveMinutes}</p>}
              <p className="hint">Evidencia: {card.evidenceLevel}. Fuentes: {card.layers.sources.map((s, i) => <span key={s.url}>{i ? " · " : ""}<a href={s.url} target="_blank" rel="noreferrer">{s.label}</a></span>)}</p>
            </div>
          )}
          {card.kind === "explainer" && card.options && (
            <div data-testid="comparacion" role="group" aria-label="Opciones prácticas">
              <p className="hint">Opciones prácticas</p>
              <ul>{card.options.map((o: KnowledgeOptionView) => <li key={o.id}><strong>{o.label}.</strong> <span className="hint">Para: {o.forWhom} Ojo: {o.risks}</span></li>)}</ul>
              <p className="hint">La decisión es tuya.</p>
            </div>
          )}
          {isDecision && card.options && (
            <fieldset data-testid="decision-options">
              <legend>Elige cómo quieres hacerlo</legend>
              {card.options.map((o: KnowledgeOptionView) => (
                <label key={o.id} className="choice" style={{ opacity: o.eligible ? 1 : 0.6, alignItems: "flex-start" }}>
                  <input type="radio" name={`opt-${card.id}`} disabled={!o.eligible} checked={pick === o.id} onChange={() => setPick(o.id)} />
                  <span>
                    <strong>{o.label}</strong>{card.recommended?.optionId === o.id ? " · lo que haríamos nosotros" : ""}{card.state.decision === o.id ? " · tu elección" : ""}
                    <span className="hint" style={{ display: "block" }}>Esfuerzo {dots(o.effort)} · Precisión {dots(o.precision)}</span>
                    {o.eligible ? <span className="hint" style={{ display: "block" }}>{o.appEffect}</span> : <span className="hint" style={{ display: "block" }}>{o.unavailable}</span>}
                    {pick === o.id && o.eligible && <span className="hint" style={{ display: "block" }}>Para quién: {o.forWhom} · Riesgos: {o.risks}</span>}
                  </span>
                </label>
              ))}
              {card.recommended && <p className="hint">{card.recommended.why}</p>}
              {card.id === "dec_comida" && (pick === "calorias" || pick === "macros") && (
                <div className="chips" role="group" aria-label="Tu trabajo" data-testid="work-ask">
                  <span className="hint">¿Cómo es tu trabajo?</span>
                  {([["sentado", "Sentado"], ["de_pie", "De pie"], ["fisico", "Físico"]] as const).map(([k, l]) => <button key={k} className="chip" aria-pressed={work === k} onClick={() => { setWork(k); api("/energy/work", { method: "PUT", body: { work: k } }).catch(() => undefined); }}>{l}</button>)}
                </div>
              )}
              <div className="row">
                <button className="btn primary" disabled={!pick || decide.isPending} onClick={() => pick && decide.mutate({ option: pick })}>{decide.isPending ? <Loader size="inline" label="Guardando" /> : "Elijo esta"}</button>
                {card.state.decision && pick && pick !== card.state.decision && <button className="btn ghost" disabled={decide.isPending} onClick={() => decide.mutate({ option: pick, trial: true })}>Probar dos semanas</button>}
              </div>
              {done && <p role="status" className="status">Listo: {done}</p>}
              {decide.isError && <ErrorBox error={decide.error} />}
            </fieldset>
          )}
        </>
      )}
    </section>
  );
}

/** Biblioteca de decisiones y mitos con buscador. */
export default function Aprender() {
  const q = useKnowledge(); const nav = useNavigate(); const [params, setParams] = useSearchParams();
  const [text, setText] = useState(""); const [kind, setKind] = useState<"todo" | "decision" | "myth" | "explainer">("todo");
  const open = params.get("ficha");
  const cards = useMemo(() => (q.data?.cards ?? []).filter((c) => (kind === "todo" || c.kind === kind) && (!text || norm(`${c.title} ${c.short}`).includes(norm(text)))), [q.data, text, kind]);
  if (q.isLoading) return <main className="shell"><Loader size="card" label="Cargando fichas" /></main>;
  if (q.error || !q.data) return <main className="shell"><ErrorBox error={q.error} onRetry={() => q.refetch()} /></main>;
  const ask = (c: KnowledgeCardView) => nav(`/coach?q=${encodeURIComponent(`Cuéntame más sobre: ${c.title}`)}`);
  const current = open ? q.data.cards.find((c) => c.id === open) : null;
  return (
    <main className="shell">
      <p className="label">Aprender</p>
      <h1>Aprende y elige.</h1>
      <p>Decisiones y mitos con respuestas cortas. Tú eliges y la app cambia en el momento. Aprender nunca bloquea entrenar.</p>
      {current ? (
        <>
          <button className="btn ghost" onClick={() => { params.delete("ficha"); setParams(params); }}>← Todas las fichas</button>
          <KnowledgeCard card={current} onAskCoach={ask} />
        </>
      ) : (
        <>
          <div className="field"><label htmlFor="ap-q">Buscar</label><input id="ap-q" type="search" value={text} onChange={(e) => setText(e.target.value)} placeholder="arroz, cardio, calorías…" autoComplete="off" /></div>
          <div className="chips" role="group" aria-label="Filtrar">
            {([["todo", "Todo"], ["decision", "Decisiones"], ["myth", "Mitos"], ["explainer", "Para entender"]] as const).map(([k, l]) => <button key={k} className="chip" aria-pressed={kind === k} onClick={() => setKind(k)}>{l}</button>)}
          </div>
          <ul style={{ listStyle: "none", padding: 0 }} aria-label="Fichas">
            {cards.map((c) => (
              <li key={c.id}><button className="btn ghost dish-btn card clay" data-testid="ficha-item" onClick={() => { params.set("ficha", c.id); setParams(params); }}>
                <span>{c.kind === "decision" ? <span className="verdict" data-verdict="decision">{c.state.decision ? "Elegida" : "Decisión"}</span> : c.kind === "explainer" ? <span className="verdict" data-verdict="depende">Para entender</span> : <span className="verdict" data-verdict={c.verdict ?? "mito"}>{c.verdict ? VERDICT_LABEL[c.verdict] : "Mito"}</span>} <strong>{c.title}</strong>
                  <span className="hint" style={{ display: "block" }}>{c.short}{c.state.resolvedAt ? " · resuelto" : ""}</span></span></button></li>
            ))}
            {cards.length === 0 && <li className="hint">No encontré fichas con eso. Prueba con otra palabra.</li>}
          </ul>
        </>
      )}
    </main>
  );
}
