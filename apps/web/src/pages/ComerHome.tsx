import { useMemo, useState, type ReactNode } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { api, type NutCatalog, type SavedPlate, type Sel } from "../api";
import { FALLBACK_PALETTE, assignDishColors } from "@ahu/content";
import { PlatoDot, PlatoTres, dishLabel } from "./plato-ui";
import { BottomSheet } from "../chrome";
import { useDay, type DayEntry, type DayView } from "../hooks";
import { Ring, dayParts, handWord } from "../today/ComidaHoy";
import { entryBoxes } from "./PlatoAnotado";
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
const fmt = (n: number) => n.toLocaleString("es-EC", { maximumFractionDigits: 0 });
const half = (n: number) => String(n).replace(".", ",");

/** Tarjeta del día: anillo + tres barras (proteína, carbohidrato, grasa) en cifras o en manos. */
function DiaCard({ d }: { d: DayView }) {
  const p = dayParts(d);
  const bars = d.mode === "numeros"
    ? [{ n: "Proteína", v: d.eaten.proteinG, t: d.target.proteinG, u: " g", c: "#FF5C8A" }, { n: "Carbohidrato", v: d.eaten.carbsG, t: d.target.carbsG, u: " g", c: "#FFB547" }, { n: "Grasa", v: d.eaten.fatG, t: d.target.fatG, u: " g", c: "#8FA7FF" }]
    : [{ n: "Palmas", v: d.eaten.palmas, t: d.goal.palmas, u: "", c: "#FF5C8A" }, { n: "Puños", v: d.eaten.punos, t: d.goal.punos, u: "", c: "#FFB547" }, { n: "Pulgares", v: d.eaten.pulgares, t: d.goal.pulgares, u: "", c: "#8FA7FF" }];
  const small = d.mode === "numeros" && d.entries.some((e) => e.eaten) && !d.over ? `te quedan unas ${fmt(d.remaining.kcal)}` : p.small;
  return (
    <section className="dia-card" data-testid="dia-card" aria-label="Tu comida de hoy">
      <div className="dia-card-top">
        <Ring pct={p.pct} size={84} width={10} track="#0F2A22" />
        <div>
          {d.mode === "numeros" ? <><b className="dia-grande">{fmt(d.eaten.kcal)}</b><strong data-testid="dia-total" className="dia-de">de {fmt(d.target.kcal)} kcal{small !== p.small ? ` · ${small}` : ""}</strong></> : <strong data-testid="dia-total">{p.big}</strong>}
          {d.mode === "numeros" && small === p.small && <small>{small}</small>}{d.mode === "mano" && <small>{small}</small>}
        </div>
      </div>
      <div className="dia-barras">
        {bars.map((b) => (
          <div key={b.n} className="dia-barra"><span>{b.n}</span><span className="pista"><i style={{ width: `${Math.min(100, b.t ? (b.v / b.t) * 100 : 0)}%`, background: b.c }} /></span><span>{half(b.v)} de {half(b.t)}{b.u}</span></div>
        ))}
      </div>
    </section>
  );
}

/** Tocar una comida del día: ver lo que sumó, editarla o quitarla. */
function EntrySheet({ e, onClose, onEdit, onDelete, onEaten }: { e: DayEntry; onClose: () => void; onEdit?: () => void; onDelete: () => void; onEaten: () => void }) {
  return (
    <BottomSheet title={`${e.momentLabel} · ${e.at}`} onClose={onClose}>
      <div className="anotado" data-testid="dia-entrada">
        <strong>{e.name}</strong>
        <div className={`anotado-cajas c${entryBoxes(e).length}`}>{entryBoxes(e).map((b) => <div key={b.label}><b>{b.value}</b><span>{b.label}</span></div>)}</div>
        {!e.eaten && <p className="hint">Guardado. Entra a tu día cuando lo comas.</p>}
        <div className="anotado-botones">
          {!e.eaten && <button type="button" className="btn primary" onClick={onEaten}>Ya lo comí</button>}
          {onEdit && <button type="button" className="btn" onClick={onEdit} data-testid="dia-editar">Editar</button>}
          <button type="button" className="btn grey" onClick={onDelete} data-testid="dia-borrar">Quitar de mi día</button>
        </div>
      </div>
    </BottomSheet>
  );
}

