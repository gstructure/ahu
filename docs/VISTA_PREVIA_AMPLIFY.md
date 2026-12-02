# Vista previa en AWS Amplify (para ver la app ya)

Amplify solo sirve páginas, pero Ahú tiene truco: la **vista previa** corre el servidor REAL de la app (las mismas rutas, el mismo motor y la misma base Postgres, compilada a WebAssembly con PGlite) **dentro del navegador**. No hay servidor, base de datos ni correo de verdad: los datos de la demostración viven solo en el navegador de quien la abre (se guardan al recargar) y no se envían a ningún lado.

- **Qué se puede probar:** onboarding, evaluación, propuesta, sesiones guiadas, Constructor de plato, coach (guionado, no es IA real), «Desde tu inicio», revisión dominical (disponible cualquier día), meta con hitos y oferta ilustrativa. Cada persona que abre el enlace es una persona de demostración distinta y **«Empezar de cero»** (franja de arriba) la borra.
- **Qué NO es:** no sirve para invitar a nadie ni para guardar datos reales; no envía correos; el coach no usa Claude salvo que se active el relevo (ver `docs/COACH_VISTA_PREVIA.md`); no se puede abrir `/admin`.
- **Rutas con `#`:** la vista previa usa direcciones como `…amplifyapp.com/#/comida` para que Amplify no necesite reglas de redirección.

## Cómo se publica
Amplify construye solo con cada cambio en `main` usando `amplify.yml` (en la raíz). En la consola de Amplify no hay que configurar nada más:
1. La app debe estar conectada al repositorio `gstructure/ahu`, rama `main`.
2. Si ya existía una configuración de compilación escrita en la consola, **bórrala o desactívala** para que mande `amplify.yml` (Hosting → Build settings → «Edit» → usar el archivo del repositorio).
3. Tras fusionar el cambio a `main`, Amplify tarda unos 3 a 5 minutos en compilar y publicar. La dirección es la misma de siempre (`https://main.<id>.amplifyapp.com`).
4. Si algo falla, el registro de compilación de Amplify dice en qué paso: ahí se ve si es la versión de Node, la instalación o la compilación.

## Cómo se verificó
`pnpm build:preview && pnpm e2e:preview` construye la vista previa y recorre en un navegador real: onboarding → evaluación → propuesta → plan → Constructor (Encebollado = 460 kcal) → coach con tarjeta → punto de partida → revisión → meta → recargar (los datos siguen) → «Empezar de cero». También se probó el proceso de Amplify en una copia limpia del repositorio.
