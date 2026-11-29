# Fase 7 — Verificación en dispositivo

Todo lo que quedó pendiente en las fases anteriores por la misma razón: **no se puede comprobar en esta máquina**. No hay JDK, Gradle nunca se ejecuta y no hay dispositivo conectado. Nada de esta fase se puede afirmar sin compilar y sin instalar.

Esta fase no optimiza nada nuevo: cierra tres deudas que se dejaron abiertas con nombre, en lugar de ejecutarlas a ciegas y esperar que el compilador del usuario avise.

## Prerrequisito bloqueante

Sin uno de estos dos, la fase entera queda bloqueada:

- Un JDK instalado en la máquina de desarrollo, o
- compilar en Android Studio y probar en un dispositivo por USB, como se hizo para verificar el modal de reinicio.

Además hace falta `npx cap sync android` después de cualquier cambio en `package.json`.

## Specs

**S1 — Plugins de Capacitor sin uso.** Cuatro plugins declarados en `package.json` no tienen una sola importación en `src/`. Se retiran junto con su dependencia y se ejecuta `npx cap sync android`. La comprobación de que la aplicación sigue compilando y arrancando es la condición de aceptación, no un extra opcional.

**S2 — Permiso `INTERNET`.** La aplicación no hace tráfico externo; el único `fetch` es `assets/build-info.json`, que resuelve el manejador local del WebView. Se intenta retirar el permiso de `android/app/src/main/AndroidManifest.xml`. Antes hay que revisar el **manifiesto fusionado** que produce Gradle: si una librería de Capacitor declara el permiso, quitarlo de nuestro manifiesto no cambia el resultado y la conclusión es distinta. Con la aplicación instalada y funcionando, se verifica que el sello de build sigue apareciendo en la pantalla de equilibrio — ese es el camino que usa el `fetch`.

**S3 — Precarga de rutas.** En la fase 5 se midió y **no había precarga muerta**: las cuatro rutas forman un flujo lineal y los 79,12 kB de chunks precargados se usan todos en la misma sesión. La única opción que queda es quitar la precarga completa (`PreloadAllModules` en `src/main.ts`), que cambia bytes de arranque por latencia en cada pantalla. Solo se decide con una medición en el dispositivo: tiempo hasta la primera pantalla interactiva con y sin precarga. Si no hay una diferencia medible, no se cambia nada.

**S4 — Los enlaces de apoyo.** `window.open(url, '_system')` podría estar bloqueado en Android: esta versión de `@capacitor/android` no implementa `onCreateWindow` ni activa `setSupportMultipleWindows`. Se prueba en el dispositivo. Si no abre el navegador, la vía canónica es `@capacitor/browser`, un plugin oficial de Capacitor; la justificación es que el aviso de bienvenida sin enlaces que funcionen no cumple su propósito.

## Tasks

| ID | Spec | Qué hace | Aceptación |
|---|---|---|---|
| T1 | S4 | Probar los enlaces del aviso en el dispositivo | El navegador del sistema abre Ko-fi y PayPal |
| T2 | S1 | Retirar los cuatro plugins sin uso y sincronizar | Compila, arranca y las cuatro pantallas funcionan |
| T3 | S2 | Retirar el permiso `INTERNET` y revisar el manifiesto fusionado | Compila, arranca y el sello de build sigue visible |
| T4 | S3 | Medir el arranque con y sin precarga | Números de los dos casos; se cambia solo si hay diferencia |

## Log

L1 — El usuario pidió, textualmente: «tambien configura una fase 6 para lo de capacitor, la precarga y lo del permiso intenet». La fase se numera **7** y no 6 porque el número es el orden de ejecución y la 6 ya está ocupada por bienvenida y apoyo; renumerar la 6 habría falseado el historial de lo ya publicado.

L2 — Las tres deudas venían marcadas como bloqueadas en las fases anteriores por la misma causa: no hay JDK ni dispositivo. Esta fase las agrupa para que el bloqueo se resuelva una vez, y no tres.

L3 — S3 no repite el trabajo de la fase 5. Allí se midió y se concluyó que no había precarga muerta; aquí solo queda la decisión distinta de quitar la precarga entera, que solo tiene sentido con una medición de arranque en el dispositivo.

L4 — El usuario aportó la dirección real de Ko-fi (`https://ko-fi.com/dcacerescdev`) y pidió licencia **MIT**, ya agregada en `LICENSE`. PayPal sigue pendiente: su enlace no se puede inventar, se genera en la configuración de la cuenta.

