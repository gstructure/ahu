import { Link, useNavigate } from "react-router-dom";
import { useQueryClient } from "@tanstack/react-query";
import { tokenStore } from "../api";
import { ReportProblem } from "../support-ui";
import { InstallEntry } from "../pwa/InstallUI";

/** «Ajustes y datos»: privacidad, instalar, acerca de, reportar y salir. */
export default function Ajustes() {
  const nav = useNavigate(); const qc = useQueryClient();
  return (
    <main className="shell">
      <p className="label"><Link to="/yo">‹ Yo</Link></p>
      <h1>Ajustes y datos</h1>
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
