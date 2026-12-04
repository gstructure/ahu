import { useRef, useState } from "react";
import { Link } from "react-router-dom";
import { useMutation, useQueries, useQuery, useQueryClient } from "@tanstack/react-query";
import { HAND_OF } from "@ahu/engine";
import { api, newKey, type NutCatalog, type Nut, type Sel } from "../api";
import { Choice, ErrorBox, Loading } from "../ui";
import { InstallInvite } from "../pwa/InstallUI";
import { useKnowledge } from "../hooks";
import { KnowledgeCard } from "./Aprender";

export interface GuideState { status: "not_started" | "in_progress" | "completed"; step: "elegir" | "aprende" | "guarda"; deferredAt: string | null; plate?: Plate | null }
export interface FoodProfile { foodMode: "mano" | "plato" | "calorias" | "macros"; numbersVisible: boolean; protected: boolean; whoCooks: "me" | "other" | "buy_out" | null }
interface PartOption { qty: number; label: string }
interface AnalyzedPart { raw: string; normalized: string; componentId: string | null; label: string | null; unit: string | null; options: PartOption[] }
interface PartsView { numbersHidden: boolean; complete: boolean; unknown: string[]; rows: { id: string; label: string; unit: string; qty: number; hand: "palma" | "puño" | "pulgar" | null; est?: Nut }[]; total?: { est: Nut; min: Nut; max: Nut } }
export interface CustomPlate { id: string; name: string; createdAt: string; eaten: boolean; view: PartsView }
export type Plate = { kind: "dish"; dishId: string; size: "P" | "M" | "G"; sel?: Sel } | { kind: "parts"; parts: { id: string; qty: number }[]; unknown: string[]; name: string };
// Frases fijas del encargo («todavía no lo tengo»): son el nombre de un estado, no una promesa que se limita sola.
const NO_LO_TENGO = "todavía no lo tengo"; // lint-lang-allow:why
const NO_CIFRAS = "Todavía no tenemos cifras de este plato."; // lint-lang-allow:why
const SIZE_LABEL = { P: "Pequeño", M: "Normal", G: "Grande" } as const;
const HAND_NAME = { palma: "Palma", puño: "Puño", pulgar: "Pulgar" } as const;
const HAND_WHAT = { palma: "proteína", puño: "carbohidrato", pulgar: "grasa" } as const;

export const useGuide = () => useQuery({ queryKey: ["nut-guide"], queryFn: () => api<GuideState>("/nutrition/guide") });
export const useFoodProfile = () => useQuery({ queryKey: ["food-profile"], queryFn: () => api<FoodProfile>("/nutrition/profile") });
export const useCustomPlates = () => useQuery({ queryKey: ["custom-plates"], queryFn: () => api<CustomPlate[]>("/plates/custom") });

/** Dibujo del plato armado con lo que de verdad tiene (decorativo: el texto de al lado dice lo mismo). */
function PlateArt({ hands }: { hands: Set<string> }) {
  const slot = (key: string, cx: number, cy: number, r: number, on: boolean) => on ? <circle key={key} cx={cx} cy={cy} r={r} fill="var(--selva-suave, #cfe3d9)" stroke="var(--selva, #1f5a45)" strokeWidth="1.5" /> : null;
  return (
    <svg width="96" height="96" viewBox="0 0 96 96" aria-hidden="true" focusable="false" data-testid="plate-art">
      <circle cx="48" cy="48" r="44" fill="none" stroke="var(--tinta-2, #4a544e)" strokeWidth="1.5" />
      {slot("palma", 34, 38, 14, hands.has("palma"))}{slot("puño", 62, 42, 12, hands.has("puño"))}{slot("pulgar", 48, 68, 7, hands.has("pulgar"))}
    </svg>
  );
}

