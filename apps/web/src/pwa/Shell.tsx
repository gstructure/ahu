import { PREVIEW } from "@ahu-preview";
import { useLocation } from "react-router-dom";
import { showNav } from "../chrome";
import { useOnline } from "./install";
import { useUpdate } from "./update";

/** Sin señal (solo con servidor real): una pantalla tranquila; lo hecho está guardado. */
export function OfflineScreen() {
  return (
    <main className="shell offline" data-testid="offline" role="alert">
      <h1 tabIndex={-1} ref={(el) => el?.focus()}>Ahú</h1>
      <p className="lede">No hay conexión. Lo que hiciste está guardado; cuando vuelva la señal, seguimos.</p>
    </main>
  );
}

export const useOffline = () => { const on = useOnline(); return !PREVIEW && !on; };

/** «Hay una versión nueva»: discreto, solo en pantallas con barra inferior (nunca en sesión ni recorridos guiados) y solo se recarga al tocar. */
export function UpdateNotice() {
  const { need, update } = useUpdate();
  const path = useLocation().pathname;
  if (!need || !showNav(path)) return null;
  return (
    <div className="update-notice" data-testid="update-notice" role="status">
      <span>Hay una versión nueva</span><span aria-hidden="true"> · </span>
      <button type="button" onClick={update}>Actualizar</button>
    </div>
  );
}
