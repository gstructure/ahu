import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { api, ApiError, newKey, type CoachProposal, type CoachReply, type HelpResource, type MemoryCandidate } from "../api";
import { HelpResources, PlateCard, PlateHintView } from "../components";
import { useCoach } from "../hooks";
import { Choice, ErrorBox, Loading } from "../ui";

type Item =
  | { id: string; role: "user" | "coach"; text: string; plateCard?: import("../api").PlateCardT | null; plateHint?: import("../api").PlateHint | null }
  | { id: string; role: "safety"; text: string; resources: HelpResource[]; disclaimer: string | null };

let seq = 0; const uid = () => `l${++seq}`;

function friendlyError(e: unknown): string {
  if (e instanceof ApiError) {
    if (e.status === 429) return "Estás escribiendo muy rápido. Espera un momento y vuelve a intentarlo.";
    if (e.code === "COACH_UNAVAILABLE") return (e.body as { text?: string })?.text ?? "El coach no respondió. Puedes volver a intentarlo.";
    if (e.code === "COACH_NOT_CONFIGURED") return "El coach no está disponible todavía.";
    if (e.status === 0) return "No pudimos conectar. Revisa tu conexión.";
  }
  return "Algo no salió como esperábamos. Tu entrenamiento y tu historial siguen disponibles.";
}

