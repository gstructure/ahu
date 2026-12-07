import { useEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api, newKey, type ComputeRes, type HandLineT, type NutCatalog, type PlateControl, type Sel } from "../api";
import { reasonLabel } from "../components";
import { ErrorBox } from "../ui";
import { useDay } from "../hooks";
import PlatoAnotado from "./PlatoAnotado";
import { Loader } from "../loader";
import { assignDishColors } from "@ahu/content";
import { dishBlurb, dishLabel } from "./plato-ui";

type Size = "P" | "M" | "G" | "XG";
const SIZES: { size: Size; label: string; rx: number; ry: number }[] = [
  { size: "P", label: "Pequeño", rx: 8, ry: 5 }, { size: "M", label: "Normal", rx: 11, ry: 7 }, { size: "G", label: "Grande", rx: 14, ry: 9 }, { size: "XG", label: "Extra", rx: 17, ry: 11 },
];
/** Cómo se llama cada yapa en su botón («+ chifles»). */
const CHIP_NAME: Record<string, string> = { chifle: "chifles", pan: "pan", albacora: "albacora extra", arroz: "arroz", maduro: "maduro", patacon: "patacón", menestra: "menestra", aguacate: "aguacate", huevo: "huevo frito", huevoduro: "huevo duro", queso: "queso" };
const partName = (l: string) => l.charAt(0).toLowerCase() + l.slice(1);
const HAND_COLOR = { palma: "var(--elefante-suave)", puño: "var(--sol)", pulgar: "var(--lila)" } as const;
/** Bebidas de un toque (la bebida real viene del catálogo del servidor; sin mililitros a la vista). */
const DRINKS: { key: string; label: string; sel: NonNullable<Sel["beverage"]> }[] = [
  { key: "agua", label: "Agua", sel: { status: "selected", id: "agua" as never } },
  { key: "jugo", label: "Jugo natural", sel: { status: "selected", id: "jugo" as never } },
  { key: "cola", label: "Cola", sel: { status: "selected", id: "cola" as never } },
  { key: "cola_zero", label: "Cola Zero", sel: { status: "selected", id: "cola_zero" as never } },
  { key: "none", label: "Nada", sel: { status: "none" } },
];
const MORE_DRINKS: typeof DRINKS = [{ key: "jugo_stevia", label: "Jugo sin azúcar", sel: { status: "selected", id: "jugo" as never, stevia: true } }, { key: "unknown", label: "Otra bebida", sel: { status: "unknown" } }];
const drinkKey = (b: Sel["beverage"] | undefined): string | null => !b || b.status === "unset" ? null : b.status === "none" ? "none" : b.status === "unknown" ? "unknown" : b.id === "jugo" && b.stevia ? "jugo_stevia" : String(b.id);