export default function ComerHome({ cat, plates, onPick, onEdit, onArmar, onParts, top: topSlot, children }: {
  cat: NutCatalog; plates: SavedPlate[]; onPick: (sel: Sel) => void; onEdit: (sel: Sel, plateId: string) => void; onArmar: () => void; onParts: () => void; top?: ReactNode; children?: ReactNode;
}) {
  const [q, setQ] = useState(""); const [all, setAll] = useState(false); const [vista, setVista] = useState<"dia" | "platos">("dia");
  const qc = useQueryClient(); const day = useDay(); const [open_, setOpen] = useState<DayEntry | null>(null);
  const refresh = () => { for (const k of ["day", "plates", "custom-plates", "energy-today"]) qc.invalidateQueries({ queryKey: [k] }); setOpen(null); };
  const delEntry = useMutation({ mutationFn: (e: DayEntry) => api(e.kind === "plate" ? `/plates/${e.id}` : `/plates/custom/${e.id}`, { method: "DELETE" }), onSuccess: refresh });
  const eatEntry = useMutation({ mutationFn: (e: DayEntry) => api(e.kind === "plate" ? `/plates/${e.id}/eaten` : `/plates/custom/${e.id}/eaten`, { method: "POST" }), onSuccess: refresh });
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
      <h1>{vista === "dia" ? "Tu comida de hoy" : "Platos"}</h1>
      {vista === "dia" && !query && day.data && <DiaCard d={day.data} />}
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
          {vista === "dia" ? (
            <>
              <div className="dia-acciones">
                <button type="button" className="armar" onClick={onArmar} data-testid="armar-entrada">Armar mi comida</button>
                <button type="button" className="platos" onClick={() => setVista("platos")} data-testid="ver-platos">Ver platos</button>
              </div>
              {(day.data?.entries.length ?? 0) > 0 && (
                <section aria-labelledby="hoy-anotaste" data-testid="hoy-anotaste">
                  <h2 id="hoy-anotaste" className="comer-sec">Hoy anotaste</h2>
                  <ul className="dia-lista">
                    {day.data!.entries.map((e) => (
                      <li key={e.id}><button type="button" onClick={() => setOpen(e)} data-testid="dia-fila"><span><small>{e.momentLabel} · {e.at}{e.eaten ? "" : " · guardado"}</small><br />{e.name}</span><b>{e.kcal !== undefined ? `${fmt(e.kcal)} kcal` : e.hands ? `${half(e.hands.palmas)} ${handWord(e.hands.palmas, "palma", "palmas")}` : ""}</b></button></li>
                    ))}
                  </ul>
                </section>
              )}
            </>
          ) : (
            <>
              <button type="button" className="ver-todos" onClick={() => setVista("dia")} data-testid="volver-dia">← Tu comida de hoy</button>
              <button type="button" className="armar-card" onClick={onArmar}>
                <PlatoTres soup main drink size={56} />
                <span className="grow"><strong>Armar mi comida</strong><span className="sub">Como lo comiste, por partes</span></span>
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
        </>
      )}
      {open_ && <EntrySheet e={open_} onClose={() => setOpen(null)} onDelete={() => delEntry.mutate(open_)} onEaten={() => eatEntry.mutate(open_)} {...(open_.kind === "plate" && plates.find((x) => x.id === open_.id) ? { onEdit: () => { const pl = plates.find((x) => x.id === open_.id)!; setOpen(null); onEdit(pl.view.selection, pl.id); } } : {})} />}
    </main>
  );
}
