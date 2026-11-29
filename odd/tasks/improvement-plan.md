# Programa de mejoras de SPPB Exam

La auditoría completa de la aplicación quedó dividida en cinco fases. Cada fase se entrega como una PR independiente sobre la rama tracker `feat/sppb-improvements`, en orden, para que cada una se pueda revisar y revertir por separado.

## Cadena

| Fase | Alcance | Estado |
|---|---|---|
| 0 — Base de entrega | Versión con fuente única, sello de build, firma de release, CI, metadatos | PR abierta |
| 1 — Riesgos para el usuario | Reinicio destructivo sin confirmación, salto accidental de pruebas, resultado fantasma, `minSdk` contra navegador soportado | Pendiente |
| 2 — Rendimiento | Peso de assets, timers a 100 Hz, precarga muerta, CSS duplicado, plugins sin uso | Pendiente |
| 3 — Interfaz y acceso | Encabezado duplicado, títulos del diccionario sin usar, etiquetas accesibles, áreas táctiles, safe area, textos duros en inglés | Pendiente |
| 4 — Código y pruebas | `SppbScoring` puro con pruebas, fórmulas divergentes, harness de pruebas, reglas de lint desactivadas | Pendiente |

## Orden y dependencias

La Fase 0 va primero porque sin versión identificable ni CI, cualquier cambio posterior se revisa a ciegas. La Fase 1 va después porque es la única que destruye datos del usuario. La Fase 4 antecede a la Fase 3 porque el encabezado compartido se refactoriza con pruebas que lo sostengan.

## Fuera de alcance

- Publicación en Google Play: la ficha y las declaraciones viven en la cuenta de desarrollador, no en el repositorio.
- La vuelta a una sola aplicación: el paquete `io.ionic.starter` de los APK antiguos no se puede actualizar; los usuarios deben desinstalarlo a mano.
- Migración de la interfaz a un framework de internacionalización: el diccionario actual se mantiene.

## Documentos de fase

- `odd/tasks/phase-0-delivery-foundation.md` — especificación, tareas y registro de la Fase 0.