/** Registrar un plato: una sola pantalla (tamaño, yapas, bebida y tu plato medido con la mano). */
export default function PlatoRegistro({ cat, sel, firstTime: firstTimeProp, replaceId, onSel, onBack, onLearn }: { cat: NutCatalog; sel: Sel; firstTime: boolean; /** Si se está editando un plato ya anotado: al guardar, el viejo se quita. */ replaceId?: string | null; onSel: (s: Sel) => void; onBack: () => void; onLearn: () => void }) {
  const dayNow = useDay();
  const [firstTime] = useState(firstTimeProp); // se fija al abrir: guardar el plato no debe quitarle el aviso en esta misma pantalla
  const qc = useQueryClient();
  const dish = cat.dishes.find((d) => d.id === sel.dishId);
  const keyRef = useRef(newKey()); const selJson = JSON.stringify(sel);
  const [saved, setSaved] = useState<{ eaten: boolean; text: string; id: string } | null>(null); const [moreDrinks, setMoreDrinks] = useState(false);
  useEffect(() => { keyRef.current = newKey(); setSaved(null); }, [selJson]);
  const calc = useQuery({ queryKey: ["nut-compute", selJson, false], queryFn: () => api<ComputeRes>("/nutrition/compute", { method: "POST", body: { selection: sel } }), placeholderData: keepPreviousData });
  const save = useMutation({
    mutationFn: async (w: "ate" | "will") => {
      const r = await api<{ id: string; micro: { key: string; text: string } }>("/plates", { method: "POST", body: { selection: sel, moment: dayNow.data?.suggestedMoment }, idempotencyKey: keyRef.current });
      if (replaceId && replaceId !== r.id) await api(`/plates/${replaceId}`, { method: "DELETE" }).catch(() => undefined);
      let text = r.micro.text; let eaten = false;
      if (w === "ate") { try { const e = await api<{ micro: { text: string } }>(`/plates/${r.id}/eaten`, { method: "POST" }); text = e.micro.text; eaten = true; } catch { /* queda guardado; se marca después */ } }
      api("/nutrition/microcopy-viewed", { method: "POST", body: { key: r.micro.key } }).catch(() => undefined);
      return { eaten, text, id: r.id };
    },
    onSuccess: (r) => { setSaved(r); qc.invalidateQueries({ queryKey: ["plates"] }); qc.invalidateQueries({ queryKey: ["energy-today"] }); qc.invalidateQueries({ queryKey: ["day"] }); },
  });
  const colors = useMemo(() => dish?.colors ?? assignDishColors(cat.dishes.map((d) => d.id))[sel.dishId]!, [dish, cat.dishes, sel.dishId]);
  if (!dish) return null;
  const view = calc.data?.view; const controls = calc.data?.controls ?? []; const hands = calc.data?.hands ?? [];
  const ix = SIZES.findIndex((z) => z.size === sel.size);

  // Yapas: lo que trae el plato viene marcado; tocar suma de a una porción y al tercer toque se quita.
  const chips = controls.filter((k) => k.canAdd || k.current > 0).slice(0, 5);
  const setQty = (k: PlateControl, q: number) => onSel(k.kind === "extra" ? { ...sel, extra: { ...(sel.extra ?? {}), [k.id]: q } } : { ...sel, qty: { ...(sel.qty ?? {}), [k.id]: q } });
  const tap = (k: PlateControl) => {
    const next = k.current < 1 ? 1 : k.current < 2 ? 2 : 0; // 0 → 1 → 2 → 0
    const q = next > k.max ? 0 : next;
    setQty(k, !k.canRemove && q < k.default ? k.default : q);
  };
  const chipText = (k: PlateControl) => { const n = CHIP_NAME[k.id] ?? k.label; return k.current >= 2 ? `${Math.floor(k.current)} × ${n}` : k.current > 0 ? `✓ ${n}` : `+ ${n}`; };
  const parts = calc.data?.parts ?? [];
  const nothingLeft = parts.length > 0 && parts.every((x) => x.removed);
  const togglePart = (id: string) => { const cur = sel.omit ?? []; const omit = cur.includes(id) ? cur.filter((x) => x !== id) : [...cur, id]; const { omit: _o, ...rest } = sel; onSel(omit.length ? { ...rest, omit } : rest); };
  const dk = drinkKey(sel.beverage);
  const numbers = view && !view.numbersHidden && view.display ? view : null;

  return (
    <main className="shell registro" data-testid="plato-registro">
      <button type="button" className="armar-back" aria-label="Volver" onClick={onBack}>
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" aria-hidden="true"><path d="M15 5l-7 7 7 7" /></svg>
      </button>
      <div className="registro-cab">
        <svg width="84" height="84" viewBox="0 0 110 110" aria-hidden="true" focusable="false">
          <circle cx="55" cy="55" r="52" fill="#17402F" />
          <ellipse cx="55" cy="52" rx={[34, 38, 42, 46][ix]} ry={[26, 29, 32, 35][ix]} fill="#F2F0EA" />
          <ellipse cx="55" cy="50" rx={[28, 32, 36, 40][ix]} ry={[20, 23, 26, 29][ix]} fill={colors[0]} />
          <circle cx="46" cy="47" r="6" fill="#F2F0EA" /><circle cx="62" cy="54" r="5" fill={colors[1]} />
          <path d="M40 58 q6 -4 12 0" stroke={colors[2]} strokeWidth="3" fill="none" strokeLinecap="round" /><path d="M58 42 q5 -3 10 0" stroke={colors[2]} strokeWidth="3" fill="none" strokeLinecap="round" />
        </svg>
        <div><h1>{dishLabel(dish.name)}</h1>
          {parts.length > 0 ? (
            <>
              <div className="registro-partes" data-testid="partes">{parts.map((x) => <button key={x.id} type="button" className={x.removed ? "off" : ""} aria-pressed={!x.removed} aria-label={x.removed ? `${x.label}, quitada` : `${x.label}, quitar`} onClick={() => togglePart(x.id)}>{x.removed ? "" : "✓ "}{partName(x.label)}</button>)}</div>
              <p className="hint registro-quitar">Toca para quitar lo que no comiste</p>
            </>
          ) : <p>{dishBlurb(dish.id, dish.includes)}</p>}
        </div>
      </div>

      {saved ? (
        <section className="registro-ok" role="status" data-testid="plato-guardado">
          <p><strong>{saved.eaten ? "Plato registrado." : "Plato guardado."}</strong> {saved.text}</p>
          {firstTime && <p className="hint" data-testid="aviso-alergias">{cat.allergenNote}</p>}
          <PlatoAnotado entryId={saved.id} onClose={onBack} />
        </section>
      ) : (
        <>
          <section aria-labelledby="r-tam"><p id="r-tam" className="registro-q">¿Qué tan grande?</p>
            <div className="registro-tam">
              {SIZES.map((z) => (
                <button key={z.size} type="button" aria-pressed={sel.size === z.size} onClick={() => onSel((({ qty: _q, ...rest }) => ({ ...rest, size: z.size }))(sel))}>
                  <svg width="40" height="28" viewBox="0 0 40 28" aria-hidden="true"><ellipse cx="20" cy="14" rx={z.rx} ry={z.ry} fill="none" stroke="currentColor" strokeWidth="2.5" /></svg>
                  <span>{z.label}</span>
                </button>
              ))}
            </div>
          </section>
          {chips.length > 0 && (
            <section aria-labelledby="r-mas"><p id="r-mas" className="registro-q">¿Le pusiste algo más?</p>
              <div className="registro-chips">{chips.map((k) => <button key={k.id} type="button" className={k.current > 0 ? "on" : ""} aria-label={chipText(k)} onClick={() => tap(k)}>{chipText(k)}</button>)}</div>
            </section>
          )}
          <section aria-labelledby="r-beb"><p id="r-beb" className="registro-q">¿Con qué lo bajaste?</p>
            <div className="registro-chips beb">
              {DRINKS.map((d) => <button key={d.key} type="button" aria-pressed={dk === d.key} onClick={() => onSel({ ...sel, beverage: d.sel })}>{d.label}</button>)}
              <button type="button" aria-expanded={moreDrinks} onClick={() => setMoreDrinks((o) => !o)}>Otra</button>
              {moreDrinks && MORE_DRINKS.map((d) => <button key={d.key} type="button" aria-pressed={dk === d.key} onClick={() => onSel({ ...sel, beverage: d.sel })}>{d.label}</button>)}
            </div>
          </section>
        </>
      )}

      <section className="registro-mano" aria-label={numbers ? "Tu plato en números" : "Tu plato, medido con tu mano"} data-testid={numbers ? "plato-numeros" : "plato-mano"} aria-busy={calc.isFetching}>
        <p className="registro-rot">{numbers ? "TU PLATO EN NÚMEROS" : "TU PLATO, MEDIDO CON TU MANO"}</p>
        {numbers ? <Numeros view={numbers} label={cat.referenceLabel} /> : hands.length > 0 ? hands.map((h) => <HandRow key={h.hand} h={h} />) : <p className="hint">{calc.isLoading ? "Calculando…" : "Mira tu plato con tu mano: palma, puño y pulgar."}</p>}
        <button type="button" className="registro-link" data-testid="aprende-mano" onClick={onLearn}>¿Qué es una palma, un puño? Aprende en 1 minuto</button>
      </section>
      {calc.isError && <ErrorBox error={calc.error} onRetry={() => calc.refetch()} />}
      {save.isError && <ErrorBox error={save.error} onRetry={() => save.mutate(save.variables ?? "will")} />}

      <div className="registro-pie" data-testid="cuando">
        {saved ? (
          <Link className="btn" to="/coach?desde=comida">Contarle a mi coach</Link>
        ) : save.isPending ? <div style={{ gridColumn: "1 / -1" }}><Loader size="inline" label="Guardando" /></div> : (
          <><button type="button" className="btn primary" disabled={!view || nothingLeft} onClick={() => save.mutate("ate")}>Ya lo comí</button>
            <button type="button" className="btn grey" disabled={!view || nothingLeft} onClick={() => save.mutate("will")}>Lo voy a comer</button>{nothingLeft && <p className="hint" data-testid="elige-una-parte" style={{ gridColumn: "1 / -1", margin: 0 }}>Elige al menos una parte</p>}</>
        )}
      </div>
    </main>
  );
}

