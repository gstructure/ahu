import type { ReactNode } from "react";
import { ApiError } from "./api";
import { Loader } from "./loader";

export function Choice(props: { type: "radio" | "checkbox"; name: string; checked: boolean; onChange: (v: boolean) => void; children: ReactNode; value?: string }) {
  return (
    <label className="choice">
      <input type={props.type} name={props.name} value={props.value} checked={props.checked} onChange={(e) => props.onChange(e.target.checked)} />
      <span>{props.children}</span>
    </label>
  );
}

/** Pregunta tri-estado: "No sé" y "Prefiero no responder" nunca se convierten en "No". */
export function TriQuestion(props: { name: string; legend: string; hint?: string; value: string | undefined; onChange: (v: "yes" | "no" | "unknown" | "skipped") => void }) {
  const opts: [string, string][] = [["no", "No"], ["yes", "Sí"], ["unknown", "No sé"], ["skipped", "Prefiero no responder"]];
  return (
    <fieldset>
      <legend>{props.legend}</legend>
      {props.hint && <p className="hint">{props.hint}</p>}
      {opts.map(([v, l]) => (
        <Choice key={v} type="radio" name={props.name} value={v} checked={props.value === v} onChange={() => props.onChange(v as "yes")}>{l}</Choice>
      ))}
    </fieldset>
  );
}

export function Loading({ what = "Un momento" }: { what?: string }) {
  return <Loader size="card" label={what} />;
}

export function ErrorBox({ error, onRetry }: { error: unknown; onRetry?: () => void }) {
  const offline = error instanceof ApiError && error.status === 0;
  return (
    <div className="status" role="alert">
      <p>{offline ? "No pudimos conectar. Revisa tu conexión; tus respuestas guardadas siguen ahí." : "Algo no salió como esperábamos. Tus datos guardados siguen intactos."}</p>
      <div className="row">
        {onRetry && <button className="btn ghost" onClick={onRetry}>Reintentar</button>}
        <a className="btn ghost" href="/">Ir a Hoy</a>
      </div>
    </div>
  );
}

export function Progress({ step, total }: { step: number; total: number }) {
  return (
    <div className="progress" role="img" aria-label={`Paso ${step + 1} de ${total}`}>
      {Array.from({ length: total }, (_, i) => <i key={i} className={i <= step ? "on" : ""} />)}
    </div>
  );
}
