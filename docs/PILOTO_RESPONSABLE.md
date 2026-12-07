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

## Límite no clínico de quien usa `/admin/protection`
Quien entra al panel **no da contención ni evalúa a nadie**. Solo gestiona la reversión de D10 (protección) cuando la persona lo pide o cuando hay autorización profesional. Una señal confirmada **no** se levanta con «estoy bien».

## Sin falsa expectativa de monitoreo
**Nadie lee el chat en tiempo real ni despacha ayuda.** La app no avisa a nadie ni contacta a la persona por su cuenta. Esto está dicho en una línea en la pantalla «Cómo cuidamos lo que escribes» (Yo › Ajustes y datos › Privacidad): «Nadie lee tu chat en tiempo real ni envía ayuda: si necesitas ayuda ahora, usa los teléfonos que te mostramos.»

## Privacidad (LOPDP de Ecuador)
Documento listo para la revisión legal.

- **Acceso restringido:** `/admin/protection` solo responde con la clave de administración (`x-admin-key`); sin clave configurada está apagado. Hay un límite de intentos por IP.
- **Registro de cada acceso:** cada vez que se entra al panel (listar, resolver, consultar el registro) queda una fila en `admin_access_log` con **quién** (el responsable, por su clave), **desde qué IP**, **cuándo** y **qué vio** (usuarios y código operativo; nunca el texto de la persona, que no se guarda). Se consulta en `GET /admin/protection/accesses`.
- **Retención mínima y borrado automático:** el registro de accesos se conserva 180 días; el historial de cambios de modo, 365 días y solo de quien ya volvió al modo estándar (el de quien sigue en acompañamiento se conserva mientras dure). Se borra solo cada vez que alguien abre el panel (`purgeProtectionData`, `PROTECTION_RETENTION` en `apps/api/src/protection.ts`). Las cifras de retención son una propuesta técnica: la revisión legal las confirma o las cambia.
- **Datos sensibles:** el estado de protección y sus códigos son datos sensibles; salen en la descarga y se borran con la cuenta (Yo › Privacidad).

## Procedimiento propuesto (ajústalo)

1. **Revisión:** durante el piloto, abrir `GET /api/admin/protection` (con la clave de administración) cada día hábil. Lista usuarios en modo de acompañamiento, con un código operativo mínimo; **nunca** el texto del usuario (no se guarda).
2. **Contacto:** la app no puede contactar a nadie por su cuenta. Si decides contactar, hazlo por el correo de la persona con tu criterio profesional.
3. **Levantar la protección:** `POST /api/admin/protection/:userId/resolve`. Solo tú; queda registrado con actor `reviewer` y en el registro de accesos. Una señal confirmada **no** se levanta con «estoy bien».
4. **Incidentes:** registrar fecha, qué ocurrió, qué se hizo. Si un texto fue inadecuado, suspender o corregir el texto y anotar la versión.
5. **Frecuencia de reverificación** de los recursos de ayuda: cada 90 días (`pnpm check:pilot` avisa). La tabla de llamadas de prueba está en `docs/RECURSOS_VERIFICACION.md`.

## Esperando a una persona
| Qué | Quién | Acción | Dónde está el material |
|---|---|---|---|
| Quién te reemplaza si no estás disponible | Guillermo Suco | Escribir un nombre y su correo en este documento | Esta sección |
| Tiempo máximo entre un caso y su revisión que estás dispuesto a comprometer (no se promete nada a la persona) | Guillermo Suco | Escribir el plazo | Esta sección |
| Dónde se guarda el registro de incidentes y quién tiene acceso | Guillermo Suco | Elegir el lugar y anotarlo | Esta sección |
| Revisión legal de este documento, de las cifras de retención y del consentimiento | Asesoría legal que contrate Guillermo Suco | Revisar y devolver cambios | Este documento y `docs/DECISIONES.md` |