function HandRow({ h }: { h: HandLineT }) {
  return (
    <div className="registro-fila"><span className="n" style={{ background: HAND_COLOR[h.hand] }}>{h.n}</span><span className="t"><b>{h.title}</b><small>{h.from}</small></span></div>
  );
}

/** El mismo diseño que la mano, con cifras (solo si la persona eligió Macros o Calorías y no hay D10). */
function Numeros({ view, label }: { view: NonNullable<ComputeRes["view"]>; label: string }) {
  const e = view.display!.est;
  return (
    <>
      <p className="registro-kcal">≈ {Math.round(e.kcal)} kcal<small>{label}</small></p>
      <div className="registro-fila"><span className="n" style={{ background: HAND_COLOR.palma }}>{Math.round(e.protein_g)}</span><span className="t"><b>g de proteína</b></span></div>
      <div className="registro-fila"><span className="n" style={{ background: HAND_COLOR.puño }}>{Math.round(e.carbs_g)}</span><span className="t"><b>g de carbohidrato</b></span></div>
      <div className="registro-fila"><span className="n" style={{ background: HAND_COLOR.pulgar }}>{Math.round(e.fat_g)}</span><span className="t"><b>g de grasa</b></span></div>
      {!view.coverage.complete && <p className="hint">Sin sumar: {view.coverage.reasons.map(reasonLabel).join(" · ")}.</p>}
    </>
  );
}
