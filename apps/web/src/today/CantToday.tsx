import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useMutation } from "@tanstack/react-query";
import { api } from "../api";
import { BottomSheet } from "../chrome";
import { ErrorBox } from "../ui";
import { useStartSession } from "../hooks";

type LifeAction = { type: string; kind: "minimal_session" | "home_session" | "dish_shortcut" | "rest"; line: string; cta: string; countsAsDay: boolean };
const OPTIONS: { type: "tarde" | "sin_gym" | "descanso"; title: string; sub: string }[] = [
  { type: "tarde", title: "Tengo poco tiempo", sub: "Una versión de 15 minutos" },
  { type: "sin_gym", title: "No estoy en el gimnasio", sub: "La misma sesión, en casa" },
  { type: "descanso", title: "Necesito descansar", sub: "Hoy descansas; tu entreno pasa al siguiente día libre" },
];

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
    <BottomSheet title="¿Qué pasó?" onClose={onClose}>
      {!action ? (
        <div className="sheet-options" role="group" aria-label="Opciones para hoy">
          {OPTIONS.map((o) => (
            <button key={o.type} type="button" className="sheet-option" disabled={pick.isPending} onClick={() => pick.mutate(o.type)}>
              <strong>{o.title}</strong><span>{o.sub}</span>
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
      <button type="button" className="link-btn block" onClick={onClose}>Cerrar</button>
    </BottomSheet>
  );
}
