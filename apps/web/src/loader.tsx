import { useId } from "react";

/**
 * Animación de carga de Ahú: «el ahu armándose». Usa la geometría EXACTA del Monolito oficial (src/brand/ahu-icono.svg):
 * la base (rect 22,76 56×9, rx 4,5) aparece en tres tramos y el moai (el trazo oficial) sube encima.
 * Tamaños: «screen» (pantalla completa), «card» (dentro de una tarjeta) e «inline» (dentro de un botón).
 * Respeta prefers-reduced-motion (ver theme.css): sin movimiento, se ve armado.
 */
export const MOAI_PATH = "M36 76 V32 C36 25 41 21 48 21 H60 V31 H65 L70 50 H63 V55 H66 V62 H61 V76 Z";
const BASE = { x: 22, y: 76, width: 56, height: 9, rx: 4.5 } as const;

/** Dibujo decorativo: el texto del aviso ya lo dice (se anuncia una sola vez). */
function Ahu({ size }: { size: number }) {
  const id = useId().replace(/:/g, "");
  const third = BASE.width / 3;
  return (
    <svg className="ahu-loader" viewBox="18 16 64 74" width={size} height={size * (74 / 64)} aria-hidden="true" focusable="false">
      <defs>{[0, 1, 2].map((i) => <clipPath key={i} id={`${id}-c${i}`}><rect x={BASE.x + i * third} y={BASE.y} width={third + (i === 2 ? 0 : 0.01)} height={BASE.height} /></clipPath>)}</defs>
      {[0, 1, 2].map((i) => <rect key={i} className={`ahu-block b${i}`} x={BASE.x} y={BASE.y} width={BASE.width} height={BASE.height} rx={BASE.rx} clipPath={`url(#${id}-c${i})`} />)}
      <path className="ahu-moai" d={MOAI_PATH} />
    </svg>
  );
}

export type LoaderSize = "screen" | "card" | "inline";
export function Loader({ size = "card", label = "Un momento" }: { size?: LoaderSize; label?: string }) {
  if (size === "inline") return <span className="loader-inline" role="status"><Ahu size={18} /><span className="sr">{label}</span></span>;
  if (size === "card") return <div className="loader-card" role="status" aria-live="polite"><Ahu size={44} /><span className="hint">{label}…</span></div>;
  return <div className="loader-screen" role="status" aria-live="polite"><Ahu size={96} /><p className="label">{label}</p></div>;
}

/** Pasos REALES del servidor: cada uno se marca cuando su petición responde (nada de esperas inventadas). */
export function LoaderSteps({ steps }: { steps: { label: string; done: boolean }[] }) {
  const current = steps.findIndex((s) => !s.done);
  return (
    <ol className="loader-steps" aria-label="Pasos">
      {steps.map((s, i) => (
        <li key={s.label} className={s.done ? "done" : i === current ? "now" : ""}>
          <span aria-hidden="true">{s.done ? "✓" : i === current ? "•" : "○"}</span> {s.label}{s.done && <span className="sr"> (hecho)</span>}
        </li>
      ))}
    </ol>
  );
}
