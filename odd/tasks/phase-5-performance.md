# Fase 5 — Rendimiento

Medir primero, aplicar después. Todo lo que esta fase cambia se comprueba con un número antes y otro después; sin la pareja de números el cambio se revierte.

Nada de lo que sigue cambia cómo se ve la aplicación ni cómo se comporta para el usuario: si un cambio de rendimiento altera una prueba funcional, el cambio está mal.

## Specs

**S1 — Assets empaquetados sin uso.** `src/assets/icon.png` pesa 1,2 MB y ninguna plantilla lo referencia; el icono de la aplicación vive en `android/app/src/main/res/` y en `resources/`. `src/assets/shapes.svg` no lo referencia ninguna hoja de estilos ni plantilla. Ambos se eliminan del paquete, no se reemplazan por versiones más pequeñas de algo que nadie usa.

**S2 — Precarga muerta.** Los `PreloadAllModules`/`preload` de rutas que no se visitan antes de que el usuario necesite la siguiente pantalla cargan código que compite con el arranque. Se elimina solo la precarga que no acerca ninguna pantalla al momento en que se usa, y se conserva la que sí.

**S3 — CSS duplicado.** Los estilos repetidos entre las cuatro pantallas se centralizan o se eliminan. No se introduce un framework ni un preprocesador nuevo: se usa lo que el proyecto ya tiene.

**S4 — Presupuestos de bundle que nunca fallan.** Los umbrales de `angular.json` están fijados tan altos que ningún crecimiento razonable los dispara. Se ajustan a un valor cercano al peso real medido, de modo que un aumento de peso falle la compilación en lugar de pasar desapercibido.

**S5 — Temporizadores a 100 Hz.** Los cronómetros de las pruebas de velocidad y de silla se actualizan diez veces por segundo cuando el usuario solo puede leer dos decimales de segundo. Se reduce la frecuencia de actualización manteniendo la exactitud del tiempo medido: el valor final no cambia, y eso es lo que una prueba debe demostrar.

**S6 — Plugins de Capacitor sin importación.** Cuatro plugins declarados en `package.json` no tienen una sola importación en `src/`. Su retirada está **pendiente de verificación**: sin JDK en esta máquina Gradle nunca se ejecuta, así que quitarlos no se puede comprobar y un fallo aparecería solo al compilar en Android. No se retiran hasta que exista esa verificación.

## Tasks

| ID | Spec | Qué hace | Ruta |
|---|---|---|---|
| T1 | S1 | Eliminar `icon.png` y `shapes.svg` sin uso y comprobar que el paquete baja | commit propio |
| T2 | S2 | Quitar solo la precarga que no adelanta ninguna pantalla | commit propio |
| T3 | S3 | Eliminar el CSS duplicado entre pantallas | commit propio |
| T4 | S4 | Ajustar los presupuestos de bundle al peso real medido | commit propio |
| T5 | S5 | Bajar la frecuencia de los cronómetros conservando el tiempo medido | commit propio |
| T6 | S6 | Retirar los plugins sin uso — **bloqueada** hasta poder ejecutar Gradle | pendiente |

## Log

L1 — El usuario pidió, textualmente: «la fase 0, 1 , 2, 3, 4 estan listas comienza con la fase 5».

L2 — Alcance tomado de `odd/tasks/improvement-plan.md`, fila de la Fase 5: «Peso de assets, timers a 100 Hz, precarga muerta, CSS duplicado, plugins sin uso», y de la nota «Por qué ese orden»: el rendimiento se mide sobre la forma final.

L3 — Decisión sobre S6: la nota del plan dice que el peso muerto «se puede adelantar en cualquier momento». Se adelanta el resto, no la retirada de plugins. Sin JDK no hay forma de comprobar que la aplicación siga compilando en Android, y un plugin retirado de `package.json` sin `npx cap sync` deja el proyecto nativo apuntando a un plugin que ya no existe. Queda bloqueada con nombre y motivo en lugar de ejecutarse a ciegas.
