import { useEffect, useRef } from "react";
import { useDay, type DayEntry, type DayView } from "../hooks";
import { dayParts, handWord } from "../today/ComidaHoy";

const fmt = (n: number) => n.toLocaleString("es-EC", { maximumFractionDigits: 0 });
const half = (n: number) => String(n).replace(".", ",");
const SAVED: Record<DayEntry["moment"], string> = { desayuno: "guardado", almuerzo: "guardado", merienda: "guardada", piqueo: "guardado" };

/** Las cajas del plato recién anotado: cifras o manos, según cómo la persona ve su comida (el servidor decide qué envía). */
export function entryBoxes(e: DayEntry): { label: string; value: string }[] {
  if (e.hands) return [{ label: handWord(e.hands.palmas, "palma", "palmas"), value: half(e.hands.palmas) }, { label: handWord(e.hands.punos, "puño", "puños"), value: half(e.hands.punos) }, { label: handWord(e.hands.pulgares, "pulgar", "pulgares"), value: half(e.hands.pulgares) }];
  return [{ label: "kcal", value: fmt(e.kcal ?? 0) }, { label: "proteína", value: `${fmt(e.proteinG ?? 0)} g` }, { label: "carbos", value: `${fmt(e.carbsG ?? 0)} g` }, { label: "grasa", value: `${fmt(e.fatG ?? 0)} g` }];
}

/** Barra del día: lo anterior en verde claro, esta comida en ámbar. */
function BarraDia({ d, e }: { d: DayView; e: DayEntry }) {
  const mine = d.mode === "numeros" ? (e.kcal ?? 0) : (e.hands?.palmas ?? 0);
  const total = d.mode === "numeros" ? d.eaten.kcal : d.eaten.palmas;
  const goal = d.mode === "numeros" ? d.target.kcal : d.goal.palmas;
  const pct = (n: number) => `${Math.max(0, Math.min(100, goal ? (n / goal) * 100 : 0))}%`;
  const before = Math.max(0, total - (e.eaten ? mine : 0));
  return (
    <div className="anotado-barra" aria-hidden="true"><i style={{ width: pct(before), background: "#A8D8BD" }} /><i style={{ width: pct(e.eaten ? mine : 0), background: "#FFB547" }} /></div>
  );
}

/** «Plato anotado»: sube al guardar cualquier comida; dice lo que sumó y cómo va el día. Nunca sugiere qué comer. */
export default function PlatoAnotado({ entryId, onClose }: { entryId: string; onClose: () => void }) {
  const day = useDay(); const d = day.data;
  const e = d?.entries.find((x) => x.id === entryId);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!e) return;
    const opener = document.activeElement as HTMLElement | null;
    ref.current?.querySelector<HTMLElement>("button")?.focus();
    const key = (ev: KeyboardEvent) => { if (ev.key === "Escape") onClose(); };
    document.addEventListener("keydown", key);
    return () => { document.removeEventListener("keydown", key); opener?.focus?.(); };
  }, [!!e, onClose]); // eslint-disable-line react-hooks/exhaustive-deps
  if (!d || !e) return null;
  const parts = dayParts(d);
  const title = `${e.momentLabel} ${e.eaten ? "anotado" : SAVED[e.moment]}`;
  const boxes = entryBoxes(e);
  return (
    <div className="sheet-backdrop" onClick={onClose}>
      <div className="bottom-sheet anotado-hoja" role="dialog" aria-modal="true" aria-label={title} ref={ref} onClick={(ev) => ev.stopPropagation()} data-testid="plato-anotado">
        <div className="anotado-ok">
          <span className="anotado-check" aria-hidden="true"><svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><path d="M5 12.5l4.5 4.5L19 7" /></svg></span>
          <div><h2 className="anotado-titulo">{title}</h2><p className="anotado-nombre">{e.name}</p></div>
        </div>
        {!e.complete && <p className="hint">Hay partes sin cifras; no las sumé.</p>}
        <div className={`anotado-cajas c${boxes.length}`}>{boxes.map((b) => <div key={b.label}><b>{b.value}</b><span>{b.label}</span></div>)}</div>
        <div className="anotado-dia" data-testid="anotado-dia">
          <div className="anotado-dia-top"><small>Tu día</small><strong>{d.mode === "numeros" ? <><b>{fmt(d.eaten.kcal)}</b> de {fmt(d.target.kcal)} kcal</> : parts.big}</strong></div>
          <BarraDia d={d} e={e} />
          {e.eaten && <p className="anotado-linea" data-testid="anotado-linea">{d.line}</p>}
        </div>
        <div className="anotado-botones fila">
          <button type="button" className="btn primary" onClick={onClose} data-testid="anotado-ver-dia">Ver mi día</button>
          <button type="button" className="btn grey" onClick={onClose} data-testid="anotado-listo">Listo</button>
        </div>
      </div>
    </div>
  );
}
