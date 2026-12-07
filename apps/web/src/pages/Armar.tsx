import { useMemo, useRef, useState, type ReactNode } from "react";
import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api, newKey, type ComputeRes, type NutCatalog, type Sel } from "../api";
import { reasonLabel } from "../components";
import { ErrorBox } from "../ui";
import { useDay } from "../hooks";
import PlatoAnotado from "./PlatoAnotado";
import { PlatoTres, dishLabel, dishName } from "./plato-ui";
import { MitoLinea } from "./MitoLinea";
import ArmarMomento from "./ArmarMomento";
import { MOMENTS, MOMENT_LABEL, type Moment } from "@ahu/shared";

type Opt = { key: string; label: string };
const SOPAS: Opt[] = [{ key: "caldo_bolas", label: "Caldo de bolas" }, { key: "caldo_patas", label: "Caldo de patas" }, { key: "locro", label: "Locro" }, { key: "none", label: "Sin sopa" }];
const SOPAS_OTRA: Opt[] = [{ key: "sopa_almuerzo", label: "Sopa del almuerzo" }, { key: "consome", label: "Consomé" }, { key: "sopa_fideo", label: "Sopa de fideo" }, { key: "unknown", label: "No sé cuál" }];
const SEGUNDOS = ["seco_chivo", "guatita", "seco_pollo", "menestra"] as const;
const SEGUNDO_LABEL: Record<string, string> = { menestra: "Menestra con carne" };
const BEBIDAS: Opt[] = [{ key: "jugo_stevia", label: "Jugo sin azúcar" }, { key: "cola", label: "Cola" }, { key: "agua", label: "Agua" }, { key: "none", label: "Sin bebida" }];
const BEBIDAS_OTRA: Opt[] = [{ key: "jugo", label: "Jugo con azúcar" }, { key: "cola_zero", label: "Cola Zero" }, { key: "unknown", label: "Otra bebida" }];

const soupLabel = (k: string) => [...SOPAS, ...SOPAS_OTRA].find((o) => o.key === k)?.label ?? k;
const drinkLabel = (k: string) => [...BEBIDAS, ...BEBIDAS_OTRA].find((o) => o.key === k)?.label ?? k;

/** «Armar mi comida»: el momento (desayuno, almuerzo, merienda, piqueo) se preselecciona por la hora de Guayaquil y se cambia con un toque. */
export default function Armar({ cat, onBack }: { cat: NutCatalog; onBack: () => void }) {
  const day = useDay();
  const [elegido, setElegido] = useState<Moment | null>(null);
  const moment: Moment = elegido ?? day.data?.suggestedMoment ?? "almuerzo";
  const tabs = (
    <div className="armar-momentos" role="tablist" aria-label="Qué comida fue" data-testid="armar-momentos">
      {MOMENTS.map((m) => <button key={m} type="button" role="tab" aria-selected={m === moment} className={m === moment ? "on" : ""} onClick={() => setElegido(m)}>{MOMENT_LABEL[m]}</button>)}
    </div>
  );
  if (!elegido && !day.data) return <main className="shell armar" data-testid="armar"><div className="armar-head"><h1>Armar mi comida</h1></div></main>;
  return moment === "almuerzo" ? <ArmarAlmuerzo key="almuerzo" cat={cat} onBack={onBack} tabs={tabs} /> : <ArmarMomento key={moment} moment={moment} onBack={onBack} tabs={tabs} />;
}