/** Qué cambia al pasar de Pequeño a Grande: cantidad por parte (la calcula el servidor) y, si hay cifras, la energía. Todo sale del cálculo, no de un dibujo. */
function SizeCompare({ dishId, sel, size, core }: { dishId: string; sel?: Sel; size: "P" | "M" | "G"; core: string[] }) {
  const sizes = ["P", "M", "G"] as const;
  const qs = useQueries({ queries: sizes.map((z) => ({ queryKey: ["guide-size", dishId, z, JSON.stringify(sel ?? null)], queryFn: () => api<{ view: { numbersHidden: boolean; rows: { kind: string; id: string; label: string; qty: number; unit: string }[]; display?: { est: Nut } } }>("/nutrition/compute", { method: "POST", body: { selection: { ...(sel ?? { dishId, beverage: { status: "unset" }, meal: null }), dishId, size: z } } }) })) });
  if (qs.some((q) => !q.data)) return null;
  const views = qs.map((q) => q.data!.view);
  const ids = [...new Set(views.flatMap((v) => v.rows.filter((r) => r.kind === "component" || r.kind === "extra").map((r) => r.id)))];
  const row = (id: string) => views.map((v) => v.rows.find((r) => r.id === id));
  const changes = ids.filter((id) => new Set(row(id).map((r) => r?.qty ?? 0)).size > 1).map((id) => row(id).find(Boolean)!.label.toLowerCase());
  const kcal = views.map((v) => v.display?.est.kcal);
  return (
    <section className="card clay" aria-label="Qué cambia con el tamaño" data-testid="size-compare">
      <h2>Qué cambia con el tamaño</h2>
      <table className="size-table">
        <thead><tr><th scope="col"><span className="sr">Parte</span></th>{sizes.map((z) => <th key={z} scope="col" aria-current={z === size ? "true" : undefined} className={z === size ? "on" : ""}>{SIZE_LABEL[z]}</th>)}</tr></thead>
        <tbody>
          {ids.map((id) => { const r = row(id); const first = r.find(Boolean)!; return <tr key={id}><th scope="row">{first.label}</th>{r.map((x, i) => <td key={i} className={sizes[i] === size ? "on" : ""}>{x ? `${x.qty} ${x.qty === 1 ? "porción" : "porciones"}` : "—"}</td>)}</tr>; })}
          {core.length > 0 && <tr><th scope="row">{core.join(", ")}</th>{sizes.map((z, i) => <td key={z} className={z === size ? "on" : ""}>{["más chico", "normal", "más grande"][i]}</td>)}</tr>}
          {kcal.every((k) => k !== undefined) && <tr><th scope="row">Energía</th>{kcal.map((k, i) => <td key={i} className={sizes[i] === size ? "on" : ""}>≈ {k} kcal</td>)}</tr>}
        </tbody>
      </table>
      <p className="hint">{changes.length ? `Al subir de tamaño cambia: ${changes.join(" y ")}.` : "Las partes que se pueden separar se quedan igual."}{core.length ? ` ${core.join(", ")} va dentro del resto del plato: crece o se achica con el tamaño.` : ""}</p>
    </section>
  );
}

function nutOf(v: { display?: { est: Nut; min: Nut; max: Nut }; total?: { est: Nut; min: Nut; max: Nut } } | undefined) { return v?.display ?? v?.total; }

