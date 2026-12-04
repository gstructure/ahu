import { useEffect, useMemo, useRef, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { HAND_OF, effectsOf, pickMicrocopy, type MicroEvent } from "@ahu/engine";
import { api, newKey, type ComputeRes, type NutCatalog, type PlateControl, type PlateViewT, type SavedPlate, type Sel } from "../api";
import { NutrientBlock, fmtQty, reasonLabel } from "../components";
import { Choice, ErrorBox, Loading } from "../ui";
import { Loader } from "../loader";
import { useAssessment, useEnergyToday, useFlags, useKnowledge } from "../hooks";
import { KnowledgeCard } from "./Aprender";
import FoodGuide, { CustomPlates, useGuide } from "./FoodGuide";
import { localDay } from "../voice";

type Size = "P" | "M" | "G" | "XG";
/** Componentes con mito: al tocarlos aparece la ficha justo a tiempo. */
const JIT: Record<string, string> = { arroz: "myth_arroz", menestra: "myth_arroz_menestra", pan: "myth_pan" };
const DISH_JIT: Record<string, string> = { llapingachos: "myth_papa", fritada: "myth_papa", hornado: "myth_papa", bolon: "myth_pan" };
const PREP_LABEL: Record<"fried" | "stew" | "grilled" | "plancha", string> = { fried: "Frito o apanado", stew: "En seco", grilled: "Asado", plancha: "A la plancha" };
const SIZE_NAME: Record<Size, string> = { P: "Pequeña", M: "Regular", G: "Grande", XG: "Extra grande" };

export default function Food() {
  const qc = useQueryClient();
  const [params] = useSearchParams();
  const cat = useQuery({ queryKey: ["nut-catalog"], queryFn: () => api<NutCatalog>("/nutrition/catalog") });
  const plates = useQuery({ queryKey: ["plates"], queryFn: () => api<SavedPlate[]>("/plates") });
  const ready = useQuery({ queryKey: ["dish-ready"], queryFn: () => api<{ ready: { id: string; dishId: string; name: string } | null }>("/nutrition/requests/ready") }).data?.ready ?? null;

  const [sel, setSel] = useState<Sel | null>(null);
  const [reveal, setReveal] = useState(false);
  const [micro, setMicro] = useState<{ key: string; text: string } | null>(null);
  const [saved, setSaved] = useState<{ id: string; micro: { key: string; text: string }; eaten: boolean } | null>(null);
  const [exSeg, setExSeg] = useState<"pollo" | "carne" | "chuleta" | null>(null);
  const guide = useGuide(); const [direct, setDirect] = useState(false); const [guideOpen, setGuideOpen] = useState(false);
  const assess = useAssessment(); const flags = useFlags(); const know = useKnowledge(); const energy = useEnergyToday();
  const [jit, setJit] = useState<string | null>(null); const [decOpen, setDecOpen] = useState(false);
  const whoCooks = assess.data?.data.whoCooks ?? null;
  const keyRef = useRef(newKey());
  const selJson = JSON.stringify(sel);
  // Pequeño debounce: no se calcula en cada toque seguido (el servidor decide qué se muestra).
  const [dJson, setDJson] = useState(selJson);
  useEffect(() => { const t = setTimeout(() => setDJson(selJson), 120); return () => clearTimeout(t); }, [selJson]);

  // Preselección desde el coach: /comer?plato=encebollado&tam=G
  useEffect(() => {
    const d = params.get("plato"); const t = params.get("tam") as Size | null;
    if (d === "ejecutivo") return; // la tarjeta «Almuerzo ejecutivo» ya está en la lista
    if (d === "ayer") {
      const list = plates.data ?? []; if (!list.length) return;
      const yest = localDay(new Date(Date.now() - 86_400_000));
      const p = list.find((x) => localDay(new Date(x.createdAt)) === yest) ?? list[0]!;
      setSel(p.view.selection); return;
    }
    if (d && !sel) setSel({ dishId: d, size: t && ["P", "M", "G", "XG"].includes(t) ? t : "M", beverage: { status: "unset" }, meal: null });
  }, [params, plates.data]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { keyRef.current = newKey(); setSaved(null); setReveal(false); }, [selJson]);

  const effects = effectsOf(cat.data?.mode === "protected" ? "support_only" : "standard");
  const say = (ev: MicroEvent) => setMicro(pickMicrocopy(ev, { effects }));

  const calc = useQuery({
    queryKey: ["nut-compute", dJson, reveal],
    queryFn: () => api<ComputeRes>("/nutrition/compute", { method: "POST", body: { selection: JSON.parse(dJson), ...(reveal ? { reveal: true } : {}) } }),
    enabled: !!sel && dJson !== "null" && !!cat.data?.servable, placeholderData: keepPreviousData,
  });
  const prefs = useMutation({
    mutationFn: (numbersVisible: boolean) => api("/nutrition/prefs", { method: "PUT", body: { numbersVisible } }),
    // Al elegir la guía visual, las cifras desaparecen AL INSTANTE (resumen e historial), sin esperar a que el servidor responda de nuevo.
    onMutate: async (numbersVisible) => {
      if (numbersVisible) return;
      await Promise.all([qc.cancelQueries({ queryKey: ["plates"] }), qc.cancelQueries({ queryKey: ["nut-compute"] })]); // una respuesta vieja, con cifras, no debe pisar el ocultado inmediato
      const hide = (v: PlateViewT): PlateViewT => ({ ...v, numbersHidden: true, rows: v.rows.map(({ est: _e, min: _m, max: _x, ...r }) => r), total: undefined as never, display: undefined as never });
      qc.setQueriesData<ComputeRes>({ queryKey: ["nut-compute"] }, (d) => (d ? { ...d, view: hide(d.view) } : d));
      qc.setQueryData<SavedPlate[]>(["plates"], (d) => d?.map((p) => ({ ...p, view: hide(p.view) })));
      qc.setQueryData<NutCatalog>(["nut-catalog"], (d) => (d ? { ...d, numbersVisible: false } : d));
    },
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["nut-catalog"] }); qc.invalidateQueries({ queryKey: ["nut-compute"] }); qc.invalidateQueries({ queryKey: ["plates"] }); },
  });
  const save = useMutation({
    mutationFn: (_w: "ate" | "will") => api<{ id: string; micro: { key: string; text: string } }>("/plates", { method: "POST", body: { selection: sel }, idempotencyKey: keyRef.current }),
    onSuccess: async (r, w) => {
      let ate = false;
      if (w === "ate") { try { const e = await api<{ micro: { key: string; text: string } }>(`/plates/${r.id}/eaten`, { method: "POST" }); ate = true; setMicro(e.micro); } catch { /* queda guardado; se puede marcar después */ } }
      setSaved({ id: r.id, micro: r.micro, eaten: ate }); if (!ate) setMicro(r.micro);
      api("/nutrition/microcopy-viewed", { method: "POST", body: { key: r.micro.key } }).catch(() => undefined); // la frase ya se mostró en pantalla
      qc.invalidateQueries({ queryKey: ["plates"] }); qc.invalidateQueries({ queryKey: ["energy-today"] });
    },
  });
  const eaten = useMutation({
    mutationFn: (id: string) => api<{ micro: { key: string; text: string } }>(`/plates/${id}/eaten`, { method: "POST" }),
    onSuccess: (r, id) => { setMicro(r.micro); if (saved?.id === id) setSaved({ ...saved, eaten: true }); qc.invalidateQueries({ queryKey: ["plates"] }); qc.invalidateQueries({ queryKey: ["energy-today"] }); },
  });
  const del = useMutation({ mutationFn: (id: string) => api(`/plates/${id}`, { method: "DELETE" }), onSuccess: () => qc.invalidateQueries({ queryKey: ["plates"] }) });

  if (cat.isLoading) return <main className="shell"><Loading what="Cargando el catálogo" /></main>;
  if (cat.error || !cat.data) return <main className="shell"><ErrorBox error={cat.error} onRetry={() => cat.refetch()} /></main>;
  const c = cat.data;
  if (!c.servable) {
    return <main className="shell"><p className="label">Comida</p><h1>Estamos preparando Comer.</h1>
      <details className="panel"><summary>¿Por qué?</summary><p>Las referencias de platos se publican cuando el equipo de nutrición termina su revisión.</p></details></main>;
  }

  const protectedMode = c.mode === "protected";
  const dish = sel ? c.dishes.find((d) => d.id === sel.dishId) : undefined;
  const view = calc.data?.view; const controls = calc.data?.controls ?? [];
  const update = (p: Partial<Sel>, ev?: MicroEvent) => { setSel((s) => (s ? { ...s, ...p } : s)); if (ev) say(ev); };
  const setQty = (id: string, q: number, ev: MicroEvent) => { setSel((s) => (s ? { ...s, qty: { ...(s.qty ?? {}), [id]: q } } : s)); say(ev); if (JIT[id]) setJit(JIT[id]!); };
  const setExtra = (id: string, q: number, ev: MicroEvent) => { setSel((s) => (s ? { ...s, extra: { ...(s.extra ?? {}), [id]: q } } : s)); say(ev); if (JIT[id]) setJit(JIT[id]!); };
  const bev = sel?.beverage ?? { status: "unset" as const };

  // ------------ guía (v5): primera vez o retomar; «Registrar directamente» la deja en pausa ------------
  const g = guide.data; const bypass = !!params.get("plato") || direct;
  if (!sel && !bypass) {
    if (guide.isLoading) return <main className="shell"><Loading what="Preparando Comer" /></main>;
    // Una vez abierta, la guía se queda hasta que la persona salga (si no, al completarse se desmontaría y perdería su pantalla final).
    if (g && (guideOpen || (g.status !== "completed" && !g.deferredAt))) {
      if (!guideOpen) setTimeout(() => setGuideOpen(true), 0);
      return <FoodGuide cat={c} guide={g} onDirect={() => { setGuideOpen(false); setDirect(true); }} onFreeConstructor={(s) => { setGuideOpen(false); setSel(s); }} />;
    }
  }

  // ------------ lista de platos ------------
  if (!sel || !dish) {
    const hist = plates.data ?? [];
    const top = (() => { const n: Record<string, number> = {}; for (const p of hist) n[p.dishId] = (n[p.dishId] ?? 0) + 1; return Object.entries(n).sort((a, b) => b[1] - a[1])[0]; })();
    const usual = top && top[1] >= 2 ? hist.find((p) => p.dishId === top[0]) : undefined;
    const yest = hist.find((p) => localDay(new Date(p.createdAt)) === localDay(new Date(Date.now() - 86_400_000)));
    const dishName = (id: string) => c.dishes.find((d) => d.id === id)?.name ?? id;
    const exec = c.dishes.filter((d) => d.ejecutivo);
    const startExec = (id: string) => { setExSeg(null); setSel({ dishId: id, size: "M", beverage: { status: "selected", id: "jugo" as never }, meal: "soup_and_second", soup: { status: "selected", id: "sopa_almuerzo" as never } }); };
    return (
      <main className="shell">
        <p className="label">Comida</p>
        <h1>¿Qué comiste?</h1>
        {(yest || usual || hist[0]) && (
          <div className="row" style={{ marginBottom: 8 }}>
            {yest ? <button className="btn select" onClick={() => setSel(yest.view.selection)}>Repetir el plato de ayer</button>
              : hist[0] && <button className="btn select" onClick={() => setSel(hist[0]!.view.selection)}>Repetir el último ({new Date(hist[0].createdAt).toLocaleDateString("es-EC", { day: "numeric", month: "long", timeZone: "America/Guayaquil" })})</button>}
            {usual && <button className="btn ghost" onClick={() => setSel(usual.view.selection)}>Lo de siempre: {dishName(usual.dishId)}</button>}
          </div>
        )}
        {ready && (
          <div className="card clay coach-card" data-testid="plato-listo"><p className="label">Tu coach</p>
            <p style={{ marginTop: 0 }}>Ya tengo el {ready.name.toLowerCase()}. Lo puedes registrar directo.</p>
            <button className="btn select" onClick={() => { api(`/nutrition/requests/${ready.id}/ack`, { method: "POST" }).catch(() => undefined); setSel({ dishId: ready.dishId, size: "M", beverage: { status: "unset" }, meal: null }); }}>Registrarlo</button></div>
        )}
        <p>Elige un plato y ajústalo a lo que comiste o a lo que vas a comer.</p>
        {exec.length > 0 && (
          <section className="card" aria-label="Almuerzo ejecutivo" data-testid="ejecutivo">
            <p className="label">Almuerzo ejecutivo</p>
            <p style={{ marginTop: 0 }}>Sopa + segundo + jugo. {exSeg ? "¿Cómo venía?" : "¿Cuál fue el segundo?"}</p>
            {!exSeg ? (
              <div className="row">{(["pollo", "carne", "chuleta"] as const).map((sg) => <button key={sg} className="btn select" onClick={() => setExSeg(sg)}>{sg === "pollo" ? "Pollo" : sg === "carne" ? "Carne" : "Chuleta"}</button>)}</div>
            ) : (
              <div className="row" data-testid="ejecutivo-prep">
                {exec.filter((d) => d.ejecutivo!.segundo === exSeg).map((d) => <button key={d.id} className="btn select" onClick={() => startExec(d.id)}>{PREP_LABEL[d.ejecutivo!.prep]}</button>)}
                <button className="btn ghost" onClick={() => setExSeg(null)}>Cambiar el segundo</button>
              </div>
            )}
          </section>
        )}
        {g && (
          <div className="card clay" data-testid="retomar-guia"><p style={{ marginTop: 0 }}>{g.status === "completed" ? "¿Quieres repasar cómo mirar tu plato? Son tres pasos cortos." : "Te falta la guía de tu plato: son tres pasos cortos."}</p>
            <button className="btn select" onClick={() => { api("/nutrition/guide", { method: "PUT", body: { status: "in_progress" } }).then(() => { qc.invalidateQueries({ queryKey: ["nut-guide"] }); setGuideOpen(true); setDirect(false); }).catch(() => undefined); }}>{g.status === "completed" ? "Repasar la guía" : "Retomar la guía"}</button></div>
        )}
        <ul className="dish-list" aria-label="Platos">
          {c.dishes.filter((d) => !d.ejecutivo).map((d) => (
            <li key={d.id}><button className="btn ghost dish-btn" onClick={() => setSel({ dishId: d.id, size: "M", beverage: { status: "unset" }, meal: null })}>
              <span><strong>{d.name}</strong><span className="hint" style={{ display: "block" }}>{d.tag}{d.reviewPending ? " · en revisión" : ""}</span></span></button></li>
          ))}
        </ul>
        <CustomPlates />
        <p><Link className="btn link" to="/comer/platos">Mis platos guardados</Link></p>
        <History plates={plates.data ?? []} cat={c} onEaten={(id) => eaten.mutate(id)} onDelete={(id) => del.mutate(id)} />
        <EduCards cards={c.edu} />
      </main>
    );
  }

  const sizeInfo = dish.sizes.find((s) => s.size === sel.size)!;
  const compControls = controls.filter((x) => x.kind === "component"); const extraControls = controls.filter((x) => x.kind === "extra");
  const stepBtn = "btn ghost";

  return (
    <main className="shell">
      <p className="label"><button className="btn ghost" onClick={() => { setSel(null); setMicro(null); }}>← Todos los platos</button></p>
      <h1>{dish.name}</h1>
      {dish.variant && <p className="hint">{dish.variant}</p>}
      {dish.reviewPending && <p className="hint" data-testid="review-chip">Referencia en revisión por el equipo de nutrición.</p>}
      {whoCooks === "other" && <p className="hint" data-testid="nota-cocina">Si otra persona cocina, tú decides cuánto te sirves y qué tomas: empieza por el tamaño y la bebida.</p>}
      {whoCooks === "buy_out" && <p className="hint" data-testid="nota-cocina">Si compras fuera, puedes pedir el arroz a la mitad, la yapa aparte o el jugo sin azúcar.</p>}
      {protectedMode && <div className="status" role="note">Por ahora te mostramos solo la guía visual, sin cifras y sin sugerencias de cambio. Puedes armar y guardar tu plato igual.</div>}

      <fieldset>
        <legend>Tamaño</legend>
        {dish.sizes.map((s) => (
          <Choice key={s.size} type="radio" name="size" checked={sel.size === s.size} onChange={() => update({ size: s.size }, { type: "size" })}>
            <SizeArt size={s.size} /> <strong>{s.label}</strong>
          </Choice>
        ))}
        <p className="hint">{sizeInfo.visual}</p>
      </fieldset>

      <section aria-labelledby="inc" className="card">
        <h2 id="inc">Este plato ya incluye…</h2>
        <p>{dish.includes}.</p>
        <p className="hint">Tamaño elegido: {sizeInfo.label}. {sizeInfo.visual}</p>
        {compControls.map((k) => <ControlRow key={k.id} k={k} size={sel.size}
          onSet={(q) => setQty(k.id, q, q < k.current ? { type: "remove", component: k.id } : { type: "extra", component: k.id })} protectedMode={protectedMode} />)}
        {extraControls.map((k) => (
          <div key={k.id} className="ctl" aria-label={`Yapa de ${k.label}`}>
            <div><strong>Yapa de {k.label}</strong><span className="hint" style={{ display: "block" }}>{k.unit}{k.note ? ` · ${k.note}` : ""}</span></div>
            <div className="row">
              <button className={stepBtn} disabled={k.current <= 0} onClick={() => setExtra(k.id, k.current - 1, { type: "undo" })} aria-label={`Quitar una yapa de ${k.label}`}>−</button>
              <span className="mono" aria-live="polite">{k.current}</span>
              <button className={stepBtn} disabled={!k.canAdd} onClick={() => setExtra(k.id, k.current + 1, { type: "extra", component: k.id })} aria-label={`Añadir una yapa de ${k.label}`}>+</button>
            </div>
          </div>
        ))}
      </section>

      {(() => {
        const chips = [...new Set([...(controls.some((k) => k.id === "arroz") || ["seco_pollo", "seco_chivo", "guatita", "menestra", "arroz_con_pollo", "churrasco", "encocado", "cazuela"].includes(dish.id) ? ["myth_arroz"] : []), ...(DISH_JIT[dish.id] ? [DISH_JIT[dish.id]!] : [])])];
        const cards = chips.map((id) => know.data?.cards.find((x) => x.id === id)).filter((x): x is NonNullable<typeof x> => !!x);
        const open = jit ? know.data?.cards.find((x) => x.id === jit) : undefined;
        return (cards.length > 0 || open) ? (
          <div data-testid="jit">
            <div className="chips">{cards.map((c) => <button key={c.id} className="chip" aria-expanded={jit === c.id} onClick={() => setJit(jit === c.id ? null : c.id)}>ⓘ {c.title}</button>)}</div>
            {open && <KnowledgeCard card={open} compact />}
          </div>
        ) : null;
      })()}

      <fieldset>
        <legend>¿Con qué lo bajaste?</legend>
        {c.beverages.map((b) => (
          <Choice key={b.id} type="radio" name="bev" checked={bev.status === "selected" && bev.id === b.id}
            onChange={() => { update({ beverage: { status: "selected", id: b.id as never } }, { type: "beverage" }); if (b.id === "jugo") setJit("myth_jugo"); }}>
            <strong>{b.label}</strong><span className="hint" style={{ display: "block" }}>{b.unit}</span>
          </Choice>
        ))}
        <Choice type="radio" name="bev" checked={bev.status === "none"} onChange={() => update({ beverage: { status: "none" } }, { type: "beverage" })}>Sin bebida</Choice>
        <Choice type="radio" name="bev" checked={bev.status === "unknown"} onChange={() => update({ beverage: { status: "unknown" } }, { type: "beverage", unknown: true })}>No lo registré / otra bebida</Choice>
        {calc.data?.stevia && bev.status === "selected" && (
          <Choice type="checkbox" name="stevia" checked={!!bev.stevia} onChange={(on) => update({ beverage: { ...bev, stevia: on } }, { type: "stevia" })}>Endulzado con stevia en vez de azúcar</Choice>
        )}
      </fieldset>

      {dish.soupCompatible && (
        <fieldset>
          <legend>¿Solo el segundo o almuerzo completo?</legend>
          <Choice type="radio" name="meal" checked={sel.meal === "second_only"} onChange={() => update({ meal: "second_only", soup: { status: "unset" } }, { type: "soup" })}>Solo segundo</Choice>
          <Choice type="radio" name="meal" checked={sel.meal === "soup_and_second"} onChange={() => update({ meal: "soup_and_second", soup: { status: "unset" } }, { type: "soup" })}>Almuerzo completo (sopa + segundo)</Choice>
          {sel.meal === "soup_and_second" && (
            <div style={{ marginLeft: 12 }}>
              {c.soups.map((s) => (
                <Choice key={s.id} type="radio" name="soup" checked={sel.soup?.status === "selected" && sel.soup.id === s.id} onChange={() => update({ soup: { status: "selected", id: s.id as never } }, { type: "soup" })}>
                  <strong>{s.label}</strong><span className="hint" style={{ display: "block" }}>{s.unit}</span>
                </Choice>
              ))}
              <Choice type="radio" name="soup" checked={sel.soup?.status === "unknown"} onChange={() => update({ soup: { status: "unknown" } }, { type: "soup", unknown: true })}>No sé cuál / no la registré</Choice>
            </div>
          )}
        </fieldset>
      )}

      <Summary energy={energy.data} decOpen={decOpen} onDecision={() => setDecOpen((o) => !o)} handGuide={flags.handGuide} view={view} dishName={dish.name} controlLabels={controls.filter((x) => x.kind === "component").map((x) => { COMP_LABEL[x.id] = x.label.toLowerCase(); return x.id; })} loading={calc.isFetching} c={c} reveal={reveal} onReveal={() => setReveal(true)} onToggle={(v) => prefs.mutate(v)} togglePending={prefs.isPending} />

      {decOpen && know.data?.cards.find((x) => x.id === "dec_comida") && <KnowledgeCard card={know.data.cards.find((x) => x.id === "dec_comida")!} />}
      <div role="status" aria-live="polite" className="hint" style={{ minHeight: 24 }}>{micro?.text}</div>
      {calc.isError && <ErrorBox error={calc.error} onRetry={() => calc.refetch()} />}
      {save.isError && <ErrorBox error={save.error} onRetry={() => save.mutate(save.variables ?? "will")} />}

      {saved ? (
        <div className="stack">
          <div className="card soft" role="status"><strong>Plato guardado.</strong> {saved.eaten ? "Quedó registrado como comido." : "Cuando lo comas, tócalo en «Lo que has guardado»."}</div>
          <div className="row">
            <button className="btn select" onClick={() => { setSel(null); setMicro(null); }}>Armar otro plato</button>
            <Link className="btn ghost" to="/coach?desde=comida">Contarle a mi coach</Link>
          </div>
        </div>
      ) : (
        <fieldset data-testid="cuando">
          <legend>¿Ya lo comiste o lo vas a comer?</legend>
          {save.isPending ? <Loader size="inline" label="Guardando" /> : (
            <div className="row">
              <button className="btn primary" disabled={!view} onClick={() => save.mutate("ate")}>Ya lo comí</button>
              <button className="btn select" disabled={!view} onClick={() => save.mutate("will")}>Lo voy a comer</button>
            </div>
          )}
        </fieldset>
      )}

      <History plates={plates.data ?? []} cat={c} onEaten={(id) => eaten.mutate(id)} onDelete={(id) => del.mutate(id)} />
      <p className="hint">{c.allergenNote}</p>
      <EduCards cards={c.edu} />
    </main>
  );
}

