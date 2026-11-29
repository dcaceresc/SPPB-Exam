# Fase 2 — Interfaz y acceso

Unificar la interfaz que hoy está duplicada y divergiendo en las cuatro pantallas, y hacerla usable para lectores de pantalla, teclados y pantallas con recorte.

## Specs

**S1** — «arranca la fase 2»

**S2** — Las cuatro pantallas comparten un solo componente de encabezado en lugar de cuatro copias que ya divergieron. El estado del botón de reiniciar se pasa como entrada, de modo que se deshabilita mientras la prueba está corriendo en todas, incluida la de equilibrio, donde hoy no se deshabilita.

**S3** — El título de cada pantalla sale del diccionario. `balanceTest.title`, `speedTest.title`, `chairStandTest.title` y `finalResults.title` existen y no se usan porque las cuatro plantillas muestran «SPPB Exam» fijo.

**S4** — Los botones de icono del encabezado —tema, idioma y reiniciar— tienen nombre accesible desde el diccionario, en español e inglés. Hoy un lector de pantalla los anuncia sin etiqueta.

**S5** — Las áreas táctiles del encabezado y de las filas de puntaje alcanzan 48 dp, y el contenido respeta la zona segura inferior con `[fullscreen]` y edge-to-edge en Android.

**S6** — Los textos duros en inglés que quedan en las plantillas —la unidad `m/s` y los denominadores `/ 4`, `/ 8`, `/ 12`— salen del diccionario. «Trail» pasa a «Trial» en ambos idiomas.

**S7** — La resolución del idioma inicial es una función pura con pruebas: un valor guardado válido manda, un dispositivo en español sin preferencia resuelve español, y cualquier otro caso resuelve inglés. No se agregan dependencias.

**S8** — El estado de la confirmación del reinicio deja de estar duplicado en las cuatro páginas: una sola pieza compartida, con un solo nombre para la acción. Hoy una página habla de `Restart` y las otras de `Reset`.

**S9** — `lang` y `title` del documento siguen al idioma elegido, de modo que el WebView y el historial no queden fijos en inglés.

## Tasks

P1 — Documento de la fase y rama · S1 · inline · commit pendiente
P2 — Componente de encabezado compartido · S2 · worker · commit pendiente
P3 — Títulos de pantalla desde el diccionario · S3 · worker · commit pendiente
P4 — Nombres accesibles en los botones de icono · S4 · worker · commit pendiente
P5 — Áreas táctiles y zona segura · S5 · worker · commit pendiente
P6 — Unidades y cadenas duros al diccionario, «Trial» · S6 · worker · commit pendiente
P7 — Idioma inicial como función pura con pruebas · S7 · worker · commit pendiente
P8 — Estado de la confirmación compartido · S8 · worker · commit pendiente
P9 — `lang` y `title` del documento · S9 · worker · commit pendiente

## Log

L1 — «arranca la fase 2»

L2 — Fase renumerada: lo que antes era «Fase 3» es ahora la Fase 2 según la decisión de reordenar el programa para que el número sea el orden de ejecución. El trabajo de las fases posteriores se mueve con ella: código y pruebas pasa a Fase 3 y rendimiento a Fase 4.

L3 — S7 no agrega `@capacitor/device`, aunque la auditoría lo sugería. Añadir una dependencia para leer el locale cuando `navigator.language` ya lo refleja en el WebView es desproporcionado; lo que faltaba era fijar el comportamiento con pruebas, y eso sí se hace.
