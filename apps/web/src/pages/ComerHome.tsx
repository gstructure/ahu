import { useMemo, useState, type ReactNode } from "react";
import type { NutCatalog, SavedPlate, Sel } from "../api";
import { FALLBACK_PALETTE, assignDishColors } from "@ahu/content";
import { PlatoDot, PlatoTres, dishLabel } from "./plato-ui";
import { localDay } from "../voice";

const norm = (s: string) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
const DEFAULT_ORDER = ["encebollado", "bolon", "seco_chivo", "guatita", "ceviche", "empanada_verde", "seco_pollo", "tigrillo", "menestra"];
const WEEKDAY = new Intl.DateTimeFormat("es-EC", { weekday: "long", timeZone: "America/Guayaquil" });

/** «Ayer», o el día de la semana si fue esta semana, o la fecha corta. */
export function whenLabel(iso: string, now = new Date()): string {
  const d = new Date(iso); const days = Math.round((Date.parse(localDay(now)) - Date.parse(localDay(d))) / 86_400_000);
  if (days <= 0) return "Hoy"; if (days === 1) return "Ayer";
  if (days < 7) { const w = WEEKDAY.format(d); return w.charAt(0).toUpperCase() + w.slice(1); }
  return d.toLocaleDateString("es-EC", { day: "numeric", month: "short", timeZone: "America/Guayaquil" });
}

/** Inicio de Comer: buscar, armar el almuerzo, lo de siempre y los platos de aquí. */
export default function ComerHome({ cat, plates, onPick, onArmar, onParts, top: topSlot, children }: {
  cat: NutCatalog; plates: SavedPlate[]; onPick: (sel: Sel) => void; onArmar: () => void; onParts: () => void; top?: ReactNode; children?: ReactNode;
}) {
  const [q, setQ] = useState(""); const [all, setAll] = useState(false);
  const dishes = cat.dishes;
  // Colores propios de cada plato (contenido) o, si faltan, la paleta de respaldo sin repetir el del vecino.
  const colors = useMemo(() => { const base = assignDishColors(dishes.map((d) => d.id)); const out: Record<string, readonly [string, string, string]> = {}; for (const d of dishes) out[d.id] = (d.colors as [string, string, string] | null | undefined) ?? base[d.id]!; return out; }, [dishes]);
  const open = (id: string) => onPick({ dishId: id, size: "M", beverage: { status: "unset" }, meal: null });

  // Lo de siempre: los últimos platos distintos de la persona, con su día.
  const recent = useMemo(() => {
    const seen = new Set<string>(); const out: SavedPlate[] = [];
    for (const p of plates) { if (seen.has(p.dishId) || !dishes.some((d) => d.id === p.dishId)) continue; seen.add(p.dishId); out.push(p); if (out.length >= 6) break; }
    return out;
  }, [plates, dishes]);
  // Platos de aquí: primero los que más registra la persona; después los típicos.
  const top = useMemo(() => {
    const n: Record<string, number> = {}; for (const p of plates) n[p.dishId] = (n[p.dishId] ?? 0) + 1;
    const rank = (id: string) => (n[id] ?? 0) * 100 - (DEFAULT_ORDER.includes(id) ? DEFAULT_ORDER.indexOf(id) : 50);
    return [...dishes].sort((a, b) => rank(b.id) - rank(a.id));
  }, [plates, dishes]);

  const query = norm(q.trim());
  const found = query ? dishes.filter((d) => norm(dishLabel(d.name)).includes(query) || norm(d.includes).includes(query)) : [];
  const shown = all ? top : top.slice(0, 6);

  return (
    <main className="shell comer" data-testid="comer-home">
      <h1>¿Qué comiste?</h1>
      <label className="comer-buscar">
        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" aria-hidden="true"><circle cx="11" cy="11" r="7" /><path d="M20 20l-4-4" /></svg>
        <span className="sr-only">Buscar un plato</span>
        <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Ej.: encebollado, bolón mixto..." autoComplete="off" enterKeyHint="search" data-testid="comer-buscar" />
      </label>

      {!query && topSlot}
      {query ? (
        <section aria-label="Resultados" className="comer" data-testid="comer-resultados">
          {found.length > 0 ? (
            <div className="platos-aqui">{found.map((d) => <button key={d.id} type="button" onClick={() => open(d.id)}><PlatoDot colors={colors[d.id]!} />{dishLabel(d.name)}</button>)}</div>
          ) : (
            <div className="comer-vacio" role="status" data-testid="comer-sin-plato">
              <p><strong>Tu coach:</strong> «{q.trim()}» no está en mi lista. Lo armamos por partes y yo lo anoto para agregarlo.</p>
              <button type="button" className="btn select" onClick={onParts}>Armarlo por partes</button>
            </div>
          )}
        </section>
      ) : (
        <>
          <button type="button" className="armar-card" onClick={onArmar} data-testid="armar-entrada">
            <PlatoTres soup main drink size={56} />
            <span className="grow"><strong>Armar mi almuerzo</strong><span className="sub">Sopa, segundo y bebida, como lo comiste</span></span>
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" aria-hidden="true"><path d="M9 5l7 7-7 7" /></svg>
          </button>

          {recent.length > 0 && (
            <>
              <h2 className="comer-sec">Lo de siempre</h2>
              <div className="siempre" data-testid="lo-de-siempre">
                {recent.map((p) => (
                  <button key={p.id} type="button" onClick={() => onPick(p.view.selection)}>
                    <PlatoDot colors={colors[p.dishId] ?? FALLBACK_PALETTE[0]!} /><strong>{dishLabel(dishes.find((d) => d.id === p.dishId)!.name)}</strong><small>{whenLabel(p.createdAt)}</small>
                  </button>
                ))}
              </div>
            </>
          )}

          <h2 className="comer-sec">Platos de aquí</h2>
          <div className="platos-aqui" data-testid="platos-aqui">
            {shown.map((d) => <button key={d.id} type="button" onClick={() => open(d.id)}><PlatoDot colors={colors[d.id]!} />{dishLabel(d.name)}</button>)}
          </div>
          {dishes.length > 6 && <button type="button" className="ver-todos" aria-expanded={all} onClick={() => setAll((v) => !v)}>{all ? "Ver menos" : "Ver todos los platos"}</button>}
          {children}
        </>
      )}
    </main>
  );
}
