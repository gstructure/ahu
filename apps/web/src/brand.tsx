import icono from "./brand/ahu-icono.svg";
import logotipoPapel from "./brand/ahu-logotipo-papel.svg";
import logotipoTinta from "./brand/ahu-logotipo-tinta.svg";

/** Piezas de la identidad de marca (archivos oficiales en src/brand). Nunca se redibujan. */
export function Monolito({ size = 120, title = "Ahú" }: { size?: number; title?: string }) {
  return <img src={icono} width={size} height={size} alt={title} style={{ display: "block", borderRadius: size * 0.225 }} />;
}
/** Logotipo «ahú» en trazos. `on="noche"` usa la versión papel (para fondos oscuros); `on="papel"` la tinta. */
export function Logotipo({ on = "papel", height = 30 }: { on?: "noche" | "papel"; height?: number }) {
  return <img src={on === "noche" ? logotipoPapel : logotipoTinta} height={height} alt="ahú" style={{ display: "block", height, width: "auto" }} />;
}
