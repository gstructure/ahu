import { useEffect, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { api } from "./api";
import { useBase } from "./hooks";
import { MOAI_PATH } from "./loader";

/** Visualización del ahu con la geometría oficial del moai (la del loader). Sin puntos ni rachas: ocho piedras reales. */
export function TuBase() {
  const q = useBase(); const qc = useQueryClient();
  const b = q.data; const [open, setOpen] = useState<string | null>(null);
  const [first, setFirst] = useState(false);
  const complete = !!b?.complete; const seen = !!b?.celebrated;
  // «¡Ahú!» una sola vez: el servidor recuerda que ya se celebró (no el navegador).
  useEffect(() => {
    if (!complete || seen) return;
    api<{ first: boolean }>("/base/celebrated", { method: "POST" }).then((r) => { if (r.first) setFirst(true); qc.invalidateQueries({ queryKey: ["base"] }); }).catch(() => undefined);
  }, [complete, seen, qc]);
  if (!b) return null;
  const day = (iso: string | null) => (iso ? new Date(iso).toLocaleDateString("es-EC", { day: "numeric", month: "long", timeZone: "America/Guayaquil" }) : "");
  const cur = b.stones.find((s) => s.id === open);
  return (
    <section className="card" aria-label="Tu base" data-testid="tu-base">
      <p className="label">Tu base</p>
      <svg viewBox="0 0 100 100" aria-hidden="true" focusable="false" style={{ width: "min(100%, 15rem)", display: "block", margin: "0 auto" }}>
        {b.stones.map((s, i) => <rect key={s.id} x={22 + i * 7} y={78} width={6} height={9} rx={2} fill={s.at ? "var(--selva)" : "var(--selva-suave)"} stroke="var(--selva)" strokeWidth={0.6} />)}
        <g style={{ transform: `translateY(${complete ? 0 : 14}px)`, opacity: complete ? 1 : 0.18, transition: "transform .8s ease, opacity .8s ease" }}><path d={MOAI_PATH} fill="var(--selva)" /></g>
      </svg>
      <p style={{ textAlign: "center", margin: "4px 0" }} role="status"><strong data-testid="stones">{b.earned} de {b.total}</strong> piedras{first ? " · ¡Ahú!" : complete ? " · base completa" : ""}</p>
      <ul className="stone-list" aria-label="Las ocho piedras" style={{ listStyle: "none", padding: 0 }}>
        {b.stones.map((s) => (
          <li key={s.id}>
            <button className="btn ghost dish-btn" aria-expanded={open === s.id} onClick={() => setOpen(open === s.id ? null : s.id)}>
              <span aria-hidden="true">{s.at ? "◆" : "◇"}</span> <span><strong>{s.label}</strong>{s.at && <span className="hint"> · {day(s.at)}</span>}</span>
            </button>
            {cur?.id === s.id && <p className="card soft" data-testid="stone-detail" style={{ marginTop: 4 }}>{s.at ? `${day(s.at)}: ${s.because}` : s.how}</p>}
          </li>
        ))}
      </ul>
      {b.earned === 0 && <p data-testid="base-primera" style={{ textAlign: "center", margin: "0 0 8px" }}>Aquí se van quedando las cosas que haces. La primera llega con tu primera semana.</p>}
      <p className="hint">Sin puntos ni rachas: cada piedra es algo que de verdad hiciste.</p>
    </section>
  );
}
