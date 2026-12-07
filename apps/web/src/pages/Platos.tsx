import { Link } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api, type NutCatalog, type SavedPlate } from "../api";
import { ErrorBox, Loading } from "../ui";
import { CustomPlates } from "./FoodGuide";
import { History } from "./Food";

/** «Mis platos guardados»: los del catálogo y los que armaste por partes. */
export default function Platos() {
  const qc = useQueryClient();
  const cat = useQuery({ queryKey: ["nut-catalog"], queryFn: () => api<NutCatalog>("/nutrition/catalog") });
  const plates = useQuery({ queryKey: ["plates"], queryFn: () => api<SavedPlate[]>("/plates") });
  const done = () => { qc.invalidateQueries({ queryKey: ["plates"] }); qc.invalidateQueries({ queryKey: ["energy-today"] }); qc.invalidateQueries({ queryKey: ["day"] }); };
  const eaten = useMutation({ mutationFn: (id: string) => api(`/plates/${id}/eaten`, { method: "POST" }), onSuccess: done });
  const del = useMutation({ mutationFn: (id: string) => api(`/plates/${id}`, { method: "DELETE" }), onSuccess: done });
  if (cat.isLoading || plates.isLoading) return <main className="shell"><Loading /></main>;
  if (cat.error || !cat.data) return <main className="shell"><ErrorBox error={cat.error} onRetry={() => cat.refetch()} /></main>;
  const empty = (plates.data ?? []).length === 0;
  return (
    <main className="shell">
      <p className="label"><Link to="/yo">‹ Yo</Link></p>
      <h1>Mis platos guardados</h1>
      <CustomPlates />
      <History plates={plates.data ?? []} cat={cat.data} onEaten={(id) => eaten.mutate(id)} onDelete={(id) => del.mutate(id)} />
      {empty && <p data-testid="sin-platos">Cuando guardes un plato, aparecerá aquí.</p>}
      <Link className="btn select" to="/comer">Ir a Comer</Link>
    </main>
  );
}
