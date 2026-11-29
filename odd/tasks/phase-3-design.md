# Fase 3 — Diseño: guía paso a paso

**Estado: finalizada.** La implementación aprobada y su verificación se registran en [`phase-3-canvas.md`](phase-3-canvas.md). La entrega para revisión sigue en la PR #6.

Implementar en las cuatro pantallas la dirección **Guía paso a paso**, validada por el cliente, cuyo artboard de referencia es `design/exam-redesign/02-guia-paso-a-paso.html`. Las otras dos direcciones quedaron como registro histórico del proceso de diseño: se conservaron para la presentación al cliente y no se implementan. Las ramas de alternativa se eliminaron porque no llegaron a tener commits propios.

La compensación aceptada: máxima claridad sobre qué hacer ahora, a costa de ocultar el contexto de los recorridos anteriores. Es deliberado y no se corrige.

## Specs

**S1** — «renumera todo y comienza con la nueva fase 3 de diseño»

**S2** — Cada pantalla del examen tiene una sola acción primaria, grande, y como máximo una acción secundaria de escape. En equilibrio, velocidad y silla la primaria es la del cronómetro; en resultados es continuar o volver al inicio. Ninguna pantalla muestra dos acciones del mismo peso compitiendo.

**S3** — La parte superior muestra el progreso de las tres pruebas: cuál está hecha, cuál corre ahora y cuál falta. El indicador no es interactivo y nombra cada prueba con el texto del diccionario.

**S4** — El cronómetro es el elemento más grande de la pantalla mientras corre, con el número en cifras tabulares y sin temblor de anchura al cambiar de dígito. Junto a él, en texto secundario, el objetivo de la prueba.

**S5** — El contexto de lo ya medido se muestra en una línea secundaria, no en una tabla: en velocidad, el resultado del recorrido anterior; en silla, el de la prueba previa. Es lo que la dirección oculta a propósito, así que va en un solo renglón y sin competir con la acción.

**S6** — Se conservan las reglas ya construidas: área táctil mínima de 48 dp, etiquetas accesibles que nombran la acción, contraste AA, ninguna animación de entrada que condicione la visibilidad, y todos los textos del diccionario en español e inglés.

**S7** — La implementación usa los tokens de `design/system.md` y los componentes que ya existen en el proyecto. No se copia el HTML del artboard: se mapea a `ion-toolbar`, `ion-button`, `ion-card` y las clases existentes.

## Tasks

T1 — Indicador de progreso de las tres pruebas · S3 · finalizado · `642a125`, `335b13a`
T2 — Cronómetro como elemento dominante con objetivo al lado · S4 · finalizado · `d1d2dca`, `0c80c58`
T3 — Acción primaria única y escape secundario en las tres pruebas · S2 · finalizado · `d1d2dca`, `0c80c58`
T4 — Línea de contexto de lo ya medido · S5 · finalizado · `0c80c58`
T5 — Pantalla de resultados en la misma dirección · S2 · finalizado · `335b13a`, `182c880`
T6 — Conservar accesibilidad y diccionario · S6 · finalizado · `d1d2dca`, `0c80c58`, `335b13a` y corrección final del encabezado
T7 — Mapear a componentes y tokens existentes · S7 · finalizado · `d1d2dca`, `0c80c58`, `335b13a`

## Log

L1 — «renumera todo y comienza con la nueva fase 3 de diseño»

L2 — Sincronización del sistema de diseño: la aplicación no define tokens propios. `src/theme/variables.scss` está vacío de custom properties y no hay overrides; la paleta es la de Ionic 8 por defecto, con la variante oscura que activa `dark.class.css` desde `src/global.scss:36`. Los valores quedaron registrados en `design/system.md` y `design/system.html`, cada grupo con su fuente. No es un sistema propuesto: son valores reales.

L3 — Direcciones: se entregaron tres en `design/exam-redesign/` — consola de instrumento, guía paso a paso y resultado en vivo — con su compensación declarada. La dirección **guía paso a paso** quedó seleccionada para implementar. Las otras dos no se descartan: se conservan como alternativas para presentar al cliente. La selección es provisional hasta que el cliente la valide, y cambiar de dirección cuesta solo la implementación, no el diseño: los tres artboards siguen en el repositorio y en el canvas.

L4 — Sin tokens propios no era posible diferenciar las direcciones por color sin inventar una identidad de marca, que no estaba pedida. Se diferenciaron por estructura y estrategia, que es lo que el sistema permite hoy.

L5 — El cliente validó la dirección **guía paso a paso**, la misma que había elegido el usuario. La selección deja de ser provisional y la fase pasa a implementación. Las ramas de las alternativas (`alt-01`, `alt-03`) se eliminaron: se crearon para mostrar el flujo al cliente y no llegaron a tener commits propios, así que no hubo pérdida. Los artboards 01 y 03 se mantienen en el repositorio como registro de lo evaluado.

L6 — Auditoría visual de la fase 3: `design/exam-guide-screens/` extiende la dirección aprobada sin modificar el artboard original ni la aplicación. Los artboards `01`–`03` cubren las posturas de equilibrio, `04`–`05` los recorridos de velocidad, `06` la prueba de silla y `07`–`08` los resultados completos y sin datos. La vista de resultados completos incluye los tres pasos marcados como terminados para representar S3; la aplicación aún lo ocultaba al momento de esa auditoría.

L7 — «marca etapa 3 finalizada y genera o actualiza la pr». Cierre de la implementación: encabezados completos en 360 × 780 y 412 × 915; contador de equilibrio centrado y con `10 s` en el cierre automático. No se modificaron las reglas de puntuación.
