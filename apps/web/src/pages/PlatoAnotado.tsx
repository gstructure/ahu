import { BottomSheet } from "../chrome";
import { useDay, type DayEntry } from "../hooks";
import { Ring, dayParts } from "../today/ComidaHoy";

const fmt = (n: number) => n.toLocaleString("es-EC", { maximumFractionDigits: 0 });
const half = (n: number) => String(n).replace(".", ",");

/** Las cajas del plato recién anotado: cifras o manos, según cómo la persona ve su comida (el servidor decide qué envía). */
export function entryBoxes(e: DayEntry): { label: string; value: string }[] {
  if (e.hands) return [{ label: "palmas", value: half(e.hands.palmas) }, { label: "puños", value: half(e.hands.punos) }, { label: "pulgares", value: half(e.hands.pulgares) }];
  return [{ label: "kcal", value: fmt(e.kcal ?? 0) }, { label: "proteína", value: `${fmt(e.proteinG ?? 0)} g` }, { label: "carbos", value: `${fmt(e.carbsG ?? 0)} g` }, { label: "grasa", value: `${fmt(e.fatG ?? 0)} g` }];
}

/** «Plato anotado»: sube al guardar cualquier comida; dice lo que sumó y cómo va el día. Nunca sugiere qué comer. */
export default function PlatoAnotado({ entryId, onClose }: { entryId: string; onClose: () => void }) {
  const day = useDay(); const d = day.data;
  const e = d?.entries.find((x) => x.id === entryId);
  if (!d || !e) return null;
  const parts = dayParts(d);
  const title = e.eaten ? `${e.momentLabel} anotado` : `${e.momentLabel} guardado`;
  return (
    <BottomSheet title={title} onClose={onClose}>
      <div className="anotado" data-testid="plato-anotado">
        <div className="anotado-ok"><span className="anotado-check" aria-hidden="true"><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><path d="M5 12.5l4.5 4.5L19 7" /></svg></span><strong>{e.name}</strong></div>
        {!e.complete && <p className="hint">Hay partes que todavía no tengo; no las sumé.</p>}
        <div className={`anotado-cajas c${entryBoxes(e).length}`}>
          {entryBoxes(e).map((b) => <div key={b.label}><b>{b.value}</b><span>{b.label}</span></div>)}
        </div>
        <div className="anotado-dia" data-testid="anotado-dia">
          <Ring pct={parts.pct} size={44} width={7} track="#0F2A22" />
          <span><small>Tu día</small><strong>{parts.big}</strong></span>
        </div>
        {e.eaten && <p className="anotado-linea" data-testid="anotado-linea">{d.line}</p>}
        <div className="anotado-botones">
          <button type="button" className="btn primary" onClick={onClose} data-testid="anotado-ver-dia">Ver mi día</button>
          <button type="button" className="btn grey" onClick={onClose} data-testid="anotado-listo">Listo</button>
        </div>
      </div>
    </BottomSheet>
  );
}
