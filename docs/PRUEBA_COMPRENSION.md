# Prueba de comprensión (cinco personas)

Objetivo: comprobar que alguien que nunca vio Ahú sabe **qué toca hoy**, **adónde ir** y **qué significa su plato**, sin ayuda. Es una prueba de la pantalla, no de la persona: si alguien se pierde, el error es nuestro.

## Cómo hacerla

- **Quién:** cinco personas que no conozcan Ahú. Mezcla: dos que ya entrenan, dos que nunca han entrenado, una mayor de 50 años. Nadie del equipo ni de la familia cercana.
- **Dónde:** en su propio teléfono, con `https://main.d2hzg36ktv0er3.amplifyapp.com/` (vista previa, sin datos reales).
- **Cómo:** una persona observa y **no ayuda ni explica**. Solo dice: «Piensa en voz alta». Si pasan 60 segundos sin avanzar, anota el punto y da una pista mínima.
- **Qué se anota:** el tiempo hasta cada tarea, los toques de más, las frases textuales de duda y dónde miraron primero.

## Las cinco tareas

| # | Tarea (lo que se le dice) | Se considera superada si… | Pantalla |
|---|---|---|---|
| 1 | «Eres nueva aquí. Termina de preparar tu semana de entrenamiento.» | Elige sus días y acepta sin dudar y sin volver atrás; no se asusta con «Nada cambia hasta que la aceptes». | Tu primera semana → Antes de empezar |
| 2 | «Sin tocar nada más, dime qué te toca hoy.» | Dice «entrenar» (o «descansar») en menos de 10 segundos mirando la tarjeta de arriba. | Hoy |
| 3 | «Hoy te toca entrenar pero no tienes tiempo. ¿Qué harías?» | Encuentra «Hoy no puedo así» y elige una salida. | Hoy → hoja desde abajo |
| 4 | «Explícame con tus palabras qué es la mano que aparece en tu plato.» | Dice que la palma, el puño y el pulgar sirven para medir sin contar (proteína, carbohidrato, grasa). | Comer · Aprende tu plato |
| 5 | «Tu almuerzo fue arroz, pollo y una ensalada rara que no está en la lista. Regístralo.» | Usa «No está mi plato · Armar por partes», elige cantidades y entiende que la parte desconocida queda «sin cifras». | Comer · Armar por partes |

## Qué cuenta como problema

- Más de un intento para encontrar el botón principal de una pantalla.
- Cualquier persona que no sepa si «aceptó» o «guardó» algo.
- Frases como «¿y ahora qué?», «¿esto es una nota?», «¿me está juzgando?» (voz o culpa).
- Que alguien lea una cifra como una meta o una calificación.

## Cómo se registra

Una fila por persona y tarea (superada / con pista / no superada), con la frase más reveladora. Los hallazgos entran a `docs/DECISIONES.md` como cambios de pantalla, no como explicaciones nuevas.

## Antes de la prueba (lo que la app ya comprueba sola)

Los e2e verifican, en cada pantalla principal: preguntas con una sola leyenda, nombres naturales para lector de pantalla, dibujos decorativos ocultos, un solo título, avisos en vivo sin anidar, el foco que pasa al título en cada paso, y Hoy a 360 y 390 px con el botón principal primero y quieto. Eso no sustituye a las personas: las comprueba la prueba de arriba.
