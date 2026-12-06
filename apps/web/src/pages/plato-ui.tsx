import type { NutCatalog } from "../api";

/** Nombre corto y legible de un plato (quita el rótulo interno de los «ejecutivos»). */
export function dishLabel(name: string): string {
  const ej = /^Almuerzo ejecutivo · /.test(name);
  const n = name.replace(/^Almuerzo ejecutivo · /, "").replace(/\s*\(sopa \+ segundo \+ jugo\)\s*$/, "") + (ej ? " con arroz, menestra y maduro" : "");
  return n.charAt(0).toUpperCase() + n.slice(1);
}
export const dishName = (cat: NutCatalog, id: string) => { const d = cat.dishes.find((x) => x.id === id); return d ? dishLabel(d.name) : id; };

/** Plato visto desde arriba; sus tres colores vienen del contenido (o de la paleta de respaldo, sin repetir el del vecino). */
export function PlatoDot({ colors, size = 40 }: { colors: readonly [string, string, string]; size?: number }) {
  const [a, b, c] = colors;
  return (
    <svg className="plato-dot" width={size} height={size} viewBox="0 0 40 40" aria-hidden="true" focusable="false">
      <circle cx="20" cy="20" r="19" fill="#F2F0EA" /><circle cx="20" cy="20" r="14" fill="#fff" />
      <circle cx="16" cy="17" r="6" fill={a} /><circle cx="24" cy="23" r="5" fill={b} /><circle cx="17" cy="25" r="2.5" fill={c} />
    </svg>
  );
}
/** Plato en tres partes (sopa, segundo, bebida) de «Armar mi almuerzo». */
export function PlatoTres({ soup, main, drink, size = 76 }: { soup: boolean; main: boolean; drink: boolean; size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" aria-hidden="true" focusable="false">
      <circle cx="32" cy="32" r="30" fill="#F2F0EA" /><circle cx="32" cy="32" r="22" fill="#FFFFFF" />
      <path d="M32 32 L32 10 A22 22 0 0 1 54 32 Z" fill={soup ? "#F2C46B" : "#E7E4DC"} />
      <path d="M32 32 L54 32 A22 22 0 0 1 21 51 Z" fill={main ? "#B5562B" : "#E7E4DC"} />
      <path d="M32 32 L21 51 A22 22 0 0 1 32 10 Z" fill={drink ? "#A8DDBF" : "#E7E4DC"} />
    </svg>
  );
}

/** Una línea de lo que lleva el plato, sin gramos (los textos largos de la ficha se acortan). */
const BLURB: Record<string, string> = {
  encebollado: "Albacora, yuca y curtido de cebolla", bolon: "Verde majado con queso fresco", tigrillo: "Verde majado con queso y huevo",
  seco_pollo: "Pollo estofado, arroz amarillo, maduro y aguacate", seco_chivo: "Chivo guisado, arroz, maduro y curtido", guatita: "Mondongo y papa en salsa de maní, con arroz y maduro",
  menestra: "Carne asada, arroz, menestra y patacones", ceviche: "Camarón en jugo de tomate y naranja, con chifles", encocado: "Pescado en salsa de coco, con arroz y patacones",
  hornado: "Cerdo horneado con mote, papa y curtido", churrasco: "Bistec, arroz, papas fritas, huevo y aguacate", fritada: "Cerdo dorado con mote, choclo y maduro", llapingachos: "Tortillas de papa con chorizo y huevo",
};
export function dishBlurb(id: string, base: string): string {
  if (BLURB[id]) return BLURB[id]!;
  const t = base.split(/[;.]/)[0]!.replace(/\s*\(?\d+\s?g\)?/g, "").replace(/\s+/g, " ").trim();
  return t.length > 64 ? `${t.slice(0, 61).trimEnd()}…` : t;
}
