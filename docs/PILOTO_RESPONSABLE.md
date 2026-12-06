# Responsable del piloto y procedimiento D10

> **Adoptado y confirmado por el responsable (Mgtr. Guillermo Suco) el 2026-12-01.**

> Documento interno. Contiene un teléfono personal: si el repositorio no es privado, retíralo antes de compartirlo.

## Revisor de contenido
El contenido fue revisado por un profesional externo que, por su cargo público, no se identifica en el código: figura como **«Revisor externo R-01»**. Un nutriólogo revisó y aprobó el contenido de nutrición el 2026-12-06 (también sin nombre). Su identidad consta en un registro privado de MOAI, fuera del repositorio. (La trazabilidad de git conserva quién cambió el estado de cada registro.)

## Responsable

**Mgtr. Guillermo Suco** — Presidente y Representante Legal de MOAI (SUCOSTRUCT S.A.S. B.I.C.), creador de Ahú.
Teléfono: +593 98 687 5121 · Correo: guillermo@moai.ec
El nombre, el cargo y el correo son visibles para las personas en el aviso. **El teléfono no está en el código ni en la app.**

## Qué promete y qué no promete Ahú

- Es una herramienta de acompañamiento y reflexión con IA. **No** es atención clínica ni un servicio de emergencias.
- **No** vigila a nadie en tiempo real ni promete que alguien esté atendiendo un caso en el momento. Los mensajes de crisis dirigen a ECU 911, 171, Aquí Estoy Chat y 1800 DELITO.

## Procedimiento propuesto (ajústalo)

1. **Revisión:** durante el piloto, abrir `GET /api/admin/protection` (con la clave de administración) cada día hábil. Lista usuarios en modo de acompañamiento, con un código operativo mínimo; **nunca** el texto del usuario (no se guarda).
2. **Contacto:** la app no puede contactar a nadie por su cuenta. Si decides contactar, hazlo por el correo de la persona con tu criterio profesional.
3. **Levantar la protección:** `POST /api/admin/protection/:userId/resolve`. Solo tú; queda registrado con actor `reviewer`. Una señal confirmada **no** se levanta con «estoy bien».
4. **Incidentes:** registrar fecha, qué ocurrió, qué se hizo. Si un texto fue inadecuado, suspender o corregir el texto y anotar la versión.
5. **Frecuencia de reverificación** de los recursos de ayuda: cada 90 días (`pnpm check:pilot` avisa).

## Pendiente de definir por ti

- Quién te reemplaza si no estás disponible.
- Tiempo máximo entre un caso y su revisión que estás dispuesto a comprometer (no se promete nada al usuario).
- Dónde se guarda el registro de incidentes y quién tiene acceso.