/** Almuerzo: sopa + segundo + bebida como se comieron. Cualquier combinación es válida; el servidor suma solo lo que tiene. */
function ArmarAlmuerzo({ cat, onBack, tabs }: { cat: NutCatalog; onBack: () => void; tabs: ReactNode }) {
  const qc = useQueryClient();
  const [sopa, setSopa] = useState<string | null>(null);
  const [segundo, setSegundo] = useState<string | null>(null);
  const [bebida, setBebida] = useState<string | null>(null);
  const [open, setOpen] = useState<{ sopa: boolean; segundo: boolean; bebida: boolean }>({ sopa: false, segundo: false, bebida: false });
  const [saved, setSaved] = useState<{ text: string; id: string } | null>(null);
  const dayNow = useDay();
  const keyRef = useRef(newKey());

  const sel: Sel | null = useMemo(() => {
    if (!segundo) return null;
    const beverage: Sel["beverage"] = bebida === null ? { status: "unset" } : bebida === "none" ? { status: "none" } : bebida === "unknown" ? { status: "unknown" }
      : bebida === "jugo_stevia" ? { status: "selected", id: "jugo" as never, stevia: true } : { status: "selected", id: bebida as never };
    const base: Sel = { dishId: segundo, size: "M", beverage };
    if (sopa === null) return { ...base, meal: null };
    if (sopa === "none") return { ...base, meal: "second_only" };
    if (sopa === "unknown") return { ...base, meal: "soup_and_second", soup: { status: "unknown" } };
    return { ...base, meal: "soup_and_second", soup: { status: "selected", id: sopa as never } };
  }, [sopa, segundo, bebida]);
  const selJson = JSON.stringify(sel);
  const calc = useQuery({
    queryKey: ["armar-compute", selJson],
    queryFn: () => api<ComputeRes>("/nutrition/compute", { method: "POST", body: { selection: sel } }),
    enabled: !!sel, placeholderData: keepPreviousData,
  });
  const view = calc.data?.view;
  const complete = !!(sopa && segundo && bebida);
  const parts = [sopa && sopa !== "none" ? soupLabel(sopa) : null, segundo ? (SEGUNDO_LABEL[segundo] ?? dishName(cat, segundo)) : null, bebida && bebida !== "none" ? drinkLabel(bebida) : null].filter(Boolean) as string[];

  const save = useMutation({
    mutationFn: async () => {
      const r = await api<{ id: string }>("/plates", { method: "POST", body: { selection: sel, moment: "almuerzo" }, idempotencyKey: keyRef.current });
      const e = await api<{ micro: { text: string } }>(`/plates/${r.id}/eaten`, { method: "POST" });
      return { text: e.micro.text, id: r.id };
    },
    onSuccess: (r) => { setSaved(r); qc.invalidateQueries({ queryKey: ["plates"] }); qc.invalidateQueries({ queryKey: ["energy-today"] }); qc.invalidateQueries({ queryKey: ["day"] }); },
  });

  const otros = cat.dishes.filter((d) => !(SEGUNDOS as readonly string[]).includes(d.id));
  const extraSegundo = segundo && !(SEGUNDOS as readonly string[]).includes(segundo) ? segundo : null;
  const pick = <T extends "sopa" | "segundo" | "bebida">(g: T, set: (k: string) => void, k: string) => { set(k); keyRef.current = newKey(); setOpen((o) => ({ ...o, [g]: false })); };

  if (saved) {
    return (
      <main className="shell armar" data-testid="armar-guardado">
        <div className="armar-head"><h1>Almuerzo guardado</h1></div>
        <div className="armar-resumen">
          <PlatoTres soup={!!sopa && sopa !== "none"} main drink={!!bebida && bebida !== "none"} />
          <div className="t"><span>Tu almuerzo de hoy</span><b>{parts.join(" + ")}</b></div>
        </div>
        {(calc.data?.hands ?? []).length > 0 && (
          <section className="registro-mano" data-testid="plato-mano" aria-label="Tu almuerzo, medido con tu mano">
            <p className="registro-rot">TU ALMUERZO, MEDIDO CON TU MANO</p>
            {calc.data!.hands.map((h) => (
              <div key={h.hand} className="registro-fila"><span className="n" style={{ background: h.hand === "palma" ? "var(--elefante-suave)" : h.hand === "puño" ? "var(--sol)" : "var(--lila)" }}>{h.n}</span>
                <span className="t"><b>{h.title}</b><small>{h.from}</small></span></div>
            ))}
          </section>
        )}
        <p role="status" className="armar-nota">{saved.text}</p>
        <PlatoAnotado entryId={saved.id} onClose={onBack} />
        
      </main>
    );
  }

  const Grupo = ({ n, color, title, id, opts, other, current, set, g, extra }: { n: number; color: string; title: string; id: string; opts: Opt[]; other?: Opt[]; current: string | null; set: (k: string) => void; g: "sopa" | "segundo" | "bebida"; extra?: Opt | null }) => (
    <fieldset className="armar-grupo" data-testid={`armar-${id}`}>
      <legend><span className="armar-num" style={{ background: color }} aria-hidden="true">{n}</span>{title}</legend>
      <div className="armar-chips">
        {extra && <button type="button" aria-pressed={current === extra.key} onClick={() => pick(g, set, extra.key)}>{extra.label}</button>}
        {opts.map((o) => <button key={o.key} type="button" aria-pressed={current === o.key} onClick={() => pick(g, set, o.key)}>{o.label}</button>)}
        {other && <button type="button" aria-expanded={open[g]} onClick={() => setOpen((x) => ({ ...x, [g]: !x[g] }))}>{g === "segundo" ? "Otro" : "Otra"}</button>}
      </div>
      {other && open[g] && <div className="armar-chips" data-testid={`armar-${id}-otras`}>{other.map((o) => <button key={o.key} type="button" aria-pressed={current === o.key} onClick={() => pick(g, set, o.key)}>{o.label}</button>)}</div>}
    </fieldset>
  );

  const segOpts: Opt[] = SEGUNDOS.map((id) => ({ key: id, label: SEGUNDO_LABEL[id] ?? dishName(cat, id) }));
  const otrosOpts: Opt[] = otros.map((d) => ({ key: d.id, label: dishLabel(d.name) }));
  const sopaExtra = sopa && SOPAS_OTRA.some((o) => o.key === sopa) ? SOPAS_OTRA.find((o) => o.key === sopa)! : null;
  const bebidaExtra = bebida && BEBIDAS_OTRA.some((o) => o.key === bebida) ? BEBIDAS_OTRA.find((o) => o.key === bebida)! : null;
  const showNums = !!view && !view.numbersHidden && !!view.display;
  const hasArroz = !!view?.rows.some((r) => r.id === "arroz");

  return (
    <main className="shell armar" data-testid="armar">
      <div className="armar-head">
        <button type="button" className="armar-back" aria-label="Volver" onClick={onBack}>
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" aria-hidden="true"><path d="M15 5l-7 7 7 7" /></svg>
        </button>
        <h1>Armar mi comida</h1>
      </div>
      {tabs}

      <div className="armar-resumen" data-testid="armar-resumen">
        <PlatoTres soup={!!sopa && sopa !== "none"} main={!!segundo} drink={!!bebida && bebida !== "none"} />
        <div className="t">
          <span>Tu almuerzo de hoy</span>
          <b>{parts.join(" + ") || "Elige lo que comiste"}</b>
          {showNums && <small data-testid="armar-total">≈ {Math.round(view!.display!.est.kcal)} kcal (referencia){view && !view.coverage.complete ? ` · sin sumar: ${view.coverage.reasons.map(reasonLabel).join(", ")}` : ""}</small>}
          {view && !view.coverage.complete && !showNums && complete && <small>{view.coverage.reasons.map(reasonLabel).join(" · ")}</small>}
        </div>
      </div>

      <Grupo n={1} color="var(--sol)" title="Sopa" id="sopa" opts={SOPAS} other={SOPAS_OTRA} current={sopa} set={setSopa} g="sopa" extra={sopaExtra} />
      <Grupo n={2} color="#FF8FAE" title="Segundo" id="segundo" opts={segOpts} other={otrosOpts} current={segundo} set={setSegundo} g="segundo" extra={extraSegundo ? { key: extraSegundo, label: dishName(cat, extraSegundo) } : null} />
      <Grupo n={3} color="var(--menta)" title="Bebida" id="bebida" opts={BEBIDAS} other={BEBIDAS_OTRA} current={bebida} set={setBebida} g="bebida" extra={bebidaExtra} />

      {hasArroz && <MitoLinea id={segundo === "menestra" ? "cap_arroz_menestra" : bebida === "jugo" || bebida === "jugo_stevia" ? "cap_jugo_fruta" : "myth_arroz"} />}
      <p className="armar-nota">¿No está? Escríbelo en «Otro» y lo armamos por partes.</p>
      {calc.isError && <ErrorBox error={calc.error} onRetry={() => calc.refetch()} />}
      {save.isError && <ErrorBox error={save.error} onRetry={() => save.mutate()} />}
      <div className="armar-pie">
        <button type="button" className="btn primary" disabled={!complete || !view || save.isPending} onClick={() => save.mutate()}>Guardar almuerzo</button>
        {!complete && <p className="armar-nota" role="status">Elige {[!sopa && "la sopa", !segundo && "el segundo", !bebida && "la bebida"].filter(Boolean).join(", ")} (o «Sin…»).</p>}
      </div>
    </main>
  );
}
