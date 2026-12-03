# Informe de instalabilidad (PWA) — Ahú

**Fecha:** 2026-12-03 · **Herramienta:** Lighthouse **11.7.1** (la categoría PWA se retiró en Lighthouse 12; se usó la 11 a propósito) con Chromium sin interfaz (`--headless --no-sandbox`) sobre la compilación de la vista previa (`apps/web/dist-preview`) servida en `http://localhost:4180/`.

```bash
CHROME_PATH=/opt/pw-browsers/chromium lighthouse http://localhost:4180/ --only-categories=pwa \
  --chrome-flags="--headless --no-sandbox" --output=json
```

**Resultado: puntuación PWA 1,00 (100 %).**

| Comprobación | Resultado |
|---|---|
| Manifiesto y service worker cumplen los requisitos de instalación (`installable-manifest`) | ✅ |
| Pantalla de arranque personalizada (`splash-screen`) | ✅ |
| Color del tema en la barra del navegador (`themed-omnibox`) | ✅ |
| Contenido del ancho correcto (`content-width`) | ✅ |
| `<meta name="viewport">` con `width`/`initial-scale` (`viewport`) | ✅ |
| Ícono *maskable* en el manifiesto (`maskable-icon`) | ✅ |
| Funciona en varios navegadores, transiciones sin bloqueo de red, cada página con su URL | Manuales (no puntúan): ver abajo |

## Lo que Lighthouse no mide y se comprobó por otro lado
- **Encabezados y tipos** (e2e del paquete, `apps/web/e2e/smoke.mjs`, contra el servidor real): el manifiesto responde `application/manifest+json` con `no-cache`; `sw.js` e `index.html` con `no-cache`; íconos 192/512 y *maskable* responden 200 como PNG.
- **El service worker guarda solo el armazón:** tras dos cargas, la memoria del service worker tiene ~45 archivos (HTML, JS, CSS, fuentes, íconos) y **ninguna ruta `/api`**.
- **Sin conexión:** con la red cortada, recargar `/yo` muestra «No hay conexión. Lo que hiciste está guardado; cuando vuelva la señal, seguimos.»; al volver la señal la app abre normal.
- **Instalada:** con `display-mode: standalone` simulado, «Yo» dice «Ahú ya está en tu pantalla de inicio» y no ofrece instalar.

## Lo que falta probar en teléfonos reales (pasos en `docs/AVANCE.md`, bloque 9)
- iPhone/Safari: «Agregar a inicio» y que la pantalla de arranque y los márgenes seguros (muesca y barra de abajo) se vean bien. Safari no expone un informe automático de instalabilidad; las pantallas de arranque están por tamaño de iPhone (SE, 13/14, 15/16, Pro Max, 16 Pro Max) y un iPhone distinto usa el color de fondo del manifiesto.
- Android/Chrome: que «Instalar» abra el aviso del sistema y que el ícono *maskable* se recorte bien.
- La versión con servidor real (Amplify sirve solo la vista previa): los encabezados `no-cache` de `amplify.yml` se verifican en el primer despliegue (`curl -I` a `/sw.js`, `/index.html` y `/manifest.webmanifest`).
