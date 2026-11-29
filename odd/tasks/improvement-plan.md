# Programa de mejoras de SPPB Exam

La auditoría completa de la aplicación quedó dividida en cinco fases. Cada fase se entrega como una PR independiente sobre la rama tracker `feat/sppb-improvements`, en orden, para que cada una se pueda revisar y revertir por separado.

**El número de la fase es su orden de ejecución.** Si el orden cambia, la numeración se reescribe completa en este documento y en las PR abiertas; no se dejan números fuera de secuencia.

## Renumeración

La numeración anterior respondía al orden en que la auditoría agrupó los hallazgos, no al orden en que conviene ejecutarlos, y eso obligaba a recordar una secuencia distinta de la de los números. Decisión del usuario: renumerar para que coincidan.

| Antes | Ahora | Contenido |
|---|---|---|
| Fase 0 | **Fase 0** | Base de entrega — sin cambios |
| Fase 1 | **Fase 1** | Riesgos para el usuario — sin cambios |
| Fase 3 | **Fase 2** | Interfaz y acceso |
| Fase 4 | **Fase 3** | Código y pruebas |
| Fase 2 | **Fase 4** | Rendimiento |

## Cadena

| Fase | Alcance | Estado |
|---|---|---|
| 0 — Base de entrega | Versión con fuente única, sello de build, firma de release, CI, metadatos | PR #2 |
| 1 — Riesgos para el usuario | Reinicio con confirmación, salto accidental de pruebas, resultado fantasma, `minSdk` contra navegador soportado | PR #4 |
| 2 — Interfaz y acceso | Encabezado compartido, títulos del diccionario, etiquetas accesibles, áreas táctiles, safe area, textos duros en inglés | Pendiente |
| 3 — Código y pruebas | `SppbScoring` puro con pruebas, fórmulas divergentes, harness de pruebas, reglas de lint desactivadas | Pendiente |
| 4 — Rendimiento | Peso de assets, timers a 100 Hz, precarga muerta, CSS duplicado, plugins sin uso | Pendiente |

## Orden y dependencias

**Fase 0 primero.** Sin versión identificable ni CI, cualquier cambio posterior se revisa a ciegas. No es una precaución teórica: costó varios días de trabajo perseguir un defecto porque ningún build sabía qué era.

**Fase 1 después.** Es la única que destruye datos del usuario y producía resultados falsos. Urgencia real, no orden técnico.

**Fase 2 antes que la 3.** La Fase 2 reescribe plantillas, encabezados y estilos. La Fase 3 escribe pruebas y refactoriza el cálculo de puntajes. Si se invierte, todas las pruebas escritas en la Fase 3 tienen que rehacerse cuando la Fase 2 cambie la interfaz. Primero la forma, después las pruebas que la sostienen.

**Fase 3 antes que la 4.** El rendimiento se mide y se corrige sobre la forma final. Optimizar código que la Fase 2 va a reescribir, o que la Fase 3 va a mover de sitio, es trabajo perdido.

## Nota sobre el peso muerto

Cuatro items de la Fase 4 no son optimización sino desperdicio que nunca debió enviarse: el `icon.png` de 1,2 MB empaquetado sin usarse, el `shapes.svg` sin referencias, los cuatro plugins de Capacitor sin una sola importación y los presupuestos de bundle fijados tan altos que nunca fallan. Son independientes de la estructura y no se invalidan con ninguna otra fase, así que se pueden adelantar en cualquier momento sin cambiar la numeración: basta con decirlo al empezar una fase.

## Fuera de alcance

- Publicación en Google Play: la ficha y las declaraciones viven en la cuenta de desarrollador, no en el repositorio.
- La vuelta a una sola aplicación: el paquete `io.ionic.starter` de los APK antiguos no se puede actualizar; los usuarios deben desinstalarlo a mano.
- Migración de la interfaz a un framework de internacionalización: el diccionario actual se mantiene.

## Documentos de fase

- `odd/tasks/phase-0-delivery-foundation.md` — Fase 0.
- `odd/tasks/phase-1-user-risks.md` — Fase 1.
