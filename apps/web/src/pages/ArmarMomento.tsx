import { useMemo, useState, type ReactNode } from "react";
import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { MOMENT_LOWER, type Moment } from "@ahu/shared";
import { api } from "../api";
import { ErrorBox } from "../ui";
import PlatoAnotado from "./PlatoAnotado";
import { PlatoTres } from "./plato-ui";
import { GRUPOS, juntar } from "./armar-momentos";

type PartsView = { numbersHidden: boolean; complete: boolean; unknown: string[]; missingNote?: string | null; total?: { est: { kcal: number } } };
const ART = (m: string) => `Tu ${m} de hoy`;

/** Desayuno, merienda o piqueo: tres toques, como el almuerzo. Lo que todavía no tenemos se guarda sin cifras, nunca como cero. */
export default function ArmarMomento({ moment, onBack, tabs }: { moment: Exclude<Moment, "almuerzo">; onBack: () => void; tabs: ReactNode }) {
  const qc = useQueryClient(); const grupos = GRUPOS[moment]; const lower = MOMENT_LOWER[moment];
  const [elegido, setElegido] = useState<Record<string, string>>({});
  const [saved, setSaved] = useState<{ id: string } | null>(null);
  const j = useMemo(() => juntar(grupos, elegido), [grupos, elegido]);
  const calc = useQuery({
    queryKey: ["armar-momento", moment, JSON.stringify([j.parts, j.unknown])],
    queryFn: () => api<PartsView>("/nutrition/parts/compute", { method: "POST", body: { parts: j.parts, unknown: j.unknown } }),
    enabled: j.parts.length + j.unknown.length > 0, placeholderData: keepPreviousData,
  });
  const v = calc.data;
  const save = useMutation({
    mutationFn: () => api<{ id: string }>("/plates/custom", { method: "POST", body: { parts: j.parts, unknown: j.unknown, name: j.labels.join(" + ").slice(0, 80), ate: true, moment } }),
    onSuccess: (r) => { setSaved(r); for (const k of ["plates", "custom-plates", "energy-today", "day"]) qc.invalidateQueries({ queryKey: [k] }); },
  });
  const falta = grupos.filter((g) => !elegido[g.id]).map((g) => g.title.toLowerCase());

  return (
    <main className="shell armar" data-testid="armar-momento">
      <div className="armar-head">
        <button type="button" className="armar-back" aria-label="Volver" onClick={onBack}><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" aria-hidden="true"><path d="M15 5l-7 7 7 7" /></svg></button>
        <h1>Armar mi comida</h1>
      </div>
      {tabs}
      <div className="armar-resumen" data-testid="armar-resumen">
        <PlatoTres soup={false} main={j.labels.length > 0} drink={!!elegido["bebida"] && elegido["bebida"] !== "nada"} />
        <div className="t">
          <span>{ART(lower)}</span>
          <b>{j.labels.join(" + ") || "Elige lo que comiste"}</b>
          {v && !v.numbersHidden && v.total && <small data-testid="armar-total">≈ {Math.round(v.total.est.kcal)} kcal (referencia)</small>}
          {v?.missingNote && <small data-testid="armar-falta">{v.missingNote}</small>}
        </div>
      </div>
      {grupos.map((g, i) => (
        <fieldset key={g.id} className="armar-grupo" data-testid={`armar-${g.id}`}>
          <legend><span className="armar-num" style={{ background: g.color }} aria-hidden="true">{i + 1}</span>{g.title}</legend>
          <div className="armar-chips">
            {g.opts.map((o) => <button key={o.key} type="button" aria-pressed={elegido[g.id] === o.key} onClick={() => { setElegido((x) => ({ ...x, [g.id]: o.key })); }}>{o.label}</button>)}
          </div>
        </fieldset>
      ))}
      <p className="armar-nota">¿No está? Lo anotamos como pendiente y lo sumamos cuando lo tengamos.</p>
      {save.isError && <ErrorBox error={save.error} onRetry={() => save.mutate()} />}
      <div className="armar-pie">
        <button type="button" className="btn primary" disabled={falta.length > 0 || save.isPending || (j.parts.length + j.unknown.length === 0)} onClick={() => save.mutate()} data-testid="armar-guardar">Guardar {lower}</button>
        {falta.length > 0 && <p className="armar-nota" role="status">Elige {falta.join(", ")} (o «Nada»).</p>}
        {falta.length === 0 && j.parts.length + j.unknown.length === 0 && <p className="armar-nota" role="status">Elige al menos una cosa que comiste.</p>}
      </div>
      {saved && <PlatoAnotado entryId={saved.id} onClose={onBack} />}
    </main>
  );
}
