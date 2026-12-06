import { useEffect, useMemo, useState } from "react";
import { useLocation, useNavigate, useSearchParams } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api, type NutCatalog, type SavedPlate, type Sel } from "../api";
import { Loading, ErrorBox } from "../ui";
import FoodGuide, { CustomPlates, useGuide } from "./FoodGuide";
import ComerHome from "./ComerHome";
import Armar from "./Armar";
import PlatoRegistro from "./PlatoRegistro";
import { localDay } from "../voice";

type Size = "P" | "M" | "G" | "XG";
const SIZE_NAME: Record<Size, string> = { P: "Pequeña", M: "Regular", G: "Grande", XG: "Extra grande" };

export default function Food() {
  const qc = useQueryClient();
  const [params] = useSearchParams();
  const cat = useQuery({ queryKey: ["nut-catalog"], queryFn: () => api<NutCatalog>("/nutrition/catalog") });
  const plates = useQuery({ queryKey: ["plates"], queryFn: () => api<SavedPlate[]>("/plates") });
  const ready = useQuery({ queryKey: ["dish-ready"], queryFn: () => api<{ ready: { id: string; dishId: string; name: string } | null }>("/nutrition/requests/ready") }).data?.ready ?? null;

  const [sel, setSelRaw] = useState<Sel | null>(null);
  const nav = useNavigate(); const path = useLocation().pathname; const armar = path === "/comer/armar";
  const setArmar = (on: boolean) => nav(on ? "/comer/armar" : "/comer");
  // Registrar un plato vive en su propia ruta (sin barra inferior): elegir un plato la abre; volver la cierra.
  const setSel = (s: Sel | null) => { setSelRaw(s); if (s && path === "/comer") nav("/comer/plato"); };
  const back = () => { setSelRaw(null); nav("/comer"); };
  useEffect(() => { if (!sel && path === "/comer/plato") nav("/comer", { replace: true }); }, [sel, path, nav]);
  const [partsStart, setPartsStart] = useState(false);
  const guide = useGuide(); const [direct, setDirect] = useState(false); const [guideOpen, setGuideOpen] = useState(false);

  // Preselección desde el coach: /comer?plato=encebollado&tam=G
  useEffect(() => {
    const d = params.get("plato"); const t = params.get("tam") as Size | null;
    if (d === "ejecutivo") { nav("/comer/armar", { replace: true }); return; } // el coach lo manda a «Armar mi almuerzo»
    if (d === "ayer") {
      const list = plates.data ?? []; if (!list.length) return;
      const yest = localDay(new Date(Date.now() - 86_400_000));
      const p = list.find((x) => localDay(new Date(x.createdAt)) === yest) ?? list[0]!;
      setSel(p.view.selection); return;
    }
    if (d && !sel) setSel({ dishId: d, size: t && ["P", "M", "G", "XG"].includes(t) ? t : "M", beverage: { status: "unset" }, meal: null });
  }, [params, plates.data]); // eslint-disable-line react-hooks/exhaustive-deps
  const eaten = useMutation({
    mutationFn: (id: string) => api<{ micro: { key: string; text: string } }>(`/plates/${id}/eaten`, { method: "POST" }),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["plates"] }); qc.invalidateQueries({ queryKey: ["energy-today"] }); },
  });
  const del = useMutation({ mutationFn: (id: string) => api(`/plates/${id}`, { method: "DELETE" }), onSuccess: () => qc.invalidateQueries({ queryKey: ["plates"] }) });

  if (cat.isLoading) return <main className="shell"><Loading what="Cargando el catálogo" /></main>;
  if (cat.error || !cat.data) return <main className="shell"><ErrorBox error={cat.error} onRetry={() => cat.refetch()} /></main>;
  const c = cat.data;
  if (!c.servable) {
    return <main className="shell"><p className="label">Comida</p><h1>Estamos preparando Comer.</h1>
      <details className="panel"><summary>¿Por qué?</summary><p>Las referencias de platos se publican cuando el equipo de nutrición termina su revisión.</p></details></main>;
  }

  const dish = sel ? c.dishes.find((d) => d.id === sel.dishId) : undefined;

  // ------------ Armar mi almuerzo (v7) ------------
  if (armar && !sel) return <Armar cat={c} onBack={() => setArmar(false)} />;

  // ------------ guía (v5): primera vez o retomar; «Registrar directamente» la deja en pausa ------------
  const g = guide.data; const bypass = !!params.get("plato") || direct;
  if (!sel && !bypass) {
    if (guide.isLoading) return <main className="shell"><Loading what="Preparando Comer" /></main>;
    // Una vez abierta, la guía se queda hasta que la persona salga (si no, al completarse se desmontaría y perdería su pantalla final).
    // La guía nunca se abre sola (v7.1): Comer entra siempre en la pantalla nueva y la guía es un enlace discreto.
    if (g && guideOpen) {
      return <FoodGuide cat={c} guide={g} startParts={partsStart} onDirect={() => { setGuideOpen(false); setPartsStart(false); setDirect(true); }} onFreeConstructor={(s) => { setGuideOpen(false); setPartsStart(false); setSel(s); }} />;
    }
  }

  // ------------ inicio de Comer (v7) ------------
  if (!sel || !dish) {
    return (
      <ComerHome cat={c} plates={plates.data ?? []} onPick={setSel} onArmar={() => setArmar(true)}
        onParts={() => { setPartsStart(true); setGuideOpen(true); setDirect(false); }}
        top={ready ? (
          <div className="card clay coach-card" data-testid="plato-listo"><p className="label">Tu coach</p>
            <p style={{ marginTop: 0 }}>Ya tengo el {ready.name.toLowerCase()}. Lo puedes registrar directo.</p>
            <button className="btn select" onClick={() => { api(`/nutrition/requests/${ready.id}/ack`, { method: "POST" }).catch(() => undefined); setSel({ dishId: ready.dishId, size: "M", beverage: { status: "unset" }, meal: null }); }}>Registrarlo</button></div>
        ) : null}>
        {g && (
          <p className="comer-guia"><button type="button" className="link-btn" data-testid="abrir-guia" onClick={() => { api("/nutrition/guide", { method: "PUT", body: { status: "in_progress" } }).then(() => { qc.invalidateQueries({ queryKey: ["nut-guide"] }); setPartsStart(false); setGuideOpen(true); setDirect(false); }).catch(() => undefined); }}>¿Cómo armar un plato?</button></p>
        )}
        <CustomPlates />
        <History plates={plates.data ?? []} cat={c} onEaten={(id) => eaten.mutate(id)} onDelete={(id) => del.mutate(id)} />
        <EduCards cards={c.edu} />
      </ComerHome>
    );
  }

  return (
    <PlatoRegistro cat={c} sel={sel} firstTime={(plates.data ?? []).length === 0} onSel={(x) => setSel(x)} onBack={back} onLearn={() => { api("/nutrition/guide", { method: "PUT", body: { status: "in_progress" } }).then(() => { qc.invalidateQueries({ queryKey: ["nut-guide"] }); setPartsStart(false); setGuideOpen(true); setDirect(false); back(); }).catch(() => undefined); }} />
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
            {!p.view.coverage.complete && <span className="hint"> · hay partes sin cifras</span>}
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
