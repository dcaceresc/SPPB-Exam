# Programa de mejoras de SPPB Exam

La auditoría completa de la aplicación quedó dividida en fases. Cada fase se entrega como una PR independiente sobre la rama tracker `feat/sppb-improvements`, en orden, para que cada una se pueda revisar y revertir por separado.

**El número de la fase es su orden de ejecución.** Si el orden cambia, la numeración se reescribe completa aquí y en las PR abiertas; no se dejan números fuera de secuencia ni decimales para inserciones.

## Regla de orden

> **Forma → verificación → rendimiento.** Todo lo que cambie cómo se ve o cómo se estructura va antes de las pruebas; todo lo que mida consumo va después de la última obra.

El motivo es de costo, no de gusto: volver a ejecutar las pruebas cuesta segundos en CI, pero **reescribirlas** porque cambiaron los rótulos o la estructura cuesta días. Una fase que cambia la forma nunca va después de una fase que verifica la forma.

Corolario: las fases de seguridad van después de las pruebas, porque una guarda sin suite que la demuestre es fe.

## Renumeración

El programa se renumeró dos veces. La primera alineó los números con el orden de ejecución; la segunda abrió espacio para una fase de diseño que no estaba en el alcance original.

| Original | Primera renumeración | Actual |
|---|---|---|
| Fase 0 — Base de entrega | Fase 0 | **Fase 0** |
| Fase 1 — Riesgos para el usuario | Fase 1 | **Fase 1** |
| Fase 3 — Interfaz y acceso | Fase 2 | **Fase 2** |
| — | — | **Fase 3** — Diseño (nueva) |
| Fase 4 — Código y pruebas | Fase 3 | **Fase 4** |
| Fase 2 — Rendimiento | Fase 4 | **Fase 5** |
| — | — | **Fase 6** — Seguridad (propuesta) |

## Cadena

| Fase | Alcance | Estado |
|---|---|---|
| 0 — Base de entrega | Versión con fuente única, sello de build, firma de release, CI, metadatos | PR #2 |
| 1 — Riesgos para el usuario | Reinicio con confirmación, salto accidental de pruebas, resultado fantasma, `minSdk` contra navegador soportado | PR #4 |
| 2 — Interfaz y acceso | Encabezado compartido, títulos del diccionario, etiquetas accesibles, áreas táctiles, safe area, textos duros en inglés | PR #5 |
| 3 — Diseño | Direcciones visuales, artboards y su implementación sobre la interfaz ya unificada | Finalizada — «Guía paso a paso» aprobada e implementada. PR #6 |
| 4 — Código y pruebas | `SppbScoring` puro con pruebas, fórmulas divergentes, harness de pruebas, reglas de lint desactivadas | Implementación finalizada; publicación pendiente — [documento de trabajo](phase-4-code-tests.md) |
| 5 — Rendimiento | Peso de assets, timers a 100 Hz, precarga muerta, CSS duplicado, plugins sin uso | PR #8 |
| 6 — Bienvenida y apoyo | Aviso de intención al iniciar, enlaces de Ko-fi y PayPal, preferencia de no volver a mostrar | PR #9 — [documento de trabajo](phase-6-welcome-support.md) |
| 7 — Verificación en dispositivo | Plugins de Capacitor sin uso, permiso `INTERNET`, precarga de rutas y enlaces de apoyo: todo lo que exige compilar e instalar | Bloqueada por JDK y dispositivo — [documento de trabajo](phase-7-device-verification.md) |
| — Seguridad | Descartada con evidencia: sin autenticación, sin red externa, sin entrada de texto, sin datos de pacientes en disco, sin secretos versionados | No hace falta |

## Por qué ese orden

**Fase 0 primero.** Sin versión identificable ni CI, cualquier cambio posterior se revisa a ciegas. No es una precaución teórica: costó varios días de trabajo perseguir un defecto porque ningún build sabía qué era.

**Fase 1 después.** Es la única que destruye datos del usuario y producía resultados falsos. Urgencia real, no orden técnico.

**Fase 2 antes del diseño, por accidente afortunado.** La higiene de interfaz no estaba pensada como preparación del diseño, pero lo fue: unificar el encabezado y sacar los textos al diccionario significa que el diseño trabaja sobre una sola pieza por pantalla, no sobre cuatro copias divergidas. Parte del CSS de esta fase se rehará; la estructura no.

**Fase 3 antes que la 4.** El diseño cambia plantillas, disposición y estilos. Las pruebas de la Fase 4 se escriben contra la forma final; al revés, habría que rehacerlas. Y las comprobaciones de accesibilidad de la Fase 2 —áreas táctiles, safe area, etiquetas— se revisan contra la disposición nueva, que es una lista de comprobación y no una reescritura.

**Fase 4 antes que la 5.** El rendimiento se mide sobre la forma final. Optimizar código que el diseño va a reescribir es trabajo perdido.

**Fase 6 al final.** Una fase de seguridad sin pruebas que demuestren las guardas no sirve, y el diseño no la invalida porque no toca lógica de permisos ni de datos.

## Nota sobre el peso muerto

Cuatro items de la Fase 5 no son optimización sino desperdicio que nunca debió enviarse: el `icon.png` de 1,2 MB empaquetado sin usarse, el `shapes.svg` sin referencias, los cuatro plugins de Capacitor sin una sola importación y los presupuestos de bundle fijados tan altos que nunca fallan. Son independientes de la estructura y no se invalidan con ninguna otra fase, así que se pueden adelantar en cualquier momento sin cambiar la numeración: basta con decirlo al empezar una fase.

## Fuera de alcance

- Publicación en Google Play: la ficha y las declaraciones viven en la cuenta de desarrollador, no en el repositorio.
- La vuelta a una sola aplicación: el paquete `io.ionic.starter` de los APK antiguos no se puede actualizar; los usuarios deben desinstalarlo a mano.
- Migración de la interfaz a un framework de internacionalización: el diccionario actual se mantiene.

## Documentos de fase

- `odd/tasks/phase-0-delivery-foundation.md` — Fase 0.
- `odd/tasks/phase-1-user-risks.md` — Fase 1.
- `odd/tasks/phase-2-interface-access.md` — Fase 2.
- `odd/tasks/phase-3-design.md` — Fase 3, con la especificación de implementación.
- `design/` — sistema de diseño y direcciones visuales de la Fase 3.
