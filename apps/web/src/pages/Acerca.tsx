import { useEffect, useRef } from "react";
import { Link } from "react-router-dom";
import { ALLERGEN_NOTE, DISCLAIMER, HELP_RESOURCES } from "@ahu/content";
import { HelpResources } from "../components";
import { PreviewAbout } from "../preview-about";

/** «Acerca de Ahú»: qué es, qué no es y a quién acudir. Es el único lugar donde se explica el alcance del piloto. */
export default function Acerca() {
  const title = useRef<HTMLHeadingElement>(null);
  useEffect(() => { title.current?.focus(); }, []);
  return (
    <main className="shell">
      <p className="label"><Link to="/yo">‹ Yo</Link></p>
      <h1 ref={title} tabIndex={-1}>Acerca de Ahú</h1>
      <section className="card" aria-label="Qué es">
        <p>Ahú es un acompañamiento para entrenar y comer mejor en tu día a día. Tu entrenamiento y tus platos los calcula un motor con reglas fijas; el coach con IA conversa contigo, pero no calcula nada.</p>
        <p>Es un piloto privado: por eso algunas cosas todavía cambian. Tus datos son tuyos; puedes descargarlos o borrarlos en «Privacidad y datos».</p>
      </section>
      <section className="card" aria-label="Qué no es">
        <p>{DISCLAIMER}</p>
        <p data-testid="aviso-alergias-acerca">{ALLERGEN_NOTE}</p>
        <HelpResources resources={[HELP_RESOURCES.ecu911]} disclaimer={null} />
      </section>
      <PreviewAbout />
      <p><Link className="btn ghost" to="/yo/privacidad">Privacidad y datos</Link></p>
    </main>
  );
}
