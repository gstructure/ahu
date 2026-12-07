import { Link, useNavigate } from "react-router-dom";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { api, tokenStore } from "../api";
import { useFoodProfile } from "./FoodGuide";
import { ReportProblem } from "../support-ui";
import { InstallEntry } from "../pwa/InstallUI";

const MODOS = [["mano", "Mano"], ["macros", "Macros"], ["calorias", "Calorías"]] as const;

/** «Elegir cómo veo mis platos» (antes vivía en la guía de Comer). Con D10 no existe: solo se ve la mano. */
function ComoVeoMisPlatos() {
  const qc = useQueryClient(); const perfil = useFoodProfile();
  const [nota, setNota] = useState("");
  const elegir = useMutation({
    mutationFn: (m: "mano" | "macros" | "calorias") => api<{ requested: string; pendingReview: boolean }>("/nutrition/food-mode", { method: "PUT", body: { mode: m } }),
    onSuccess: (r) => {
      setNota(r.pendingReview ? "Guardado. El conteo diario llega cuando el equipo de nutrición termine su revisión; por ahora verás cada plato con su referencia." : `Listo: verás tus platos en ${MODOS.find(([k]) => k === r.requested)?.[1] ?? "Mano"}.`);
      for (const k of ["food-profile", "nut-catalog", "nut-compute", "plates", "custom-plates", "energy-today", "day", "assessment"]) qc.invalidateQueries({ queryKey: [k] });
    },
  });
  if (!perfil.data || perfil.data.protected) return null;
  const actual = perfil.data.foodMode === "plato" ? null : perfil.data.foodMode;
  return (
    <section aria-labelledby="modo-platos" data-testid="modo-platos" style={{ marginBottom: 16 }}>
      <h2 id="modo-platos">Cómo veo mis platos</h2>
      <div className="chips" role="group" aria-label="Cómo veo mis platos">
        {MODOS.map(([k, n]) => <button key={k} type="button" className="chip" aria-pressed={actual === k} disabled={elegir.isPending} onClick={() => elegir.mutate(k)}>{n}</button>)}
      </div>
      <p className="hint" role="status" aria-live="polite" style={{ minHeight: 24 }}>{nota}</p>
    </section>
  );
}

/** «Ajustes y datos»: privacidad, instalar, acerca de, reportar y salir. */
export default function Ajustes() {
  const nav = useNavigate(); const qc = useQueryClient();
  return (
    <main className="shell">
      <p className="label"><Link to="/yo">‹ Yo</Link></p>
      <h1>Ajustes y datos</h1>
      <ComoVeoMisPlatos />
      <ul className="dish-list" aria-label="Ajustes" style={{ listStyle: "none", padding: 0 }}>
        <li><Link className="btn ghost dish-btn" to="/yo/privacidad"><span><strong>Privacidad y datos</strong></span></Link></li>
        <li><Link className="btn ghost dish-btn" to="/yo/acerca"><span><strong>Acerca de Ahú</strong></span></Link></li>
        <li><InstallEntry /></li>
      </ul>
      <ReportProblem />
      <p style={{ marginTop: 18 }}><button className="btn ghost" onClick={() => { tokenStore.clear(); qc.clear(); nav("/entrar"); }}>Salir</button></p>
    </main>
  );
}
