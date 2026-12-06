import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { PREVIEW, resetPreview, setTestMode, testModeOn } from "@ahu-preview";
import { useMeta } from "./hooks";

/** Solo en la versión de demostración: alcance de la prueba, datos y empezar de cero. Vive en Yo › Ajustes y datos › Acerca de Ahú. */
export function PreviewAbout() {
  const qc = useQueryClient();
  const relay = useMeta().data?.coachRelay === true;
  const [test, setTest] = useState(() => testModeOn?.() === true);
  if (!PREVIEW) return null;
  const reset = async () => { if (!confirm("Esto borra a la persona de muestra y todo lo que hiciste en este navegador. ¿Empezar de cero?")) return; await resetPreview?.(); location.assign(location.pathname); };
  return (
    <section className="card" aria-label="Acerca de esta prueba" data-testid="preview-about">
      <h2>Acerca de esta prueba</h2>
      <p>Esto es una vista previa de Ahú con una persona de muestra. Todo corre en tu navegador{relay ? ", salvo los mensajes que le escribes al coach, que se envían a un servicio de IA (Amazon Bedrock) para responderte." : " y no se envía a ningún servidor; el coach responde con textos de muestra."}</p>
      <p>Tus datos de la prueba viven en este teléfono o navegador. Si abres la prueba en otro lugar, empiezas de cero.</p>
      <p data-testid="about-install">Si instalas Ahú en tu pantalla de inicio, la app instalada guarda sus propios datos: empieza de cero, aparte de lo que hiciste en el navegador.</p>
      <label className="choice" data-testid="modo-prueba"><input type="checkbox" checked={test} onChange={(e) => { setTest(e.target.checked); setTestMode?.(e.target.checked); qc.invalidateQueries(); }} /><span>Modo de prueba: poder hacer la revisión de la semana cualquier día (solo para probar; en la app real la revisión es el domingo).</span></label>
      <button type="button" className="btn ghost" onClick={reset}>Empezar de cero</button>
    </section>
  );
}
