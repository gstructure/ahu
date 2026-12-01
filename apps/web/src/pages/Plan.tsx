import { useEffect, useRef, useState } from "react";
import { Link, Navigate } from "react-router-dom";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { OFFER } from "@ahu/content";
import { api, type OfferRes } from "../api";
import { useOffer, useRefreshWeekly } from "../hooks";
import { Choice, ErrorBox, Loading } from "../ui";

/** Oferta ilustrativa (Doc 01 §12): hipótesis de precio, sin cobro, sin tarjeta, sin prueba gratis. */
export default function PlanOffer() {
  const offer = useOffer(); const refresh = useRefreshWeekly(); const qc = useQueryClient();
  /** La tarjeta automática es de una sola exposición: se retira de inmediato de la memoria, sin esperar al servidor. */
  const hideAuto = (outcome?: "interest" | "dismissed") => qc.setQueryData<OfferRes>(["offer"], (o) => (o?.eligible ? { ...o, auto: false, ...(outcome ? { outcome } : {}) } : o));
  const [reason, setReason] = useState(""); const [done, setDone] = useState<"" | "interest" | "dismissed">("");
  const viewed = useRef(false);
  useEffect(() => { if (offer.data?.eligible && !viewed.current) { viewed.current = true; api("/offer/viewed", { method: "POST" }).catch(() => undefined); hideAuto(); } }, [offer.data]);
  const interest = useMutation({ mutationFn: () => api("/offer/interest", { method: "POST" }), onSuccess: () => { setDone("interest"); hideAuto("interest"); refresh(); } });
  const dismiss = useMutation({ mutationFn: () => api("/offer/dismiss", { method: "POST", body: reason ? { reason } : {} }), onSuccess: () => { setDone("dismissed"); hideAuto("dismissed"); refresh(); } });
  if (offer.isLoading) return <main className="shell"><Loading /></main>;
  if (offer.error) return <main className="shell"><ErrorBox error={offer.error} onRetry={() => offer.refetch()} /></main>;
  if (!offer.data?.eligible) return <Navigate to="/" replace />;
  if (done) return <main className="shell"><h1>Gracias.</h1><p>{OFFER.thanks}</p><Link className="btn ghost" to="/">Volver a Hoy</Link></main>;
  return (
    <main className="shell">
      <p className="label">El plan</p>
      <h1>Conocer el plan</h1>
      <p data-testid="offer-price">{OFFER.priceLine(offer.data.price.usd)}</p>
      <button className="btn primary" disabled={interest.isPending} onClick={() => interest.mutate()}>{OFFER.interest}</button>
      <fieldset style={{ marginTop: 18 }}>
        <legend>{OFFER.reasonQuestion}</legend>
        {OFFER.reasons.map((r) => <Choice key={r.id} type="radio" name="reason" value={r.id} checked={reason === r.id} onChange={() => setReason(r.id)}>{r.label}</Choice>)}
      </fieldset>
      <button className="btn ghost" disabled={dismiss.isPending} onClick={() => dismiss.mutate()}>{OFFER.dismiss}</button>
      {(interest.isError || dismiss.isError) && <ErrorBox error={interest.error ?? dismiss.error} />}
    </main>
  );
}