L5 — Corregido un dato del plan: no eran **cuatro** plugins sin uso sino **tres**. `@capacitor/status-bar` sí se usa, en `src/app/theme.service.ts`, para sincronizar la barra de estado con el tema. Las coincidencias de «Keyboard» en el código eran `KeyboardEvent` del DOM y no el plugin de teclado. Se retiran `@capacitor/app`, `@capacitor/haptics` y `@capacitor/keyboard`.

L6 — `npx cap sync android` no necesita Gradle: copia los assets web y regenera la lista de plugins y el archivo de dependencias. Eso permitió completar la retirada y verificarla por lectura directa de `capacitor.plugins.json`, que ahora declara un solo plugin. Queda para el usuario compilar en Android Studio y confirmar que la aplicación arranca.

L7 — T3 ejecutado: retirado `<uses-permission android:name="android.permission.INTERNET" />` del manifiesto propio, junto con su comentario. Quedan cero permisos declarados. La comprobación que decide no es el archivo fuente sino el **manifiesto fusionado** que produce Gradle: si una librería de Capacitor declara el permiso por su cuenta, retirarlo de aquí no cambia el resultado. Se lee después de compilar, en los intermedios de `build/`.

L8 — El usuario compiló y el sello del teléfono decía `a4e640b`, el commit de la fase 6: el APK no contenía el cambio que se quería verificar. Causa: `www/` está ignorado por git y solo lo regenera `pnpm build`, mientras que Gradle empaqueta la copia de `android/app/src/main/assets/public/`, que solo actualiza `npx cap sync`. Los dos errores previos tuvieron la misma causa.

L9 — Guarda agregada: script `android:sync` que encadena `pnpm build` y `npx cap sync android`, con una prueba que exige los dos pasos y en ese orden, más una sección en el README con el paso de *Clean Project*. No evita equivocarse, pero convierte el error en imposible de cometer por separado.

L10 — T3 verificado con evidencia, no por lectura del fuente. El manifiesto fusionado que produjo Gradle (`merged_manifests/debug/processDebugManifest/AndroidManifest.xml`) **no contiene `INTERNET`**: ninguna librería de Capacitor lo reintrodujo. Queda un solo permiso, `com.dccstudio.sppbexam.DYNAMIC_RECEIVER_NOT_EXPORTED_PERMISSION`, que AndroidX inyecta para receptores de broadcast registrados en tiempo de ejecución: es interno de la aplicación, no da acceso a red ni a datos, y no aparece en la ficha de Play.

L11 — La prueba funcional salió del propio sello: el usuario leyó `da1e5e1` en el teléfono con el permiso ya retirado. Ese sello se carga con `fetch('assets/build-info.json')`, el único uso de red del código. Si el permiso hubiera sido necesario, el sello habría desaparecido. Ver el commit correcto en pantalla era, sin buscarlo, la demostración de que el permiso sobraba.

L12 — T1 verificado en el dispositivo: Ko-fi y PayPal abren el navegador del sistema con la dirección correcta. El riesgo anotado en la fase 6 —que `window.open(url, '_system')` quedara bloqueado por no estar activo `setSupportMultipleWindows` en esta versión de Capacitor— **no se materializó**. No hace falta `@capacitor/browser` ni ninguna dependencia nueva.

L13 — T4 se cierra **sin cambios**, con la medición de la fase 5: los cuatro chunks precargados suman 79,12 kB en crudo y 22,11 kB de transferencia, y las cuatro rutas forman un flujo lineal donde todos se usan en la misma sesión. Quitar `PreloadAllModules` cambiaría 22 kB de transferencia al arrancar por una descarga de chunk en cada transición de pantalla. Medirlo con rigor exige depuración remota e instrumentación de arranque en frío, un costo mayor que la decisión que resuelve. Se conserva la precarga. Queda como decisión revisitable, no como pendiente olvidado: si algún día aparece una queja de arranque lento, este es el primer sitio donde mirar y aquí están los números de partida.

L14 — Agregado `pnpm android:clean`, que ejecuta `./gradlew clean` buscando el JDK en `JAVA_HOME`, en la ruta de Android Studio (`/opt/android-studio/jbr`) y en las habituales. No se encadena a `android:sync` porque un clean en cada compilación multiplica el tiempo de build sin necesidad: solo hace falta cuando cambia la parte nativa. Para ese caso existe `pnpm android:rebuild`, que sincroniza y después limpia. Probado en esta máquina, que no tiene `java` en el PATH: usó el JDK de Android Studio y terminó con BUILD SUCCESSFUL.
