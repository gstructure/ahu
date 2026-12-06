import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { useQueryClient } from "@tanstack/react-query";
import { api } from "./api";
import { useBase, type BaseRes } from "./hooks";

type Stone = BaseRes["stones"][number];
export interface StoneAction { label: string; to: string }

/** Moai de frente (el del diseño) sobre un círculo verde. */
function MoaiArt({ fill }: { fill: string }) {
  return (
    <svg width="220" height="196" viewBox="0 0 220 196" role="img" aria-label="Moai sobre su base de piedras" focusable="false">
      <circle cx="110" cy="96" r="88" fill="#1F5A45" />
      <g transform="translate(66 58) scale(0.88)">
        <rect x="12" y="34" width="13" height="42" rx="6" fill={fill} /><rect x="75" y="34" width="13" height="42" rx="6" fill={fill} />
        <rect x="20" y="2" width="60" height="138" rx="16" fill={fill} />
        <rect x="22" y="34" width="56" height="9" rx="4.5" fill="#0D1311" opacity="0.45" />
        <rect x="29" y="45" width="15" height="7" rx="3.5" fill="#0D1311" opacity="0.4" /><rect x="56" y="45" width="15" height="7" rx="3.5" fill="#0D1311" opacity="0.4" />
        <path d="M45 44 L55 44 L60 80 Q50 87 40 80 Z" fill="#FFFFFF" opacity="0.18" />
        <rect x="37" y="92" width="26" height="6" rx="3" fill="#0D1311" opacity="0.5" /><rect x="33" y="108" width="34" height="4" rx="2" fill="#0D1311" opacity="0.25" />
      </g>
    </svg>
  );
}

const longDay = (iso: string) => new Date(iso).toLocaleDateString("es-EC", { day: "numeric", month: "long", timeZone: "America/Guayaquil" });
/** «Aceptaste tu plan.» + fecha → «Aceptaste tu plan el 3 de diciembre.» */
const withDate = (because: string, iso: string) => `${because.replace(/\.$/, "")} el ${longDay(iso)}.`;

/** «Tu moai»: ocho piedras reales en 2×4; tocar una dice qué hiciste (o qué falta) y, si hay acción, lleva a ella. Sin puntos ni rachas. */
export function TuBase({ actions = {} }: { actions?: Partial<Record<string, StoneAction>> }) {
  const q = useBase(); const qc = useQueryClient();
  const b = q.data;
  const [first, setFirst] = useState(false);
  const complete = !!b?.complete; const seen = !!b?.celebrated;
  const next = useMemo(() => { const i = b?.stones.findIndex((s) => !s.at) ?? -1; return i < 0 ? 0 : i; }, [b]);
  const [pick, setPick] = useState<number | null>(null);
  // «¡Ahú!» una sola vez: el servidor recuerda que ya se celebró (no el navegador).
  useEffect(() => {
    if (!complete || seen) return;
    api<{ first: boolean }>("/base/celebrated", { method: "POST" }).then((r) => { if (r.first) setFirst(true); qc.invalidateQueries({ queryKey: ["base"] }); }).catch(() => undefined);
  }, [complete, seen, qc]);
  if (!b) return null;
  const i = pick ?? next; const cur: Stone = b.stones[i]!;
  const act = !cur.at ? actions[cur.id] : undefined;
  const tag = cur.at ? "PIEDRA PUESTA" : i === next ? "TU PRÓXIMA PIEDRA" : "PENDIENTE";
  return (
    <section aria-label="Tu moai" data-testid="tu-base" className="moai-sec">
      <div className="moai-top">
        <h1>Tu moai</h1>
        <span className="moai-chip" role="status"><span data-testid="stones">{b.earned} de {b.total}</span> piedras{first ? " · ¡Ahú!" : ""}</span>
      </div>
      <div className="moai-card">
        <MoaiArt fill={complete ? "#A8DDBF" : "#8C9A92"} />
        <div className="moai-stones stone-list" role="group" aria-label="Las ocho piedras">
          {b.stones.map((s, k) => (
            <button key={s.id} type="button" aria-pressed={k === i} aria-label={`${s.label}, ${s.at ? "puesta" : "pendiente"}`} onClick={() => setPick(k)}
              className={`stone ${s.at ? "on" : k === next ? "next" : "off"}`}>
              {s.at && <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#0D1311" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M5 12l5 5 9-10" /></svg>}
            </button>
          ))}
        </div>
        <p className="moai-hint">Cada cosa que haces es una piedra de tu base. Toca una.</p>
      </div>
      <div className="moai-detail" data-testid="stone-detail">
        <span className="moai-tag" style={{ color: cur.at ? "var(--menta)" : "var(--sol)" }}>{tag}</span>
        <p className="moai-title">{cur.label}</p>
        <p className="moai-body">{cur.at ? withDate(cur.because, cur.at) : cur.how}</p>
        {act && <Link className="btn primary" to={act.to}>{act.label}</Link>}
      </div>
      {b.earned === 0 && <p data-testid="base-primera" className="moai-hint" style={{ textAlign: "center" }}>Aquí se van quedando las cosas que haces. La primera llega con tu primera semana.</p>}
    </section>
  );
}
