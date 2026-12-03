// Genera los íconos de la app instalable y las imágenes de arranque de iPhone a partir del Monolito oficial
// (misma geometría que apps/web/src/brand/ahu-icono.svg y que el cargador). Reproducible: `pnpm --filter @ahu/web icons`.
import { mkdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { createRequire } from "node:module";
const sharp = createRequire(import.meta.url)("sharp");

const PUBLIC = join(dirname(fileURLToPath(import.meta.url)), "..", "public");
const SELVA = "#1F5A45"; const PAPEL = "#F7F5F0"; const BLANCO = "#FFFFFF";
// Monolito: el moai y su base. Caja del dibujo: x 22–78, y 21–85 (56 × 64), centro (50, 53), en un lienzo de 100.
const MOAI = "M36 76 V32 C36 25 41 21 48 21 H60 V31 H65 L70 50 H63 V55 H66 V62 H61 V76 Z";
const draw = (fill, height) => { const s = height / 64; return `<g transform="translate(50 50) scale(${s}) translate(-50 -53)"><path d="${MOAI}" fill="${fill}"/><rect x="22" y="76" width="56" height="9" rx="4.5" fill="${fill}"/></g>`; };
/** Ícono cuadrado a sangre (sin esquinas transparentes: el sistema lo recorta). `height` = alto del dibujo sobre un lienzo de 100. */
const square = (height) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><rect width="100" height="100" fill="${SELVA}"/>${draw(BLANCO, height)}</svg>`;
const png = async (svg, size, file) => { mkdirSync(dirname(file), { recursive: true }); await sharp(Buffer.from(svg), { density: 384 }).resize(size, size).flatten({ background: SELVA }).png({ compressionLevel: 9 }).toFile(file); console.log("✓", file.replace(PUBLIC + "/", ""), `${size}×${size}`); };

// «any»: el dibujo ocupa ~62 % del alto. «maskable»: dentro de la zona segura (círculo central del 80 %): ~50 % del alto.
await png(square(62), 192, join(PUBLIC, "icons/icon-192.png"));
await png(square(62), 512, join(PUBLIC, "icons/icon-512.png"));
await png(square(50), 192, join(PUBLIC, "icons/maskable-192.png"));
await png(square(50), 512, join(PUBLIC, "icons/maskable-512.png"));
// iPhone pone negro donde hay transparencia: sin transparencia y a sangre.
await png(square(62), 180, join(PUBLIC, "apple-touch-icon.png"));
// Vista de control: cómo se lee a 48 px (no se publica).
await png(square(62), 48, join("/tmp", "ahu-icon-48.png"));

// Imágenes de arranque (iPhone): papel con el Monolito en su cuadro redondeado, centrado, igual a la marca.
const SPLASH = [ // [ancho CSS, alto CSS, factor]  → píxeles = css × factor
  [375, 667, 2, "iPhone SE (2.ª y 3.ª gen.)"], [390, 844, 3, "iPhone 12/13/14"], [393, 852, 3, "iPhone 15/16"],
  [430, 932, 3, "iPhone 14/15 Plus y Pro Max"], [440, 956, 3, "iPhone 16 Pro Max"],
];
const links = [];
for (const [w, h, f, name] of SPLASH) {
  const W = w * f, H = h * f, box = Math.round(Math.min(W, H) * 0.3);
  const icon = await sharp(Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><rect width="100" height="100" rx="22.5" fill="${SELVA}"/>${draw(BLANCO, 62)}</svg>`), { density: 384 }).resize(box, box).png().toBuffer();
  const file = join(PUBLIC, `splash/splash-${W}x${H}.png`);
  await sharp({ create: { width: W, height: H, channels: 3, background: PAPEL } }).composite([{ input: icon, left: Math.round((W - box) / 2), top: Math.round((H - box) / 2 - H * 0.04) }]).png({ compressionLevel: 9 }).toFile(file);
  console.log("✓", file.replace(PUBLIC + "/", ""), name);
  links.push(`    <link rel="apple-touch-startup-image" href="/splash/splash-${W}x${H}.png" media="(device-width: ${w}px) and (device-height: ${h}px) and (-webkit-device-pixel-ratio: ${f}) and (orientation: portrait)" />`);
}
console.log("\nEnlaces para index.html (ya están pegados; si cambian los tamaños, actualízalos):\n" + links.join("\n"));
