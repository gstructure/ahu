import { Suspense, lazy, useEffect, useRef, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { api, ApiError, newKey, type CoachProposal, type CoachReply, type HelpResource, type MemoryCandidate } from "../api";
import { HelpResources, PlateCard, PlateHintView } from "../components";
import { useCoach, useCoachGreeting } from "../hooks";
import { PREVIEW } from "@ahu-preview";
import { Loader } from "../loader";
const Aprender = lazy(() => import("./Aprender"));
import { Choice, ErrorBox, Loading } from "../ui";

type Item =
  | { id: string; role: "user" | "coach"; text: string; failed?: boolean; plateCard?: import("../api").PlateCardT | null; plateHint?: import("../api").PlateHint | null; action?: { label: string; to: string } | null; quick?: readonly string[] | null; knowledgeCard?: { id: string; title: string; verdict: string | null; short: string; kind: string } | null }
  | { id: string; role: "safety"; text: string; resources: HelpResource[]; disclaimer: string | null };

let seq = 0; const uid = () => `l${++seq}`;

function friendlyError(e: unknown): string {
  if (e instanceof ApiError) {
    if (e.code === "COACH_DAILY_LIMIT") return (e.body as { text?: string })?.text ?? "Hoy llegamos al límite de mensajes con el coach. Mañana seguimos.";
    if (e.status === 429) return "Estás escribiendo muy rápido. Espera un momento y vuelve a intentarlo.";
    if (e.code === "COACH_UNAVAILABLE") return (e.body as { text?: string })?.text ?? "El coach no respondió. Puedes volver a intentarlo.";
    if (e.code === "COACH_NOT_CONFIGURED") return "El coach no está disponible todavía.";
    if (e.status === 0) return "No pudimos conectar. Revisa tu conexión.";
  }
  return "Algo no salió como esperábamos. Tu entrenamiento y tu historial siguen disponibles.";
}


function Hablar() {
  const { data: st, isLoading, error, refetch } = useCoach();
  const qc = useQueryClient();
  const [params] = useSearchParams();
  const greet = useCoachGreeting(params.get("desde"), !!st);
  const greeting = greet.data?.text ?? "";
  const [items, setItems] = useState<Item[] | null>(null);
  const [draft, setDraft] = useState(() => new URLSearchParams(window.location.hash.split("?")[1] ?? window.location.search).get("q") ?? "");
  const [proposals, setProposals] = useState<CoachProposal[]>([]);
  const [candidates, setCandidates] = useState<MemoryCandidate[]>([]);
      const [sendError, setSendError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const msgRef = useRef<HTMLInputElement>(null);
  const [vista, setVista] = useState<"hoy" | "lista" | string>("hoy"); // «Anteriores»: la lista de días o un día (solo lectura)
  const keys = useRef<Record<string, string>>({});
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => { if (st && items === null) { setItems(st.messages.map((m) => ({ id: m.id, role: m.role, text: m.text }))); setProposals(st.proposals); } }, [st, items]);
  // Un día sin mensajes abre arriba (fecha, saludo y atajos); solo se baja cuando ya hay conversación.
  useEffect(() => { if ((items ?? []).length > 0) endRef.current?.scrollIntoView?.({ block: "end" }); }, [items]);

  const consent = useMutation({
    mutationFn: (v: { kind: "coach_ai" | "coach_memory"; accepted: boolean }) => api("/coach/consent", { method: "POST", body: v }),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["coach"] }); },
  });
  const send = useMutation({
    mutationFn: (v: { text: string; id?: string }) => api<CoachReply>("/coach/message", { method: "POST", body: { text: v.text } }),
    // El mensaje de la persona se ve apenas lo envía y nunca desaparece: si falla, se queda con «No se envió · Reintentar».
    onMutate: (v) => {
      setSendError(null); setDraft("");
      const id = v.id ?? uid();
      setItems((l) => v.id ? (l ?? []).map((m) => m.id === id ? { ...m, failed: false } : m) : [...(l ?? []), { id, role: "user", text: v.text }]);
      return { id };
    },
    onSuccess: (r) => {
      if (r.kind === "reply") {
        setItems((l) => [...(l ?? []), { id: uid(), role: "coach", text: r.text, plateCard: r.plateCard, plateHint: r.plateHint, action: r.action ?? null, quick: r.quick ?? null, knowledgeCard: r.knowledgeCard ?? null }]);
        if (r.proposal) setProposals([r.proposal]);
        setCandidates(r.memoryCandidates);
      } else {
        // Seguridad y modo de acompañamiento: texto fijo + ayuda con enlaces tel:. Estos mensajes no se guardan.
        setItems((l) => [...(l ?? []), { id: uid(), role: "safety", text: r.text, resources: r.resources, disclaimer: r.disclaimer }]);
        setProposals([]); setCandidates([]); qc.invalidateQueries({ queryKey: ["protection"] }); qc.invalidateQueries({ queryKey: ["coach"] });
      }
    },
    onError: (e, _v, ctx) => {
      // Solo se explica aparte lo que la persona puede entender y no se arregla reintentando (límite diario, ir muy rápido).
      setSendError(e instanceof ApiError && (e.code === "COACH_DAILY_LIMIT" || e.status === 429) ? friendlyError(e) : null);
      setItems((l) => (l ?? []).map((m) => m.id === ctx?.id && m.role === "user" ? { ...m, failed: true } : m));
      if (e instanceof ApiError && e.code === "CONSENT_REQUIRED") refetch();
    },
  });
  const accept = useMutation({
    mutationFn: (p: CoachProposal) => api(`/coach/proposals/${p.id}/accept`, { method: "POST", idempotencyKey: (keys.current[p.id] ??= newKey()) }),
    onSuccess: (_r, p) => {
      setProposals((l) => l.filter((x) => x.id !== p.id));
      // Solo ahora, con la confirmación del sistema, se dice que se aplicó.
      setNotice(p.kind === "save_agreement" ? "Hecho: guardamos el acuerdo." : "Hecho: tu programa se actualizó y el plan anterior quedó en el historial.");
      qc.invalidateQueries();
    },
    onError: (e) => {
      const code = e instanceof ApiError ? e.code : "";
      setNotice(code === "STALE_PROPOSAL" ? "Tu plan cambió desde esa propuesta. Pídeme el cambio otra vez y lo revisamos."
        : code === "NOT_APPLICABLE" ? "Con ese cambio no tenemos una sesión completa para tu caso, así que tu plan sigue igual."
        : code === "PAUSED_BY_PROTECTION" ? "Por ahora no aplicamos cambios al plan. Tu plan sigue igual."
        : code === "CONSENT_REQUIRED" ? "Para guardar acuerdos necesitamos tu permiso de memoria (en «Privacidad»)."
        : "No pudimos aplicar el cambio. Tu programa sigue como estaba.");
    },
  });
  const dismiss = useMutation({ mutationFn: (p: CoachProposal) => api(`/coach/proposals/${p.id}/dismiss`, { method: "POST" }), onSuccess: (_r, p) => setProposals((l) => l.filter((x) => x.id !== p.id)) });
  const saveMem = useMutation({
    mutationFn: (c: MemoryCandidate) => api("/coach/memory", { method: "POST", body: c }),
    onSuccess: (_r, c) => { setCandidates((l) => l.filter((x) => x.text !== c.text)); qc.invalidateQueries({ queryKey: ["coach"] }); },
  });

  if (isLoading) return <main className="shell"><Loading /></main>;
  if (error || !st) return <main className="shell"><ErrorBox error={error} onRetry={() => refetch()} /></main>;
  if (!st.available) return <main className="shell"><h1>El coach está descansando</h1><p>Tu entrenamiento y tu historial siguen funcionando.</p><Link className="btn primary" to="/">Volver a Hoy</Link></main>;

  const hasConsent = st.consents.coach_ai;
  const paused = st.mode !== "standard";
  const fecha = new Date(`${st.date}T12:00:00Z`).toLocaleDateString("es-EC", { weekday: "long", day: "numeric", month: "long", timeZone: "UTC" }).replace(/^./, (c) => c.toUpperCase());
  const empty = (items ?? []).length === 0;
  const lastCoachId = [...(items ?? [])].reverse().find((m) => m.role === "coach")?.id;
  if (!hasConsent) {
    // Una sola pantalla: una frase y el botón. Quién procesa los datos y por cuánto tiempo vive en «Cómo cuidamos lo que escribes» (Privacidad).
    return (
      <main className="shell coach-activar" data-testid="coach-activacion" aria-labelledby="t-activar">
        <div className="coach-activar-avatar" aria-hidden="true"><svg width="44" height="60" viewBox="0 0 100 142"><rect x="12" y="34" width="13" height="42" rx="6" fill="#7CC6A0" /><rect x="75" y="34" width="13" height="42" rx="6" fill="#7CC6A0" /><rect x="20" y="2" width="60" height="138" rx="16" fill="#7CC6A0" /><rect x="26" y="26" width="48" height="6" rx="3" fill="#17402F" opacity=".55" /><rect x="42" y="66" width="16" height="5" rx="2.5" fill="#17402F" opacity=".55" /></svg></div>
        <h1 id="t-activar">Tu coach</h1>
        <p>Te ayuda con tu entreno, tu comida y los días difíciles. Usa inteligencia artificial y no reemplaza a un profesional de salud.</p>
        <button type="button" className="btn primary" disabled={consent.isPending} onClick={() => consent.mutate({ kind: "coach_ai", accepted: true })}>Hablar con mi coach</button>
        <Link to="/yo/privacidad#cuidamos">Cómo cuidamos lo que escribes</Link>
      </main>
    );
  }
  return (
    <main className="shell coach" data-testid="coach">
      <header className="coach-cab">
        <div><p className="fecha">{fecha}</p><h1>Coach</h1></div>
        {<button type="button" className="anteriores" aria-label="Conversaciones anteriores" aria-expanded={vista !== "hoy"} onClick={() => setVista(vista === "hoy" ? "lista" : "hoy")}>
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden="true"><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" /></svg>{vista === "hoy" ? "Anteriores" : "Hoy"}</button>}
      </header>
      {vista !== "hoy" ? <Anteriores vista={vista} setVista={setVista} /> : (<>
      {empty && (
        <div className="coach-hola">
          <div className="coach-avatar" aria-hidden="true"><svg width="34" height="46" viewBox="0 0 100 142"><rect x="12" y="34" width="13" height="42" rx="6" fill="#7CC6A0" /><rect x="75" y="34" width="13" height="42" rx="6" fill="#7CC6A0" /><rect x="20" y="2" width="60" height="138" rx="16" fill="#7CC6A0" /><rect x="22" y="34" width="56" height="9" rx="4.5" fill="#0D1311" opacity="0.45" /><rect x="29" y="45" width="15" height="7" rx="3.5" fill="#0D1311" opacity="0.4" /><rect x="56" y="45" width="15" height="7" rx="3.5" fill="#0D1311" opacity="0.4" /><path d="M45 44 L55 44 L60 80 Q50 87 40 80 Z" fill="#FFFFFF" opacity="0.18" /><rect x="37" y="92" width="26" height="6" rx="3" fill="#0D1311" opacity="0.5" /><rect x="33" y="108" width="34" height="4" rx="2" fill="#0D1311" opacity="0.25" /></svg></div>
          {greeting && <p className="coach-saludo" data-testid="coach-saludo">{greeting}</p>}
        </div>
      )}

      {empty && hasConsent && !paused && st.starters.length > 0 && (
        <section aria-label="O empieza por aquí" data-testid="atajos">
          <p className="coach-sub">O empieza por aquí</p>
          <div className="atajos">
            {st.starters.map((x) => (
              <button key={x.id} type="button" disabled={send.isPending} onClick={() => send.mutate({ text: x.label })}><span className="punto" style={{ background: x.color }} aria-hidden="true" /><span>{x.label}</span></button>
            ))}
          </div>
        </section>
      )}

      <div className="chat" role="log" aria-live="polite" aria-label="Conversación">
        {(items ?? []).map((m) => m.role === "safety" ? (
          <div key={m.id} className="bubble safety"><p>{m.text}</p><p className="hint">Este mensaje no se guarda en tu conversación.</p>
            <HelpResources resources={m.resources} disclaimer={m.disclaimer} /></div>
        ) : (
          <div key={m.id} className="coach-turn">
            <div className={`bubble ${m.role}`}>
              {m.text}
              {m.role === "coach" && m.quick && m.id === lastCoachId && <div className="coach-rapidos" data-testid="coach-rapidos">{m.quick.map((q) => <button key={q} type="button" className="chip" disabled={send.isPending} onClick={() => send.mutate({ text: q })}>{q}</button>)}</div>}
              {m.role === "coach" && m.action && <Link className="coach-accion" to={m.action.to} data-testid="coach-boton">{m.action.label}</Link>}
            </div>
            {m.role === "user" && m.failed && (
              <p className="no-enviado" role="alert" data-testid="no-enviado">No se envió · <button type="button" className="link-btn" data-testid="reintentar" disabled={send.isPending} onClick={() => send.mutate({ text: m.text, id: m.id })}>Reintentar</button></p>
            )}
            {m.role === "coach" && m.plateCard && <PlateCard card={m.plateCard} />}
            {m.role === "coach" && m.plateHint && <PlateHintView hint={m.plateHint} />}
            {m.role === "coach" && m.knowledgeCard && (
              <section className="card soft" aria-label={`Ficha: ${m.knowledgeCard.title}`} data-testid="chat-ficha">
                <p className="label">Ficha</p><p style={{ margin: "0 0 6px" }}><strong>{m.knowledgeCard.title}</strong></p><p className="hint">{m.knowledgeCard.short}</p>
                <Link className="btn select" to={`/coach?vista=aprender&ficha=${m.knowledgeCard.id}`}>Abrir ficha</Link>
              </section>
            )}
          </div>
        ))}
        {send.isPending && <div role="status" aria-label="El coach está escribiendo" style={{ padding: "6px 0" }}><Loader size="inline" label="El coach está escribiendo" /></div>}
        <div ref={endRef} />
      </div>

      {notice && <div className="status" role="status">{notice} <button className="btn ghost" onClick={() => setNotice(null)}>Entendido</button></div>}

      {proposals.map((p) => (
        <section key={p.id} className="card soft" aria-label="Propuesta del coach">
          <p className="label">Propuesta · nada cambia hasta que aceptes</p>
          <p>{p.summary}</p>
          <div className="row">
            <button className="btn select" disabled={accept.isPending} onClick={() => accept.mutate(p)}>Aceptar</button>
            <button className="btn ghost" onClick={() => dismiss.mutate(p)}>Mantener como está</button>
          </div>
        </section>
      ))}

      {candidates.slice(0, 1).map((c) => (
        <section key={c.text} className="card soft" aria-label="¿Lo recuerdo?" data-testid="memory-chip">
          <p className="label">Esto es lo que guardaría</p>
          <p style={{ marginTop: 0 }}><strong>«{c.text}»</strong></p>
          {!st.consents.coach_memory && <details className="panel"><summary>Qué permites al guardarlo</summary><p>{st.consentTexts.coach_memory.text}</p></details>}
          <div className="stack">
            <button className="btn select" disabled={saveMem.isPending || consent.isPending} onClick={async () => { if (!st.consents.coach_memory) await consent.mutateAsync({ kind: "coach_memory", accepted: true }); saveMem.mutate(c); }}>Permitir y guardar esto</button>
            <button className="btn ghost" onClick={() => { setCandidates((l) => l.filter((x) => x.text !== c.text)); setNotice("Listo: no lo guardamos. Como ya lo escribiste en esta conversación, el coach puede verlo mientras la conversación siga abierta."); }}>Solo para esta conversación</button>
          </div>
        </section>
      ))}

      {paused && <div className="status" role="note">Por ahora estoy en modo de acompañamiento: no hago propuestas ni ajustes. Tu entrenamiento y tu historial siguen disponibles.</div>}
      {paused && st.mode === "support_only" && <HelpResources resources={st.resources} disclaimer={st.disclaimer} />}

      <form className="coach-campo" onSubmit={(e) => { e.preventDefault(); if (!draft.trim() || send.isPending || !hasConsent) return; send.mutate({ text: draft.trim() }); }}>
        <label className="campo-pildora">
          <span className="sr-only">Escribe tu mensaje</span>
          <input type="text" ref={msgRef} maxLength={1500} value={draft} placeholder="Escríbele a tu coach" onChange={(e) => setDraft(e.target.value)} autoComplete="off" />
          <button type="submit" aria-label="Enviar" disabled={!draft.trim() || send.isPending || !hasConsent}>
            {send.isPending ? <Loader size="inline" label="Esperando al coach" /> : <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6" /></svg>}
          </button>
        </label>
        {sendError && <div className="status" role="alert" style={{ marginTop: 8 }}>{sendError}</div>}
      </form>

      </>)}
    </main>
  );
}

/** «Anteriores»: los días con conversación (solo lectura). La memoria del coach sigue siendo una sola. */
function Anteriores({ vista, setVista }: { vista: string; setVista: (v: string) => void }) {
  const days = useQuery({ queryKey: ["coach-days"], queryFn: () => api<{ days: { day: string; count: number; first: string }[] }>("/coach/days") });
  const one = useQuery({ queryKey: ["coach-day", vista], queryFn: () => api<{ day: string; messages: { id: string; role: "user" | "coach"; text: string }[] }>(`/coach/day/${vista}`), enabled: vista !== "lista" });
  const lab = (d: string) => new Date(`${d}T12:00:00Z`).toLocaleDateString("es-EC", { weekday: "long", day: "numeric", month: "long", timeZone: "UTC" }).replace(/^./, (c) => c.toUpperCase());
  if (vista === "lista") {
    if (days.isLoading) return <Loading />;
    const list = days.data?.days ?? [];
    return (
      <section aria-label="Conversaciones anteriores" data-testid="anteriores">
        <p className="coach-sub">Conversaciones anteriores</p>
        {list.length === 0 ? <p className="hint">Aquí aparecerán las conversaciones de otros días.</p> : (
          <ul className="anteriores-lista">{list.map((d) => <li key={d.day}><button type="button" onClick={() => setVista(d.day)}><strong>{lab(d.day)}</strong><span>{d.first} · {d.count} mensaje{d.count === 1 ? "" : "s"}</span></button></li>)}</ul>
        )}
      </section>
    );
  }
  return (
    <section aria-label={lab(vista)} data-testid="dia-anterior">
      <p className="coach-sub"><button type="button" className="linkish" onClick={() => setVista("lista")}>‹ Anteriores</button> · {lab(vista)}</p>
      {one.isLoading ? <Loading /> : <div className="chat">{(one.data?.messages ?? []).map((m) => <div key={m.id} className={`bubble ${m.role}`}>{m.text}</div>)}</div>}
      <p className="hint">Es solo lectura: la conversación de hoy sigue en «Hoy».</p>
    </section>
  );
}


/** Coach: la conversación de hoy. «Aprender» (fichas de decisiones y mitos) se abre desde un enlace y vuelve con «‹ Coach». */
export default function CoachPage() {
  const [params] = useSearchParams();
  if (params.get("vista") === "aprender") {
    return (
      <>
        <div className="shell" style={{ paddingBottom: 0 }}><p className="label"><Link to="/coach">‹ Coach</Link></p></div>
        <Suspense fallback={<Loader size="screen" label="Un momento" />}><Aprender /></Suspense>
      </>
    );
  }
  return <Hablar />;
}
