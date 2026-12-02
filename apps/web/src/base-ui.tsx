import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import type { KnowledgeCardView } from "./api";
import { MOAI_PATH } from "./loader";

/** Piedras del ahu: una por decisión tomada y una por mito resuelto. Con 8, la base está completa y el moai se levanta. */
export const BASE_STONES = 8;
export const stonesOf = (cards: readonly KnowledgeCardView[]): { earned: KnowledgeCardView[]; pending: KnowledgeCardView[] } => {
  const earned = cards.filter((c) => (c.kind === "decision" ? !!c.state.decision : !!c.state.resolvedAt));
  return { earned, pending: cards.filter((c) => !earned.includes(c)) };
};

/** Visualización del ahu con la geometría oficial del moai (la del loader). Sin puntos ni rachas: solo piedras. */
export function TuBase({ cards }: { cards: readonly KnowledgeCardView[] }) {
  const { earned, pending } = stonesOf(cards);
  const n = Math.min(BASE_STONES, earned.length);
  const complete = n >= BASE_STONES;
  const [celebrate, setCelebrate] = useState(false);
  useEffect(() => {
    if (!complete) return;
    try { if (localStorage.getItem("ahu.base.celebrated") === "1") return; localStorage.setItem("ahu.base.celebrated", "1"); } catch { /* sin almacenamiento */ }
    setCelebrate(true); // «¡Ahú!» una sola vez
  }, [complete]);
  const optionLabel = (c: KnowledgeCardView) => c.options?.find((o) => o.id === c.state.decision)?.label ?? "";
  const day = (iso: string | null) => (iso ? new Date(iso).toLocaleDateString("es-EC", { day: "numeric", month: "short" }) : "");
  return (
    <section className="card" aria-label="Tu base" data-testid="tu-base">
      <p className="label">Tu base</p>
      <svg viewBox="0 0 100 100" role="img" aria-label={complete ? "Tu base está completa y el moai se levantó" : `Tu base: ${n} de ${BASE_STONES} piedras`} style={{ width: 160, display: "block", margin: "0 auto" }}>
        {Array.from({ length: BASE_STONES }, (_, i) => (
          <rect key={i} x={22 + i * 7} y={78} width={6} height={9} rx={2} fill={i < n ? "var(--selva)" : "var(--selva-suave)"} stroke="var(--selva)" strokeWidth={0.6} />
        ))}
        <g style={{ transform: `translateY(${complete ? 0 : 14}px)`, opacity: complete ? 1 : 0.18, transition: "transform .8s ease, opacity .8s ease" }}>
          <path d={MOAI_PATH} fill="var(--selva)" />
        </g>
      </svg>
      <p style={{ textAlign: "center", margin: "4px 0" }}><strong data-testid="stones">{n} de {BASE_STONES}</strong> piedras{celebrate ? " · ¡Ahú!" : complete ? " · base completa" : ""}</p>
      <p className="hint" style={{ textAlign: "center" }}>Cada decisión que tomas y cada mito que resuelves suma una piedra. Sin puntos ni rachas.</p>
      {earned.length > 0 && (
        <>
          <h3>Tus decisiones</h3>
          <ul style={{ paddingLeft: 18 }}>{earned.map((c) => <li key={c.id}>{c.kind === "decision" ? <><strong>{c.title}</strong> → {optionLabel(c)} <span className="hint">({day(c.state.decidedAt)})</span></> : <>{c.title} <span className="hint">(resuelto {day(c.state.resolvedAt)})</span></>}</li>)}</ul>
        </>
      )}
      {pending.length > 0 && (
        <>
          <h3>Por explorar</h3>
          <ul style={{ paddingLeft: 18 }}>{pending.slice(0, 6).map((c) => <li key={c.id}><Link to={`/coach?vista=aprender&ficha=${c.id}`}>{c.title}</Link></li>)}</ul>
        </>
      )}
    </section>
  );
}
