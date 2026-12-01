# Alfa privado — cómo invitar, qué mirar y qué NO concluir

## Entrar al panel
1. Define la clave de administración (`AHU_ADMIN_KEY`, mínimo 16 caracteres) en el entorno donde corre la app. Sin clave, el panel no existe (responde 404).
2. Abre `https://<tu-dirección>/admin`, escribe la clave y pulsa **Entrar**. La clave solo vive en esa pantalla: al cerrar la pestaña se olvida. No la compartas por chat.

## Invitar a la cohorte
- En **Invitar personas** escribe los correos (separados por coma o espacio) y, si quieres, una etiqueta de cohorte (por ejemplo `alfa-1`). Pulsa **Invitar**. Repetir un correo no duplica nada.
- La persona pide su enlace de acceso con su correo; sin invitación no recibe nada.
- **Revocar acceso** impide nuevos ingresos y cierra sus sesiones abiertas. **No borra sus datos.**
- La lista **Cohorte** muestra, por persona, si entró, su última actividad y qué pasos hizo (sí/no). Nunca muestra sus respuestas, medidas, platos ni mensajes.

## Soporte
- En **Perfil → Reportar un problema** la persona elige una opción (no entré, algo no cargó, un texto no se entiende, un número parece incorrecto, me sentí incómodo/a, otro) y la pantalla. **No hay texto libre**, para que no se cuelen datos sensibles.
- Tú ves la categoría y la pantalla. El correo solo aparece si la persona marcó «Puedes escribirme».
- Si elige «me sentí incómodo/a», la propia respuesta le muestra la ayuda inmediata (171, 911, Aquí Estoy, 1800-DELITO). **Si ves ese reporte, escríbele pronto** (si dio permiso). Un reporte no sustituye atención clínica.
- Máximo 5 reportes por persona y hora. **Cerrar** marca el reporte como atendido.

## Métricas (siempre «N de D»)
Entraron · onboarding · plan aceptado · primera sesión · primer plato guardado · revisión cerrada (de quienes ya tuvieron su primer domingo) · retorno la semana siguiente (de quienes cerraron su primera revisión y esa semana ya terminó) · oferta (elegible → la vieron → interés) · metas · salud del coach.

**Cómo leerlas:**
- Con pocas personas, cada una pesa mucho: no saques porcentajes de 3 o 4 personas.
- Un clic de interés en la oferta no es un pago.
- Estos números miden si el ciclo se entiende, se completa y se retoma. **No miden eficacia clínica ni demuestran ajuste producto-mercado (PMF).**
- Antes de ampliar la cohorte, atiende cualquier problema crítico de cálculo, seguridad o cambios no consentidos.

## Personas en acompañamiento (D10)
El panel lista a quienes están en modo de acompañamiento. **Resolver tras revisar** solo después de hablar con la persona, según `docs/PILOTO_RESPONSABLE.md`.

## Lo que falta (B5 parte B)
Alarmas (correo de acceso, coach, errores), copias de seguridad, la imagen en CI y los pasos de AWS. No se publica nada sin tu autorización.
