import { Logotipo, Monolito } from "./brand";

/** Splash de marca (Apéndice A, pantalla 0): campo noche, Monolito oficial, logotipo y firma. */
export function Splash() {
  return (
    <div className="splash" role="status" aria-label="Ahú, de MOAI">
      <Monolito size={120} />
      <Logotipo on="noche" height={52} />
      <span className="firma">DE MOAI</span>
    </div>
  );
}
