import type { HelpResource, PlateCardT, PlateHint, PlateViewT } from "./api";
import { Link } from "react-router-dom";

/**
 * Recursos de ayuda en Ecuador. Cada número es un enlace tel: (en el móvil abre el marcador).
 * Los datos salen de @ahu/content (proporcionados y verificados por el responsable del piloto).
 */
export function HelpResources({ resources, disclaimer, title = "Si necesitas ayuda ahora" }: { resources: HelpResource[]; disclaimer?: string | null; title?: string }) {
  if (!resources.length && !disclaimer) return null;
  return (
    <section className="card clay" aria-label="Ayuda disponible">
      {resources.length > 0 && <h3>{title}</h3>}
      <ul style={{ listStyle: "none", padding: 0, margin: 0 }}>
        {resources.map((r) => (
          <li key={r.id} className="resource">
            <p><strong>{r.label}</strong></p>
            <p>{r.description}</p>
            {r.instruction && <p className="hint">{r.instruction}</p>}
            {r.hours && <p className="hint">{r.hours}</p>}
            <a className="btn select" href={r.tel} aria-label={`Llamar al ${r.phone}`}>Llamar al <span className="num">{r.phone}</span></a>
            {r.whatsappUrl && <a className="btn ghost" href={r.whatsappUrl} target="_blank" rel="noopener noreferrer">Escribir por WhatsApp</a>}
          </li>
        ))}
      </ul>
      {disclaimer && <p className="hint" style={{ marginTop: 12 }}>{disclaimer}</p>}
    </section>
  );
}

const FRAC: Record<string, string> = { "0.25": "¼", "0.5": "½", "0.75": "¾" };
/** Cantidad legible: ½, 1½, ¾… (las porciones de la ficha no siempre son enteras). */
export function fmtQty(q: number): string {
  const whole = Math.floor(q + 1e-9); const frac = Math.round((q - whole) * 4) / 4;
  if (Math.abs(q - Math.round(q)) < 1e-9) return String(Math.round(q));
  if (frac === 0) return String(whole); if (frac === 1) return String(whole + 1);
  const f = FRAC[String(frac)] ?? ""; return `${whole || ""}${f}` || String(Math.round(q * 10) / 10);
}
const REASONS: Record<string, string> = {
  beverage_unset: "Falta elegir la bebida", beverage_unknown: "Bebida sin registrar", soup_unknown: "Sopa sin identificar",
  meal_unconfirmed: "Falta confirmar si fue solo el segundo o almuerzo completo",
};
export const reasonLabel = (r: string) => REASONS[r] ?? r;

/** Estimación con su margen. El margen es un SUPUESTO por tipo de plato, no un intervalo medido (Doc 06 §8.2). */
export function NutrientBlock({ view, label }: { view: PlateViewT; label: string }) {
  const d = view.display; if (!d) return null;
  return (
    <div data-testid="nutrient-block">
      <p className="timer" aria-label="Energía estimada">≈ {d.est.kcal} kcal</p>
      <p className="mono">Proteína {d.est.protein_g} g · Carbohidratos {d.est.carbs_g} g · Grasa {d.est.fat_g} g</p>
      <p className="hint">{label}</p>
      <details className="panel"><summary>¿Cuánto puede variar?</summary>
        <p>Según cómo lo prepare tu casa o el local, podría estar entre {d.min.kcal} y {d.max.kcal} kcal. Es un margen asumido para este tipo de plato, no un intervalo medido.</p>
      </details>
    </div>
  );
}

/** Tarjeta del plato en el coach: la hace el motor. Sin cifras en modo visual o bajo D10. */
export function PlateCard({ card, onReveal }: { card: PlateCardT; onReveal?: () => void }) {
  return (
    <section className="card soft" aria-label={`Referencia: ${card.name}`}>
      <p className="label">Referencia del plato</p>
      <h3>{card.name} · {card.sizeLabel}</h3>
      {card.sizeAssumed && <p className="hint">No dijiste el tamaño: mostramos el Regular.</p>}
      <p className="hint">{card.scope}</p>
      {card.numbersHidden ? <p><strong>Guía visual</strong> — sin cifras.</p> : <NutrientBlock view={card} label={card.referenceLabel} />}
      {card.demo && <p className="hint">Esta referencia está en revisión por el equipo de nutrición.</p>}
      <div className="row">
        <Link className="btn select" to={`/comida?plato=${card.dishId}&tam=${card.size}`}>Abrir en el Constructor</Link>
        {card.canReveal && onReveal && <button className="btn ghost" onClick={onReveal}>Mostrar cifras solo esta vez</button>}
      </div>
    </section>
  );
}

export function PlateHintView({ hint }: { hint: PlateHint }) {
  if (hint.kind === "ambiguous") return <section className="card clay" aria-label="Aclarar plato"><p>¿Cuál de estos?</p><div className="row">{hint.options.map((o) => <Link key={o.id} className="btn ghost" to={`/comida?plato=${o.id}&tam=M`}>{o.name}</Link>)}</div></section>;
  if (hint.kind === "variant_unsupported") return <section className="card clay"><p>{/* lint-lang-allow: why */}Todavía no tengo «{hint.label}»; puedes registrar el más parecido: <strong>{hint.name}</strong>.</p><Link className="btn ghost" to={`/comida?plato=${hint.dishId}&tam=M`}>Abrir {hint.name}</Link></section>;
  return <section className="card clay"><p>Ese plato no está en el Constructor. Elige el más parecido de la lista y ajústalo a lo que comiste.</p></section>;
}
