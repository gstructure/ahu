# AHÚ 19 — ENCARGO PARA CLAUDE CODE v7.1
## Correcciones de la revisión del CTO a la v7

**Repositorio:** `gstructure/ahu`, rama base `main` (revisado: `3537665`, v7 completa)
**Fecha:** 6 de diciembre de 2026
**Cómo se revisó:** compilación de vista previa en un navegador aislado, a 390 × 844 y 360 × 640, con un usuario nuevo de principio a fin y el reloj en un lunes de entreno. Las capturas están en `Ahu_19b_evidencia/`: cópialas a `docs/diseno/v7/revision-cto/`.

**Resultado:** la v7 está muy bien. Estas pantallas coinciden con el diseño:
- Armar mi almuerzo;
- Medidas y meta: un hombre no ve cadera y «Falta tu cuello» lleva al campo;
- el moai sobre sus piedras, con la tarjeta de la piedra tocada;
- el tema y la barra inferior.

Quedan ocho desvíos. Mismas reglas que el encargo v7: no se reinterpreta, una rama `v7-1`, un PR, y capturas de cada arreglo al lado de la del diseño.

---

## Lo que hay que corregir

### 1. Comer abre la guía vieja la primera vez *(el más grave)*

Un usuario nuevo que toca Comer ve «PASO 1 DE 3 · ¿Qué vas a comer? · Cocinan en casa / Compro fuera», el flujo de v5 que el fundador señaló como confuso (captura 5). La causa está en `pages/Food.tsx`: la guía se abre sola mientras `status !== "completed"`.

- **Comer abre siempre en la pantalla nueva** (`2_Comer.png`), también la primera vez. La guía no se abre sola nunca.
- La tarjeta marrón «Te falta la guía de tu plato · Seguir con la guía» sale de Comer.
- Debajo de «Ver todos los platos» queda un solo enlace discreto, «¿Cómo armar un plato?», que abre la guía para quien la quiera. «Mis platos guardados» pasa a ser la fila «Lo de siempre» cuando hay platos guardados.
- **El puente después de aceptar el plan** («Ahora veamos un almuerzo que sí comes. Son 3 toques») lleva a la pantalla nueva de Comer, no a la guía.

### 2. Hoy no cabe con nombres largos

Con «Día de cuerpo completo», el titular ocupa dos líneas y el nombre en la tarjeta tres. Los accesos de abajo quedan fuera de la pantalla y «Hoy no puedo así» se corta a 360 px (capturas 1 y 4).

- **En la tarjeta héroe, el nombre es el foco sin «Día de»:** «Cuerpo completo», «Torso», «Pierna». Máximo dos líneas; si no cabe, baja de 30 a 26 px.
- **El titular, máximo dos líneas:** si el foco es largo, «Hoy: cuerpo completo.».
- **Prueba:** a 390 × 844, todo Hoy (titular, héroe, «Hoy no puedo así», semana y los dos accesos) se ve sin desplazar, con el nombre más largo del motor. A 360 × 640 se permite desplazar, pero nada se corta.

### 3. Yo tiene una tarjeta fuera del diseño y dos botones rosa

La tarjeta «TU SEMANA · Tu semana está lista para revisar · Revisar mi semana» aparece entre la piedra y los accesos. Empuja «Medidas y meta», «Mi semana» y «Ajustes y datos» fuera de la pantalla y pone un segundo botón rosa (capturas 2 y 4).

- **Sale de Yo.** La invitación a la revisión vive en Hoy el domingo, como estado del héroe («Hoy cierras tu semana»), y como un punto en el acceso «Mi semana».
- **No se pide revisar una semana que no ocurrió:** el lunes 7 se pedía revisar la semana de un plan aceptado el domingo 6. La primera revisión es el domingo siguiente a la aceptación.

### 4. Coach: el campo de escribir flota y sobran dos enlaces

Después de activar el coach, la vista baja sola y esconde la fecha y «Anteriores». El campo de escribir queda a media pantalla, y debajo aparecen el botón grande «Privacidad y lo que recuerda el coach» y el enlace «Aprender: mitos y decisiones» (captura 3).

- **El campo de escribir va fijo** encima de la barra inferior, como en `6_Coach.png`.
- **Un día sin mensajes abre arriba,** con la fecha, el saludo y los atajos.
- **«Privacidad y lo que recuerda el coach» sale de Coach** y pasa a «Yo › Ajustes y datos › Privacidad». «Aprender: mitos y decisiones» también sale; los mitos viven en Comer, como dice el encargo v7.
- **El saludo, máximo tres líneas:** «Hola, Guillermo. Hoy toca cuerpo completo, unos 20 min.». La memoria (molestia, última sesión, experimento) tiene prioridad sobre el «qué sigue».

### 5. La hoja «¿Qué pasa hoy?» tiene íconos sin contraste

Los textos «15» y «Zz» dentro de los cuadros de color casi no se leen (captura 4). Usa el color de texto del diseño: `#1A1206` sobre amarillo y `#0B1030` sobre lila. Debe pasar 4,5:1.

### 6. Los platos de Comer tienen todos el mismo dibujo

En el diseño, cada plato tiene sus colores. En la v7, todos los círculos son iguales. Cada plato del catálogo lleva sus tres colores en el contenido, siguiendo el estilo de `Comer.dc.html`. Los platos sin colores definidos usan una paleta de seis variantes, asignada por el id del plato, para que no se repitan seguidos.

### 7. Textos que quedaron de antes

- «¡Tu semana está lista!» pasa a «Tu semana está lista.», sin «¡», como manda la voz del manual v0.3.
- **El onboarding dice «Cuatro preguntas para cuidarte» y muestra tres.** Que el número salga de la cantidad real de preguntas, o que el título diga «Unas preguntas para cuidarte».
- **En «Tu primera semana», los días y las tarjetas muestran «A» y «B».** Cámbialos por la inicial del foco o por un ícono, en línea con la regla de v6: sin «sesión A/B» a la vista.

### 8. Prueba de regresión visual

Suma una prueba de Playwright que compare las seis pantallas con las capturas de `docs/diseno/v7/Ahu_18b_capturas/`, con tolerancia para los datos reales. También debe comprobar que, a 390 × 844:
- Hoy, Yo y Coach muestran sus accesos y su campo de escribir sin desplazar;
- Comer nunca muestra «PASO 1 DE 3» al entrar.

---

## Terminado cuando

- un usuario nuevo entra a Comer y ve la pantalla del diseño;
- Hoy y Yo caben enteros a 390 × 844 con el nombre de día más largo;
- Coach tiene el campo fijo abajo y abre arriba;
- hay un solo botón rosa por pantalla;
- `docs/AVANCE.md` lista los ocho puntos con su captura de antes y después.