function ControlRow({ k, size, onSet, protectedMode }: { k: PlateControl; size: Size; onSet: (q: number) => void; protectedMode: boolean }) {
  const changed = Math.abs(k.current - k.default) > 1e-9;
  return (
    <div className="ctl" aria-label={k.label}>
      <div><strong>{k.label}</strong><span className="hint" style={{ display: "block" }}>{fmtQty(k.current)} × {k.unit}{k.default > 0 ? ` (la ficha ${SIZE_NAME[size].toLowerCase()} trae ${fmtQty(k.default)})` : ""}</span></div>
      <div className="row">
        {k.canRemove && k.current > 0 && !protectedMode && <button className="btn ghost" onClick={() => onSet(0)}>Sin {k.label}</button>}
        {k.canAdd && <button className="btn ghost" onClick={() => onSet(Math.min(k.max, Math.floor(k.current + 1e-9) + 1))}>Yapa de {k.label}</button>}
        {changed && <button className="btn ghost" onClick={() => onSet(k.default)}>Como la ficha</button>}
      </div>
    </div>
  );
}

function Summary({ energy, decOpen, onDecision, handGuide, view, dishName, controlLabels, loading, c, reveal, onReveal, onToggle, togglePending }: { energy: import("../hooks").EnergyToday | undefined; decOpen: boolean; onDecision: () => void; handGuide: boolean; view: PlateViewT | undefined; dishName: string; controlLabels: string[]; loading: boolean; c: NutCatalog; reveal: boolean; onReveal: () => void; onToggle: (v: boolean) => void; togglePending: boolean }) {
  if (!view) return <Loading what="Calculando" />;
  const protectedMode = c.mode === "protected";
  return (
    <section className="card soft" aria-labelledby="sum" aria-busy={loading}>
      <h2 id="sum">Tu plato</h2>
      {view.coverage.complete ? null : (
        <div className="status" role="status"><strong>Registro parcial.</strong> {view.coverage.reasons.map(reasonLabel).join(" · ")}. Podemos guardar lo que sabes y dejar lo demás sin completar.</div>
      )}
      {view.numbersHidden ? (
        <>
          <p data-testid="visual-guide"><strong>Guía visual</strong> — sin cifras.</p>
          {handGuide && <HandGuide dishName={dishName} ids={controlLabels} core={view.rows.some((r) => r.kind === "core")} />}
          <ul>{view.rows.filter((r) => r.kind !== "core").map((r) => <li key={r.id}>{r.label}: {fmtQty(r.qty)} × {r.unit}</li>)}<li>El resto del plato, según la ficha de referencia.</li></ul>
        </>
      ) : <NutrientBlock view={view} label={c.referenceLabel} />}
      {!view.numbersHidden && energy?.active && view.display && (
        <p data-testid="plato-vs-dia" className="hint">
          Este plato ≈ {view.display.est.kcal} kcal · te quedan ≈ {energy.remaining} de tu referencia de {energy.target}{energy.partial ? " (registro parcial)" : ""}.
          {(energy.remaining ?? 0) < view.display.est.kcal ? " Con este plato el día queda un poco más alto; no pasa nada, mañana sigue tu plan normal." : ""}
        </p>
      )}
      <details>
        <summary>Cómo se arma este plato</summary>
        <ul>{view.rows.map((r) => <li key={r.id}>{r.label} · {fmtQty(r.qty)} × {r.unit}{r.est ? ` · ${Math.round(r.est.kcal)} kcal` : ""}</li>)}</ul>
        {view.dropped.length > 0 && <p className="hint">Quitamos {view.dropped.length} ajuste(s) que no aplican a este plato.</p>}
      </details>
      <div className="row">
        {!protectedMode && <button className="btn ghost" aria-expanded={decOpen} onClick={() => onDecision()}>Cambiar cómo manejo la comida</button>}
        {!protectedMode && !c.numbersVisible && !reveal && <button className="btn ghost" onClick={onReveal}>Mostrar cifras solo esta vez</button>}
      </div>
    </section>
  );
}

