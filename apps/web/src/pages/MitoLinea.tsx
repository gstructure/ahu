import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { api } from "../api";
import { useKnowledge } from "../hooks";

/** Un dato corto sobre un mito, bajo el plato, una sola vez: se puede saltar. Sale de las fichas del conocimiento (nada se inventa aquí). */
export function MitoLinea({ id }: { id: string }) {
  const know = useKnowledge(); const qc = useQueryClient();
  const [more, setMore] = useState(false); const [gone, setGone] = useState(false);
  const seen = useMutation({ mutationFn: () => api(`/knowledge/${id}/seen`, { method: "POST" }), onSuccess: () => qc.invalidateQueries({ queryKey: ["knowledge"] }) });
  const card = know.data?.cards.find((c) => c.id === id);
  if (!card || card.state.seenAt || gone) return null;
  const dismiss = () => { setGone(true); seen.mutate(); };
  return (
    <div className="mito-linea" data-testid="mito-linea" role="note">
      <p><strong>{card.title}</strong> {card.short}{card.reviewPending ? <small className="hint"> · en revisión</small> : null}</p>
      {more && <p className="hint">{card.layers.oneMinute}</p>}
      <div className="row">
        {!more && <button type="button" onClick={() => setMore(true)}>Ver más</button>}
        <button type="button" onClick={dismiss}>{more ? "Entendido" : "Saltar"}</button>
      </div>
    </div>
  );
}
