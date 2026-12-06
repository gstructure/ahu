import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useMutation } from "@tanstack/react-query";
import { api } from "../api";
import { BottomSheet } from "../chrome";
import { ErrorBox } from "../ui";
import { useStartSession } from "../hooks";

type LifeAction = { type: string; kind: "minimal_session" | "home_session" | "dish_shortcut" | "rest"; line: string; cta: string; countsAsDay: boolean };
const OPTIONS: { type: "tarde" | "sin_gym" | "descanso"; title: string; tile: string; icon: "15" | "casa" | "zz" }[] = [
  { type: "tarde", title: "Tengo poco tiempo", tile: "sol", icon: "15" },
  { type: "sin_gym", title: "Entreno en casa", tile: "menta", icon: "casa" },
  { type: "descanso", title: "Necesito descansar", tile: "lila", icon: "zz" },
];
const Tile = ({ icon }: { icon: "15" | "casa" | "zz" }) => icon === "casa"
  ? <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinejoin="round" aria-hidden="true" focusable="false"><path d="M3 11l9-7 9 7v9H3z" /></svg>
  : <span aria-hidden="true">{icon === "15" ? "15" : "Zz"}</span>;

/** «Hoy no puedo así»: hoja desde abajo con tres salidas grandes; cada una muestra el resultado y un solo botón. */
export function CantToday({ onClose, onRest, nextLine }: { onClose: () => void; onRest: () => void; /** Frase del motor según lo que se elija: qué cuenta hoy y qué sigue. */ nextLine?: (kind: LifeAction["kind"]) => string }) {
  const nav = useNavigate(); const start = useStartSession();
  const [action, setAction] = useState<LifeAction | null>(null);
  const pick = useMutation({ mutationFn: (type: string) => api<{ action: LifeAction }>("/life-events", { method: "POST", body: { type } }), onSuccess: (r) => setAction(r.action) });
  const run = () => {
    if (!action) return;
    if (action.kind === "minimal_session") start.mutate({ minimal: true }, { onSuccess: () => nav("/sesion") });
    else if (action.kind === "home_session") start.mutate({ home: true }, { onSuccess: () => nav("/sesion") });
    else { onRest(); onClose(); }
  };
  return (
    <BottomSheet title="¿Qué pasa hoy?" onClose={onClose}>
      {!action ? (
        <div className="sheet-options" role="group" aria-label="Opciones para hoy">
          {OPTIONS.map((o) => (
            <button key={o.type} type="button" className="sheet-option big" disabled={pick.isPending} onClick={() => pick.mutate(o.type)}>
              <span className={`tile ${o.tile}`}><Tile icon={o.icon} /></span><strong>{o.title}</strong>
            </button>
          ))}
        </div>
      ) : (
        <div role="status" data-testid="se-complico-accion">
          <p>{action.line}</p>
          {nextLine && <p data-testid="que-sigue"><strong>{nextLine(action.kind)}</strong></p>}
          <button type="button" className="btn primary big" disabled={start.isPending} onClick={run}>{action.cta}</button>
          {start.isError && <ErrorBox error={start.error} onRetry={run} />}
        </div>
      )}
      {pick.isError && <ErrorBox error={pick.error} />}
    </BottomSheet>
  );
}