export function History({ plates, cat, onEaten, onDelete }: { plates: SavedPlate[]; cat: NutCatalog; onEaten: (id: string) => void; onDelete: (id: string) => void }) {
  if (!plates.length) return null;
  const name = (id: string) => cat.dishes.find((d) => d.id === id)?.name ?? id;
  return (
    <section aria-labelledby="hist" style={{ marginTop: 18 }}>
      <h2 id="hist">Lo que has guardado</h2>
      <ul style={{ listStyle: "none", padding: 0 }}>
        {plates.map((p) => (
          <li key={p.id} className="card">
            <strong>{name(p.dishId)}</strong> · {SIZE_NAME[p.size]} · {p.eaten ? "comido" : "guardado"}
            {!p.view.coverage.complete && <span className="hint"> · registro parcial</span>}
            {p.view.display && <div className="hint">≈ {p.view.display.est.kcal} kcal (estimación de referencia)</div>}
            <div className="row" style={{ marginTop: 8 }}>
              {!p.eaten && <button className="btn ghost" onClick={() => onEaten(p.id)}>Lo comí</button>}
              <button className="btn ghost" onClick={() => onDelete(p.id)} aria-label={`Borrar ${name(p.dishId)}`}>Borrar</button>
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}

function EduCards({ cards }: { cards: NutCatalog["edu"] }) {
  const [open, setOpen] = useState<string | null>(null);
  const shown = useMemo(() => cards, [cards]);
  if (!shown.length) return null;
  return (
    <details className="panel">
      <summary>Para entender tu plato</summary>
      {shown.map((e) => (
        <div key={e.id} className="resource">
          <h3>{e.title}</h3><p>{e.text}</p>
          <button className="btn ghost" aria-expanded={open === e.id} onClick={() => setOpen(open === e.id ? null : e.id)}>{e.action}</button>
          {open === e.id && <p className="card soft" role="region" aria-label={e.title}>{e.detail}</p>}
        </div>
      ))}
    </details>
  );
}

/** Ilustración del plato por tamaño: la porción llena una parte del plato (los gramos están en el detalle). */
function SizeArt({ size }: { size: Size }) {
  const fill: Record<Size, number> = { P: 0.45, M: 0.62, G: 0.8, XG: 0.95 };
  const r = 18 * fill[size];
  return (
    <svg width="40" height="40" viewBox="0 0 40 40" aria-hidden="true" focusable="false" style={{ verticalAlign: "middle", marginRight: 8 }}>
      <circle cx="20" cy="20" r="18" fill="none" stroke="var(--tinta-2, #4a544e)" strokeWidth="1.5" />
      <circle cx="20" cy="20" r={r} fill="var(--selva-suave, #cfe3d9)" stroke="var(--selva, #1f5a45)" strokeWidth="1.5" />
    </svg>
  );
}

/** Brújula sin conteo: referencia visual con la mano, solo con lo que este plato de verdad trae. No es una meta numérica. */
function HandGuide({ dishName, ids, core }: { dishName: string; ids: string[]; core: boolean }) {
  const groups = { palma: [] as string[], puño: [] as string[], pulgar: [] as string[] };
  for (const id of ids) { const g = HAND_OF[id]; if (g) groups[g].push(COMP_LABEL[id] ?? id); }
  const WHAT = { palma: "la proteína", puño: "el carbohidrato", pulgar: "la grasa" } as const;
  const has = (["palma", "puño", "pulgar"] as const).filter((h) => groups[h].length);
  return (
    <div data-testid="hand-guide" className="card clay">
      <p className="label">Guía con tu mano · {dishName}</p>
      <ul>
        {has.map((h) => <li key={h}><strong>{h[0]!.toUpperCase() + h.slice(1)}</strong>: {WHAT[h]} ({groups[h].join(", ")}).</li>)}
        {core && <li>El resto del plato viene en la ficha de referencia.</li>}
        <li><strong>Vegetales</strong>: sin medida; llena lo que quede del plato.</li>
      </ul>
      {core && <p className="hint">Es una referencia visual para mirar tu plato, no una meta.</p>}
    </div>
  );
}
const COMP_LABEL: Record<string, string> = {};
