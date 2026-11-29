# Fase 0 — Base de entrega confiable

Cimientos para publicar SPPB Exam de forma identificable y reproducible: versión con fuente única, sello de build visible, firma de release, CI y metadatos reales.

## Specs

**S1** — «comienza con la fase 0, la aplicacion comenzara con verison 0.1 hasta que llegamos a la version de producción que sera la 1.0»

**S2** — La versión arranca en 0.1 y avanza hasta 1.0 en producción. Existe una única fuente de verdad: el campo `version` de `package.json`, en formato semver (`0.1.0`). El `versionName` de Android es ese mismo valor y el `versionCode` se deriva como `major*10000 + minor*100 + patch`, de modo que `0.1.0` produce `100` y `1.0.0` produce `10000`. Ningún otro archivo repite el número de versión.

**S3** — Todo build expone su identidad dentro de la aplicación: versión, commit corto y fecha de build, visibles en la pantalla de inicio.

**S4** — El release de Android se firma con un keystore que vive fuera del repositorio, leído desde `android/keystore.properties`. Si ese archivo no existe, el build continúa funcionando sin firma de release, de modo que un clon limpio puede compilar en modo debug.

**S5** — `.gitignore` excluye keystores, `keystore.properties`, `*.apk`, `*.aab`, `android/app/src/main/assets/public` y los archivos generados de build-info y versión. Se retira del control de versiones `android/app/release/`, que es un artefacto de build.

**S6** — `.github/workflows/ci.yml` ejecuta lint, pruebas y build en cada push y cada pull request.

**S7** — `package.json` lleva nombre, descripción, autor y repositorio reales del proyecto; `ionic.config.json` lleva el nombre del proyecto. El esquema de Ionic no admite descripción, autor ni repositorio, así que esos campos viven únicamente en `package.json`. En ninguno de los dos quedan valores de plantilla de Ionic.

## Tasks

T1 — Endurecer `.gitignore` y retirar artefactos de build del repositorio · S5 · inline · commit pendiente
T2 — Fuente única de versión, derivación de `versionCode` y sello de build visible en la app · S1, S2, S3 · worker · commit pendiente
T3 — Firma de release desde `android/keystore.properties` · S4 · worker · commit pendiente
T4 — Workflow de CI con lint, pruebas y build · S6 · worker · commit pendiente
T5 — Metadatos reales en `package.json` e `ionic.config.json` · S7 · worker · commit pendiente

## Log

L1 — «comienza con la fase 0, la aplicacion comenzara con verison 0.1 hasta que llegamos a la version de producción que sera la 1.0»

L2 — Decisión del usuario sobre el árbol de trabajo: conservar pnpm 12.23.0 y su lockfile reescrito; CI debe usar ese valor.

L3 — S7 se corrige tras la segunda ronda de verificación: el esquema de `ionic.config.json` sólo admite `name`, `type` e `integrations`, así que descripción, autor y repositorio quedan únicamente en `package.json`. La exigencia original era un exceso de la especificación, no un defecto de la implementación.

L4 — Corte de entrega de T1 a T5: 476 líneas escritas en 3 commits sobre `feat/phase-0-delivery-foundation` antes de la revisión nativa (sin contar el lockfile). Supera el tamaño de rebanada de referencia, así que el resto de la fase se entrega en unidades separadas: sello en pantalla, configuración de Gradle y documentación. La forma de entrega al publicar queda a decisión del usuario.

L5 — Corrección de la revisión nativa, ronda única. R3-002 y R4-002 tenían razón: exigir `version.properties` durante la configuración rompía el build de depuración de un clon limpio, que es lo que S4 promete. Se reemplaza el fallo duro por un valor de relleno con advertencia y el release sigue protegido por `verifyBuildInfoAsset`. R1-001, R3-001 y R4-001 se declaran falso positivo: pnpm 12 escribe el lockfile como stream de dos documentos por diseño, y `pnpm install --frozen-lockfile` termina en 0 sobre él; se verificó incluso tras quitar el campo `packageManager`. Por decisión del usuario, la migración de pnpm se aísla en un commit base (`62ade3d`) y queda fuera del candidato revisado.

L6 — Segunda ronda de corrección. R3-001 y R4-001 señalan un hueco real: al suavizar el guardado de configuración, un release podía pasar con el sello correcto y la versión nativa en el valor de relleno. `verifyBuildInfoAsset` ahora exige que el sello coincida con `package.json` y con `android/version.properties` en versión y `versionCode`, además de que el commit no sea `dev`.
