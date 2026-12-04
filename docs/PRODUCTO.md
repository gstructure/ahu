# Producto: qué es Ahú y qué debe sentir la persona

> Autoridad 3 de 4 (después del encargo v2 y de `docs/NO_NEGOCIABLES.md`). Lo anterior (`docs/historico/`) es referencia histórica.

Ahú (de MOAI) es una app de bienestar para adultos en Ecuador que quieren perder grasa y **ya probaron otros planes**. Entrenamiento guiado, comida de aquí y un coach para los días difíciles. Sin culpa y sin prohibiciones.

## Filosofía
0. **Aprender para elegir.** Ahú no impone una dieta ni una rutina. Enseña lo justo para que la persona elija lo que le queda, recomienda con honestidad lo que haríamos nosotros y respeta su elección. Cada decisión cambia la app en el momento y se revisa como un experimento. El éxito es que la persona tenga criterio propio.
1. **Ahú es una relación, no un formulario.** Cada pantalla es alguien que te habla. Los datos se piden conversando y cada respuesta cambia algo que la persona ve de inmediato.
2. **El coach es la voz de toda la app**, no una pestaña. Hoy, el Constructor, la sesión y la revisión del domingo hablan con la misma voz y la misma memoria.
3. **Personalizado de verdad.** El punto de partida, los ejercicios, el volumen y la duración salen del perfil de cada persona. Si dos personas distintas reciben lo mismo, es un error.
4. **Sin culpa, con plan.** Nunca castigos, compensaciones ni comida «buena o mala». Siempre una siguiente acción posible.
5. **Comida de aquí, como se come de verdad**: almuerzo ejecutivo, bolón, encebollado. Con cifras o sin cifras, según la persona.
6. **El texto principal habla de la persona.** Los límites, avisos y fuentes viven en un «¿Por qué?» desplegable, nunca en el titular.
7. **La ciencia es la base, no los estereotipos.** FBX (Fabulous Body) es la fuente formativa del método; Ahú lo adapta con criterio propio.
8. **El contenido pendiente se muestra según su riesgo, sin etiquetas.** El de bajo riesgo (mitos generales, cifras de referencia de platos) se muestra sin etiqueta. El sensible (suplementos, metas, dietas restrictivas, técnica de ejercicios, textos de seguridad) no se muestra hasta aprobarse. Fichas de ejercicios pendientes: solo se asignan si no cargan la columna, ni los hombros en posición extrema, ni el propio peso suspendido; fondos, dominadas, remo bajo mesa y peso muerto quedan fuera de A0 y del retorno hasta su revisión. Un contenido pendiente nunca es la única opción. Textos de seguridad: jamás pendientes. El estado de revisión vive solo en `/admin` y en los `docs/REVISION_*.md`.
9. **Lo que prometemos en pantalla, el motor lo hace.**
10. **Género:** sin dato, formas neutras; nunca masculino por defecto.
11. **Comida real:** cada plato compuesto modela la preparación más común donde se compra (apanado, frito, seco); la plancha es una variante.
12. **El momento Aha:** ver tu nombre, tu nivel real y una primera acción en menos de 3 minutos.
13. **Medimos regresos, no rachas.**
14. **Toda complicación común tiene una salida de un toque.**
15. **Responder a lo que la persona hace.** El motor observa conductas con eventos cerrados; el coach describe hechos y efectos. Nunca elogio genérico, emoción simulada, rasgos ni castigo. Ver la sección 3b de `docs/MANUAL_COACH.md`.

## Voz
Español ecuatoriano natural, tuteo. Bolón, encebollado, almuerzo, yapa, chifle cuando venga al caso, sin caricatura.
- **Decimos:** «Hoy toca», «Empieza por…», «Añade…», «Si te apetece», «Cuenta como día cumplido».
- **Nunca decimos:** «evita», «prohibido», «comida limpia», «quemar lo que comiste», «portarte bien», «pecado», «arruinaste todo», «rompiste tu racha», «sin excusas», «sin dolor no hay resultado».
- **Género:** se usa el género gramatical de la persona (helper `g()`); sin dato, formas neutras (nunca masculino por defecto).

## Identidad visual
Un solo elemento rosa por pantalla (la acción principal). 60 papel · 30 selva · 8 arcilla · 2 elefante. Bricolage Grotesque 800 en titulares, Schibsted Grotesk en el texto, JetBrains Mono en etiquetas y datos. Texto mínimo de 15–17 px en móvil. Sin rojo en todo el sistema.

## Interfaz

Seis reglas para toda pantalla (encargo v5):

1. **Una pantalla, una tarea, un botón rosa** (`#D81B60`): lo que hay que hacer ahora.
2. **Cuatro puertas**: Hoy, Comer, Coach, Yo (barra inferior con ícono y palabra).
3. **Colores con sentido**: rosa = ahora; selva `#1F5A45` = hecho o elegido; arcilla `#F3E6DA` = aprender.
4. **El moai se levanta con piedras.** Cada piedra nace de una conducta real (una sesión, un regreso, un plato armado antes de servirse), nunca de tocar un botón, y no se pierde nunca. Al tocarla, cuenta qué hiciste y qué te funcionó. Las piedras se distinguen también por forma, no solo por color.
5. **Dos o menos opciones sueltas**: si hay más, van en una hoja que sube desde abajo.
6. **Tocar enseña**: los datos y las explicaciones viven detrás de un toque, no apilados.

Marca: papel `#F7F5F0`, texto `#1C2420`, gris `#4A544E`, selva `#1F5A45`, noche `#0F2A22`, arcilla `#F3E6DA`, verde claro `#E3EDE7`, elefante `#D81B60`. Tipografías: Bricolage Grotesque 800 (títulos), Schibsted Grotesk (texto), JetBrains Mono (cifras). Áreas táctiles ≥ 44 px y contraste ≥ 4,5:1.


## Ideas para la beta

- **2 días fijos y 2 de bonus:** las dos sesiones base cuentan como semana cumplida y las otras se ofrecen sin penalizar. Origen: escenario 2 de la revisión 16 (`docs/fuentes/Ahu_16_Capa_Conductual_FAP.md`). Cambio de motor, no solo de texto.