export default function FoodGuide({ cat, guide, onDirect, onFreeConstructor }: { cat: NutCatalog; guide: GuideState; onDirect: () => void; onFreeConstructor: (sel: Sel) => void }) {
  const qc = useQueryClient();
  const profile = useFoodProfile(); const know = useKnowledge();
  const [step, setStep] = useState<GuideState["step"]>(guide.status === "in_progress" ? guide.step : "elegir");
  const [plate, setPlate] = useState<Plate | null>(guide.status === "in_progress" ? guide.plate ?? null : null); // el servidor guarda también el plato: volver aquí retoma el mismo
  const [mode, setMode] = useState<"pick" | "ejecutivo" | "parts">("pick");
  const [tab, setTab] = useState<"mano" | "macros" | "calorias">("mano");
  const [deep, setDeep] = useState(false);
  const [chosen, setChosen] = useState<null | { requested: string; pendingReview: boolean }>(null);
  const [done, setDone] = useState<null | { practiced: boolean; eaten: boolean }>(null);
  const keyRef = useRef(newKey());
  const titleRef = useRef<HTMLHeadingElement>(null);

  const setGuide = useMutation({
    mutationFn: (b: { status: GuideState["status"]; step?: GuideState["step"]; deferred?: boolean; plate?: Plate | null }) => api<GuideState>("/nutrition/guide", { method: "PUT", body: b }),
    onSuccess: (g) => qc.setQueryData(["nut-guide"], g),
  });
  /** Elegir (o cambiar) el plato y pasar de paso: el plato se guarda con el paso. */
  const pick = (p: Plate, s: GuideState["step"]) => { setPlate(p); setStep(s); setGuide.mutate({ status: "in_progress", step: s, plate: p }); setTimeout(() => titleRef.current?.focus(), 0); };
  const go = (s: GuideState["step"]) => { setStep(s); setGuide.mutate({ status: "in_progress", step: s }); setTimeout(() => titleRef.current?.focus(), 0); };
  const prefs = useMutation({
    mutationFn: (whoCooks: "me" | "buy_out") => api("/nutrition/prefs", { method: "PUT", body: { whoCooks } }),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["food-profile"] }); qc.invalidateQueries({ queryKey: ["assessment"] }); },
  });

  const protectedMode = profile.data?.protected ?? cat.mode === "protected";

  // ---- datos del plato elegido (el servidor calcula y decide si hay cifras) ----
  const view = useQuery({
    queryKey: ["guide-view", JSON.stringify(plate)],
    enabled: !!plate && step !== "elegir",
    queryFn: async (): Promise<{ core: { hand: string; label: string }[]; hands: Set<string>; rows: { id: string; label: string; hand: string | null }[]; nut: Nut | undefined; range: { min: Nut; max: Nut } | undefined; hidden: boolean; complete: boolean; unknown: string[]; dishName: string }> => {
      if (plate!.kind === "dish") {
        const sel: Sel = plate!.sel ? { ...plate!.sel, size: plate!.size } : { dishId: plate!.dishId, size: plate!.size, beverage: { status: "unset" }, meal: null };
        const r = await api<{ view: { numbersHidden: boolean; coverage: { complete: boolean; reasons?: string[] }; rows: { id: string; label: string; kind: string }[]; display?: { est: Nut; min: Nut; max: Nut } } }>("/nutrition/compute", { method: "POST", body: { selection: sel, reveal: true } });
        const rows = r.view.rows.filter((x) => x.kind !== "core").map((x) => ({ id: x.id, label: x.label, hand: HAND_OF[x.id] ?? null }));
        const d = nutOf(r.view); const core = cat.dishes.find((x) => x.id === plate!.dishId)?.coreHands ?? []; return { core, hands: new Set([...rows.map((x) => x.hand), ...core.map((c) => c.hand)].filter(Boolean) as string[]), rows, nut: d?.est, range: d ? { min: d.min, max: d.max } : undefined, hidden: r.view.numbersHidden, complete: r.view.coverage.complete || (r.view.coverage.reasons ?? []).every((x) => x === "beverage_unset" || x === "meal_unconfirmed"), unknown: [], dishName: cat.dishes.find((x) => x.id === (plate as { dishId: string }).dishId)?.name ?? "" };
      }
      const p = plate as Extract<Plate, { kind: "parts" }>;
      const r = await api<PartsView>("/nutrition/parts/compute", { method: "POST", body: { parts: p.parts, unknown: p.unknown, reveal: true } });
      const rows = r.rows.map((x) => ({ id: x.id, label: x.label, hand: x.hand }));
      const d = nutOf(r); return { core: [], hands: new Set(rows.map((x) => x.hand).filter(Boolean) as string[]), rows, nut: d?.est, range: d ? { min: d.min, max: d.max } : undefined, hidden: r.numbersHidden, complete: r.complete, unknown: r.unknown, dishName: p.name };
    },
  });

  const chooseMode = useMutation({
    mutationFn: (m: "mano" | "macros" | "calorias") => api<{ foodMode: string; requested: string; pendingReview: boolean }>("/nutrition/food-mode", { method: "PUT", body: { mode: m } }),
    onSuccess: (r) => { setChosen({ requested: r.requested, pendingReview: r.pendingReview }); for (const k of ["food-profile", "nut-catalog", "nut-compute", "plates", "custom-plates", "energy-today", "assessment"]) qc.invalidateQueries({ queryKey: [k] }); },
  });
  const save = useMutation({
    mutationFn: async (w: "ate" | "will") => {
      if (!plate) return;
      if (plate.kind === "dish") {
        const sel: Sel = plate.sel ? { ...plate.sel, size: plate.size } : { dishId: plate.dishId, size: plate.size, beverage: { status: "unset" }, meal: null };
        const r = await api<{ id: string }>("/plates", { method: "POST", body: { selection: sel }, idempotencyKey: keyRef.current });
        if (w === "ate") await api(`/plates/${r.id}/eaten`, { method: "POST" }).catch(() => undefined);
      } else {
        await api("/plates/custom", { method: "POST", body: { parts: plate.parts, unknown: plate.unknown, name: plate.name || undefined, ate: w === "ate" } });
      }
      await api<GuideState>("/nutrition/guide", { method: "PUT", body: { status: "completed", step: "guarda" } }).then((g) => qc.setQueryData(["nut-guide"], g));
      return w;
    },
    onSuccess: (w) => { setDone({ practiced: false, eaten: w === "ate" }); for (const k of ["plates", "custom-plates", "energy-today"]) qc.invalidateQueries({ queryKey: [k] }); },
  });
  const practice = useMutation({
    mutationFn: () => api<GuideState>("/nutrition/guide", { method: "PUT", body: { status: "completed", step: "guarda" } }),
    onSuccess: (g) => { qc.setQueryData(["nut-guide"], g); setDone({ practiced: true, eaten: false }); },
  });

  if (profile.isLoading) return <main className="shell"><Loading what="Preparando la guía" /></main>;

  // ---- listo ----
  if (done) {
    return (
      <main className="shell" data-testid="guide-done">
        <p className="label">Comer</p>
        <h1 tabIndex={-1} ref={titleRef}>{done.practiced ? "Listo, ya sabes cómo se hace." : done.eaten ? "Plato registrado." : "Plato guardado."}</h1>
        <p>{done.practiced ? "No guardamos nada: era para practicar." : done.eaten ? "Quedó anotado como comido." : "Cuando lo comas, márcalo en «Lo que has guardado»."}</p>
        <InstallInvite />
        <div className="stack"><Link className="btn primary" to="/">Ir a Hoy</Link><button className="btn ghost" onClick={onDirect}>Registrar otro plato</button></div>
      </main>
    );
  }

  // ---- paso 1: elegir ----
  if (step === "elegir") {
    const dishes = cat.dishes.filter((d) => !d.ejecutivo).slice(0, 3);
    return (
      <main className="shell" data-testid="guide-elegir">
        <p className="label">Paso 1 de 3 · Elige tu plato</p>
        <h1 tabIndex={-1} ref={titleRef}>¿Qué vas a comer?</h1>
        <fieldset>
          <legend>¿Dónde comes casi siempre?</legend>
          <Choice type="radio" name="quien" checked={profile.data?.whoCooks !== "buy_out"} onChange={() => prefs.mutate("me")}>Cocinan en casa</Choice>
          <Choice type="radio" name="quien" checked={profile.data?.whoCooks === "buy_out"} onChange={() => prefs.mutate("buy_out")}>Compro fuera</Choice>
        </fieldset>
        {mode === "pick" && <>
          <ul className="dish-list" aria-label="Platos para empezar">
            {dishes.map((d) => (
              <li key={d.id}><button className="btn ghost dish-btn" onClick={() => pick({ kind: "dish", dishId: d.id, size: "M" }, "aprende")}>
                <span><strong>{d.name}</strong><span className="hint" style={{ display: "block" }}>{d.tag}</span></span></button></li>
            ))}
            {cat.dishes.some((d) => d.ejecutivo) && <li><button className="btn ghost dish-btn" onClick={() => setMode("ejecutivo")}><span><strong>Almuerzo ejecutivo</strong><span className="hint" style={{ display: "block" }}>Sopa, segundo y jugo</span></span></button></li>}
          </ul>
          <button className="btn select" onClick={() => setMode("parts")}>No está mi plato · Armar por partes</button>
        </>}
        {mode === "ejecutivo" && <Ejecutivo cat={cat} onBack={() => setMode("pick")} onPick={(sel, name) => { void name; pick({ kind: "dish", dishId: sel.dishId, size: "M", sel }, "aprende"); }} />}
        {mode === "parts" && <PartsBuilder onBack={() => setMode("pick")} onDone={(p) => pick(p, "aprende")} />}
        <p><button className="btn ghost" onClick={() => { setGuide.mutate({ status: guide.status === "completed" ? "completed" : "in_progress", step: "elegir", deferred: true }); onDirect(); }}>Registrar directamente</button></p>
      </main>
    );
  }

  if (!plate) { setTimeout(() => setStep("elegir"), 0); return <main className="shell"><Loading /></main>; }
  const v = view.data;

  // ---- paso 2: aprende ----
  if (step === "aprende") {
    const tabs = protectedMode ? (["mano"] as const) : (["mano", "macros", "calorias"] as const);
    const TAB_NAME = { mano: "Mano", macros: "Macros", calorias: "Calorías" } as const;
    const card = know.data?.cards.find((x) => x.id === (v?.rows.some((r) => r.id === "arroz") ? "myth_arroz" : "dec_comida"));
    const t = protectedMode ? "mano" : tab;
    return (
      <main className="shell" data-testid="guide-aprende">
        <p className="label">Paso 2 de 3 · Aprende tu plato</p>
        <h1 tabIndex={-1} ref={titleRef}>{v?.dishName || "Tu plato"}</h1>
        {view.isError && <ErrorBox error={view.error} onRetry={() => view.refetch()} />}
        {!v ? <Loading what="Armando tu plato" /> : <>
          {tabs.length > 1 && <div role="tablist" aria-label="Cómo mirar tu plato" className="chips">
            {tabs.map((k) => <button key={k} role="tab" className="chip" aria-selected={t === k} aria-pressed={t === k} onClick={() => { setTab(k); setChosen(null); }}>{TAB_NAME[k]}</button>)}
          </div>}
          <section className="card clay" role="tabpanel" aria-label={TAB_NAME[t]} data-testid={`tab-${t}`}>
            {t === "mano" && <>
              <PlateArt hands={v.hands} />
              <ul>
                {(["palma", "puño", "pulgar"] as const).filter((h) => v.hands.has(h)).map((h) => (
                  <li key={h}><strong>{HAND_NAME[h]}</strong> · {HAND_WHAT[h]}: {[...new Set([...v.core.filter((c) => c.hand === h).map((c) => c.label), ...v.rows.filter((r) => r.hand === h).map((r) => r.label)])].join(", ")}</li>
                ))}
                <li><strong>Vegetales</strong> · sin medida: llena lo que quede del plato.</li>
              </ul>
              {v.rows.some((r) => r.id === "menestra") && <p className="hint">La menestra es legumbre: la contamos como carbohidrato con proteína, una sola vez.</p>}
              <p className="hint">Es una referencia visual para mirar tu plato, no una meta.</p>
            </>}
            {t === "macros" && (v.nut ? <><p className="mono">Proteína ≈ {v.nut.protein_g} g · Carbohidratos ≈ {v.nut.carbs_g} g · Grasa ≈ {v.nut.fat_g} g</p><p className="hint">Estimación de referencia, no una meta.</p></> : <p>{NO_CIFRAS}</p>)}
            {t === "calorias" && (v.nut ? <><p className="timer" aria-label="Energía estimada">≈ {v.nut.kcal} kcal</p>{v.range && <p className="hint">Podría estar entre {v.range.min.kcal} y {v.range.max.kcal} kcal según cómo se prepare.</p>}</> : <p>{NO_CIFRAS}</p>)}
            {!v.complete && <p className="hint" role="status">Registro parcial: {v.unknown.length ? `«${v.unknown.join("», «")}» ${NO_LO_TENGO} y queda sin cifras.` : "falta algún dato del plato."}</p>}
          </section>
          {protectedMode && <p className="hint" role="note">Por ahora te mostramos solo la guía con la mano, sin cifras.</p>}
          <div className="row">
            {card && <button className="btn ghost" aria-expanded={deep} onClick={() => setDeep(!deep)}>Profundizar</button>}
            <button className="btn select" disabled={chooseMode.isPending} onClick={() => chooseMode.mutate(t)}>Elegir {TAB_NAME[t]} para mis platos</button>
          </div>
          {deep && card && <KnowledgeCard card={card} compact />}
          {chooseMode.isError && <ErrorBox error={chooseMode.error} onRetry={() => chooseMode.mutate(t)} />}
          <div role="status" aria-live="polite" className="hint" style={{ minHeight: 24 }}>
            {chosen ? (chosen.pendingReview ? "Guardado. El conteo diario llega cuando el equipo de nutrición termine su revisión; por ahora verás cada plato con su referencia." : `Listo: verás tus platos en ${TAB_NAME[chosen.requested as "mano"] ?? "Mano"}.`) : ""}
          </div>
        </>}
        <div className="stack">
          <button className="btn primary" disabled={!v} onClick={() => go("guarda")}>Seguir</button>
          <button className="btn ghost" onClick={() => go("elegir")}>‹ Cambiar de plato</button>
        </div>
      </main>
    );
  }

  // ---- paso 3: guárdalo ----
  const dish = plate.kind === "dish" ? plate : null;
  return (
    <main className="shell" data-testid="guide-guarda">
      <p className="label">Paso 3 de 3 · Guárdalo</p>
      <h1 tabIndex={-1} ref={titleRef}>{v?.dishName || "Tu plato"}</h1>
      {dish && (
        <fieldset>
          <legend>¿Qué tan grande fue?</legend>
          <div className="row">
            {(["P", "M", "G"] as const).map((s) => (
              <Choice key={s} type="radio" name="tam" checked={dish.size === s} onChange={() => { keyRef.current = newKey(); const np = { ...dish, size: s }; setPlate(np); setGuide.mutate({ status: "in_progress", step: "guarda", plate: np }); }}>
                <svg width="36" height="36" viewBox="0 0 36 36" aria-hidden="true" focusable="false"><circle cx="18" cy="18" r="16" fill="none" stroke="var(--tinta-2, #4a544e)" strokeWidth="1.5" /><circle cx="18" cy="18" r={16 * { P: 0.45, M: 0.65, G: 0.9 }[s]} fill="var(--selva-suave, #cfe3d9)" stroke="var(--selva, #1f5a45)" strokeWidth="1.5" /></svg> <strong>{SIZE_LABEL[s]}</strong>
              </Choice>
            ))}
          </div>
          {dish && <SizeCompare dishId={dish.dishId} {...(dish.sel ? { sel: dish.sel } : {})} size={dish.size} core={(v?.core ?? []).map((c) => c.label)} />}
      <p className="hint">La bebida y la sopa quedan sin anotar; si quieres, <button className="btn ghost" style={{ minHeight: 36 }} onClick={() => onFreeConstructor(dish.sel ?? { dishId: dish.dishId, size: dish.size, beverage: { status: "unset" }, meal: null })}>ajústalas en el Constructor</button>.</p>
        </fieldset>
      )}
      {save.isError && <ErrorBox error={save.error} onRetry={() => save.mutate(save.variables ?? "will")} />}
      <fieldset data-testid="cuando-guia">
        <legend>¿Lo guardamos?</legend>
        {save.isPending || practice.isPending ? <Loading what="Guardando" /> : (
          <div className="stack">
            <button className="btn primary" onClick={() => save.mutate("ate")}>Ya lo comí</button>
            <button className="btn select" onClick={() => save.mutate("will")}>Lo voy a comer</button>
            <button className="btn ghost" onClick={() => practice.mutate()}>Solo practicar, no guardar</button>
          </div>
        )}
      </fieldset>
      <p><button className="btn ghost" onClick={() => go("aprende")}>‹ Volver</button></p>
    </main>
  );
}