export default function CoachPage() {
  const { data: st, isLoading, error, refetch } = useCoach();
  const qc = useQueryClient();
  const [items, setItems] = useState<Item[] | null>(null);
  const [draft, setDraft] = useState("");
  const [proposals, setProposals] = useState<CoachProposal[]>([]);
  const [candidates, setCandidates] = useState<MemoryCandidate[]>([]);
  const [pendingMem, setPendingMem] = useState<MemoryCandidate | null>(null);
  const [consentAi, setConsentAi] = useState(false);
  const [consentMem, setConsentMem] = useState(false);
  const [sendError, setSendError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const keys = useRef<Record<string, string>>({});
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => { if (st && items === null) { setItems(st.messages.map((m) => ({ id: m.id, role: m.role, text: m.text }))); setProposals(st.proposals); } }, [st, items]);
  useEffect(() => { endRef.current?.scrollIntoView?.({ block: "end" }); }, [items]);

  const consent = useMutation({
    mutationFn: (v: { kind: "coach_ai" | "coach_memory"; accepted: boolean }) => api("/coach/consent", { method: "POST", body: v }),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["coach"] }); },
  });
  const send = useMutation({
    mutationFn: (text: string) => api<CoachReply>("/coach/message", { method: "POST", body: { text } }),
    onMutate: (text) => { setSendError(null); setItems((l) => [...(l ?? []), { id: uid(), role: "user", text }]); setDraft(""); },
    onSuccess: (r) => {
      if (r.kind === "reply") {
        setItems((l) => [...(l ?? []), { id: uid(), role: "coach", text: r.text, plateCard: r.plateCard, plateHint: r.plateHint }]);
        if (r.proposal) setProposals([r.proposal]);
        setCandidates(r.memoryCandidates);
      } else {
        // Seguridad y modo de acompañamiento: texto fijo + ayuda con enlaces tel:. Estos mensajes no se guardan.
        setItems((l) => [...(l ?? []), { id: uid(), role: "safety", text: r.text, resources: r.resources, disclaimer: r.disclaimer }]);
        setProposals([]); setCandidates([]); qc.invalidateQueries({ queryKey: ["protection"] }); qc.invalidateQueries({ queryKey: ["coach"] });
      }
    },
    onError: (e, text) => { setSendError(friendlyError(e)); setItems((l) => (l ?? []).slice(0, -1)); setDraft(text); if (e instanceof ApiError && e.code === "CONSENT_REQUIRED") refetch(); },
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
    onSuccess: (_r, c) => { setCandidates((l) => l.filter((x) => x.text !== c.text)); setPendingMem(null); qc.invalidateQueries({ queryKey: ["coach"] }); },
  });
  const delMem = useMutation({ mutationFn: (id: string) => api(`/coach/memory/${id}`, { method: "DELETE" }), onSuccess: () => qc.invalidateQueries({ queryKey: ["coach"] }) });
  const wipe = useMutation({ mutationFn: () => api("/coach/conversation", { method: "DELETE" }), onSuccess: () => { setItems([]); setProposals([]); setCandidates([]); qc.invalidateQueries({ queryKey: ["coach"] }); } });

  if (isLoading) return <main className="shell"><Loading /></main>;
  if (error || !st) return <main className="shell"><ErrorBox error={error} onRetry={() => refetch()} /></main>;
  if (!st.available) return <main className="shell"><h1>El coach aún no está disponible</h1><p>Tu entrenamiento y tu historial siguen funcionando.</p><Link className="btn primary" to="/">Volver a Hoy</Link></main>;

  // Presentación y consentimiento antes del primer mensaje (caja sin marcar).
  if (!st.consents.coach_ai) {
    return (
      <main className="shell">
        {st.provider === "demo" && <div className="status" role="note">Respuestas de demostración: este coach aún no usa un modelo real.</div>}
        <p className="label">Coach</p>
        <h1>Hablemos de tu semana.</h1>
        <p>{st.intro}</p>
        <section className="card soft" aria-labelledby="cc"><h2 id="cc">Antes de empezar</h2><p>{st.consentTexts.coach_ai.text}</p>
          <p className="hint">{st.disclaimer}</p>
          <Choice type="checkbox" name="coach-ai" checked={consentAi} onChange={setConsentAi}>{st.consentTexts.coach_ai.label}</Choice></section>
        {consent.isError && <ErrorBox error={consent.error} />}
        <button className="btn primary" disabled={!consentAi || consent.isPending} onClick={() => consent.mutate({ kind: "coach_ai", accepted: true })}>Empezar a hablar con el coach</button>
        <p style={{ marginTop: 12 }}><Link className="btn ghost" to="/">Ahora no</Link></p>
      </main>
    );
  }

  const paused = st.mode !== "standard";
  return (
    <main className="shell">
      {st.provider === "demo" && <div className="status" role="note">Respuestas de demostración: este coach aún no usa un modelo real.</div>}
      <p className="label">Coach</p>
      <h1>Hablemos de tu semana.</h1>
      {(items ?? []).length === 0 && <p>{st.intro}</p>}

      <div className="chat" role="log" aria-live="polite" aria-label="Conversación">
        {(items ?? []).map((m) => m.role === "safety" ? (
          <div key={m.id} className="bubble safety"><p>{m.text}</p><p className="hint">Este mensaje no se guarda en tu conversación.</p>
            <HelpResources resources={m.resources} disclaimer={m.disclaimer} /></div>
        ) : (
          <div key={m.id} className="coach-turn">
            <div className={`bubble ${m.role}`}>{m.text}</div>
            {m.role === "coach" && m.plateCard && <PlateCard card={m.plateCard} />}
            {m.role === "coach" && m.plateHint && <PlateHintView hint={m.plateHint} />}
          </div>
        ))}
        {send.isPending && <p role="status" className="hint">El coach está escribiendo…</p>}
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

      {candidates.map((c) => (
        <section key={c.text} className="card clay" aria-label="Memoria">
          <p>¿Quieres que recuerde esto? <strong>«{c.text}»</strong></p>
          <div className="row">
            <button className="btn select" disabled={saveMem.isPending} onClick={() => (st.consents.coach_memory ? saveMem.mutate(c) : setPendingMem(c))}>Sí, recordarlo</button>
            <button className="btn ghost" onClick={() => setCandidates((l) => l.filter((x) => x.text !== c.text))}>No</button>
          </div>
        </section>
      ))}
      {pendingMem && (
        <section className="card soft" aria-label="Permiso de memoria">
          <p>{st.consentTexts.coach_memory.text}</p>
          <Choice type="checkbox" name="coach-mem" checked={consentMem} onChange={setConsentMem}>{st.consentTexts.coach_memory.label}</Choice>
          <button className="btn select" disabled={!consentMem || saveMem.isPending} onClick={async () => { await consent.mutateAsync({ kind: "coach_memory", accepted: true }); saveMem.mutate(pendingMem); }}>Aceptar y recordarlo</button>
        </section>
      )}

      {paused && <div className="status" role="note">Por ahora estoy en modo de acompañamiento: no hago propuestas ni ajustes. Tu entrenamiento y tu historial siguen disponibles.</div>}
      {paused && st.mode === "support_only" && <HelpResources resources={st.resources} disclaimer={st.disclaimer} />}

      <form onSubmit={(e) => { e.preventDefault(); if (draft.trim() && !send.isPending) send.mutate(draft.trim()); }}>
        <label htmlFor="msg"><strong>Escribe tu mensaje</strong></label>
        <textarea id="msg" maxLength={1500} value={draft} onChange={(e) => setDraft(e.target.value)} />
        {sendError && <div className="status" role="alert" style={{ marginTop: 8 }}>{sendError}</div>}
        <button className="btn primary" style={{ marginTop: 10 }} disabled={!draft.trim() || send.isPending}>{send.isPending ? "Enviando…" : "Enviar"}</button>
        <p className="hint" style={{ marginTop: 10 }}>{st.disclaimer} El coach es una IA y puede equivocarse. Tú decides qué cambios aplicar.</p>
      </form>

      <details className="panel">
        <summary>Privacidad y lo que recuerda el coach</summary>
        <p className="hint">Guardamos la conversación 30 días. Puedes borrarla y retirar tus permisos cuando quieras.</p>
        <h3>Lo que recuerda</h3>
        {st.memory.length === 0 ? <p className="hint">Nada por ahora.</p> : (
          <ul style={{ paddingLeft: 18 }}>{st.memory.map((m) => <li key={m.id}>{m.text} <span className="hint">({m.kind === "agreement" ? "acuerdo" : m.kind === "preference" ? "preferencia" : "contexto"})</span>{" "}
            <button className="btn ghost" onClick={() => delMem.mutate(m.id)} aria-label={`Borrar: ${m.text}`}>Borrar</button></li>)}</ul>
        )}
        <div className="row">
          <button className="btn ghost" onClick={() => wipe.mutate()} disabled={wipe.isPending}>Borrar la conversación</button>
          {st.consents.coach_memory && <button className="btn ghost" onClick={() => consent.mutate({ kind: "coach_memory", accepted: false })}>Retirar permiso de memoria</button>}
          <button className="btn ghost" onClick={() => consent.mutate({ kind: "coach_ai", accepted: false })}>Retirar permiso del coach</button>
        </div>
      </details>
    </main>
  );
}
