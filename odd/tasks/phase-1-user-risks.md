# Fase 1 — Riesgos que afectan al usuario

Cerrar los caminos por los que la aplicación puede perder el trabajo del usuario, producir un resultado falso o no arrancar en el equipo donde se instaló.

## Specs

**S1** — «continua con la fase 1»

**S2** — En las cuatro pantallas del examen, el botón de reiniciar pide confirmación explícita antes de borrar los resultados: título, mensaje, acción de cancelar y acción de reiniciar. Solo reinicia si el usuario confirma. Todos los textos, incluido el nombre de cada acción, salen del diccionario de `language.service.ts` en español e inglés.

**S3** — En la prueba de pies juntos, detener antes de 1 segundo no avanza ni salta a ninguna otra prueba: es un toque accidental y no debe tener efecto. Detener entre 1 y 10 segundos significa «no puede realizarlo» y salta a la prueba de velocidad, igual que hoy. Llegar a 10 segundos avanza a semi-tándem. La prueba de pies juntos debe ofrecer el mismo botón de «no puede realizarlo» que ya tienen semi-tándem y tándem.

**S4** — Los resultados de la sesión viven en un servicio de sesión, no solo en parámetros de URL. La pantalla de resultados muestra un estado explícito de «todavía no hay resultados» con una salida al inicio cuando no hay datos, en lugar de mostrar `0 / 12`. Entrar por un enlace directo, recargar o matar la aplicación no puede producir un resultado falso.

**S5** — Cuando el usuario marca que no puede realizar la prueba de velocidad, el estado queda visible en la pantalla de esa prueba, no solo registrado. El texto sale del diccionario.

**S6** — `minSdkVersion` se alinea con el navegador que el proyecto exige (`.browserslistrc`: Chrome >= 111). Se sube a 28 y se documenta la decisión, incluido su límite: un equipo con WebView bloqueado por debajo de 111 puede seguir fallando aunque cumpla el `minSdk`.

**S7** — La barra de estado nativa sigue al tema claro u oscuro mediante `@capacitor/status-bar`, que ya es dependencia. En la web y en plataformas sin el plugin, la llamada no rompe nada.

## Tasks

P1 — Documento de la fase y rama · S1 · inline · commit pendiente
P2 — Confirmación del reinicio en las cuatro pantallas · S2 · worker · commit pendiente
P3 — Umbral del toque accidental y botón faltante en pies juntos · S3 · worker · commit pendiente
P4 — Servicio de resultados y estado sin datos · S4 · worker · commit pendiente
P5 — Estado visible de «no puede realizarlo» en velocidad · S5 · worker · commit pendiente
P6 — `minSdkVersion` 28 y su documentación · S6 · worker · commit pendiente
P7 — Barra de estado sincronizada con el tema · S7 · worker · commit pendiente

## Log

L1 — «continua con la fase 1»

L2 — Alcance tomado del informe de auditoría de la Fase 0: los seis puntos de la lista «Riesgos que afectan al usuario ahora». La Fase 3 refactorizará el encabezado compartido, así que P2 se resuelve con un ayudante reutilizable y no adelanta esa extracción.