function Ejecutivo({ cat, onPick, onBack }: { cat: NutCatalog; onPick: (sel: Sel, name: string) => void; onBack: () => void }) {
  const [seg, setSeg] = useState<"pollo" | "carne" | "chuleta" | null>(null);
  const PREP = { fried: "Frito o apanado", stew: "En seco", grilled: "Asado", plancha: "A la plancha" } as const;
  const exec = cat.dishes.filter((d) => d.ejecutivo);
  return (
    <section className="card" aria-label="Almuerzo ejecutivo" data-testid="guia-ejecutivo">
      <p style={{ marginTop: 0 }}>{seg ? "¿Cómo venía?" : "¿Cuál fue el segundo?"}</p>
      <div className="row">
        {!seg ? (["pollo", "carne", "chuleta"] as const).map((s) => <button key={s} className="btn select" onClick={() => setSeg(s)}>{s === "pollo" ? "Pollo" : s === "carne" ? "Carne" : "Chuleta"}</button>)
          : exec.filter((d) => d.ejecutivo!.segundo === seg).map((d) => <button key={d.id} className="btn select" onClick={() => onPick({ dishId: d.id, size: "M", beverage: { status: "selected", id: "jugo" as never }, meal: "soup_and_second", soup: { status: "selected", id: "sopa_almuerzo" as never } }, d.name)}>{PREP[d.ejecutivo!.prep]}</button>)}
        <button className="btn ghost" onClick={() => (seg ? setSeg(null) : onBack())}>{seg ? "Cambiar el segundo" : "‹ Volver"}</button>
      </div>
    </section>
  );
}

function PartsBuilder({ onDone, onBack }: { onDone: (p: Extract<Plate, { kind: "parts" }>) => void; onBack: () => void }) {
  const [text, setText] = useState(""); const [name, setName] = useState("");
  const [qty, setQty] = useState<Record<string, number>>({});
  const an = useMutation({ mutationFn: (t: string) => api<{ parts: AnalyzedPart[] }>("/nutrition/parts/analyze", { method: "POST", body: { text: t } }), onSuccess: (r) => setQty(Object.fromEntries(r.parts.filter((p) => p.componentId).map((p, i) => [`${i}`, 1]))) });
  const parts = an.data?.parts;
  const known = parts?.filter((p) => p.componentId) ?? []; const unknown = parts?.filter((p) => !p.componentId) ?? [];
  return (
    <section className="card" aria-label="Armar por partes" data-testid="armar-partes">
      <form onSubmit={(e) => { e.preventDefault(); if (text.trim().length >= 2) an.mutate(text.trim()); }}>
        <div className="field"><label htmlFor="partes-txt">¿Qué tiene tu plato?</label><input id="partes-txt" value={text} maxLength={200} onChange={(e) => setText(e.target.value)} placeholder="Por ejemplo: arroz, pollo y menestra" /></div>
        <div className="row"><button className="btn select" type="submit" disabled={text.trim().length < 2 || an.isPending}>Separar por partes</button><button type="button" className="btn ghost" onClick={onBack}>‹ Volver</button></div>
      </form>
      {an.isError && <ErrorBox error={an.error} onRetry={() => an.mutate(text.trim())} />}
      {parts && parts.length === 0 && <p className="hint" role="status">No pudimos separar partes. Escribe los alimentos separados por comas.</p>}
      {parts && parts.length > 0 && <>
        {parts.map((p, i) => p.componentId ? (
          <fieldset key={i}>
            <legend>{p.label} <span className="hint">({p.unit})</span></legend>
            <div className="row">{p.options.map((o) => <Choice key={o.qty} type="radio" name={`parte-${i}`} checked={qty[`${i}`] === o.qty} onChange={() => setQty({ ...qty, [`${i}`]: o.qty })}>{o.label}</Choice>)}</div>
          </fieldset>
        ) : (
          <p key={i} className="status" role="note" data-testid="parte-desconocida"><strong>{p.normalized}</strong>: {NO_LO_TENGO}. Lo guardamos sin cifras y avisamos al equipo.</p>
        ))}
        <div className="field"><label htmlFor="partes-nombre">Ponle nombre (opcional)</label><input id="partes-nombre" value={name} maxLength={60} onChange={(e) => setName(e.target.value)} /></div>
        <button className="btn primary" disabled={!known.length && !unknown.length} onClick={() => onDone({ kind: "parts", parts: parts.flatMap((p, i) => (p.componentId ? [{ id: p.componentId, qty: qty[`${i}`] ?? 1 }] : [])), unknown: unknown.map((u) => u.normalized).filter((n) => /^[a-z0-9ñ ]{2,40}$/.test(n)), name: name.trim() })}>Seguir con este plato</button>
      </>}
    </section>
  );
}

/** Platos armados por partes: se repiten en un toque. */
export function CustomPlates() {
  const qc = useQueryClient(); const list = useCustomPlates();
  const done = () => { qc.invalidateQueries({ queryKey: ["custom-plates"] }); qc.invalidateQueries({ queryKey: ["energy-today"] }); };
  const eaten = useMutation({ mutationFn: (id: string) => api(`/plates/custom/${id}/eaten`, { method: "POST" }), onSuccess: done });
  const del = useMutation({ mutationFn: (id: string) => api(`/plates/custom/${id}`, { method: "DELETE" }), onSuccess: done });
  const again = useMutation({ mutationFn: (p: CustomPlate) => api("/plates/custom", { method: "POST", body: { name: p.name, parts: p.view.rows.map((r) => ({ id: r.id, qty: r.qty })), unknown: p.view.unknown, ate: true } }), onSuccess: done });
  if (!list.data?.length) return null;
  return (
    <section aria-labelledby="armados" style={{ marginTop: 18 }} data-testid="platos-armados">
      <h2 id="armados">Mis platos armados</h2>
      <ul style={{ listStyle: "none", padding: 0 }}>
        {list.data.map((p) => (
          <li key={p.id} className="card"><strong>{p.name}</strong> · {p.eaten ? "comido" : "guardado"}
            {!p.view.complete && <span className="hint"> · registro parcial</span>}
            {p.view.total && <div className="hint">≈ {p.view.total.est.kcal} kcal (estimación de referencia)</div>}
            <div className="row" style={{ marginTop: 8 }}>
              <button className="btn select" disabled={again.isPending} onClick={() => again.mutate(p)}>Repetir hoy</button>
              {!p.eaten && <button className="btn ghost" onClick={() => eaten.mutate(p.id)}>Lo comí</button>}
              <button className="btn ghost" onClick={() => del.mutate(p.id)} aria-label={`Borrar ${p.name}`}>Borrar</button>
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}
