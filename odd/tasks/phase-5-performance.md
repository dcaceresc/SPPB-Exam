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
| T1 | S1 | Eliminar `icon.png` y `shapes.svg` sin uso y comprobar que el paquete baja | hecho — `72cb8e0` |
| T2 | S2 | Quitar solo la precarga que no adelanta ninguna pantalla | cerrada sin cambios (L4) |
| T3 | S3 | Eliminar el CSS duplicado entre pantallas | hecho — `a18d0da` |
| T4 | S4 | Ajustar los presupuestos de bundle al peso real medido | hecho — `376e856` |
| T5 | S5 | Bajar la frecuencia de los cronómetros conservando el tiempo medido | hecho — `5619f5e` |
| T6 | S6 | Retirar los plugins sin uso — **bloqueada** hasta poder ejecutar Gradle | pendiente |

## Log

L1 — El usuario pidió, textualmente: «la fase 0, 1 , 2, 3, 4 estan listas comienza con la fase 5».

L2 — Alcance tomado de `odd/tasks/improvement-plan.md`, fila de la Fase 5: «Peso de assets, timers a 100 Hz, precarga muerta, CSS duplicado, plugins sin uso», y de la nota «Por qué ese orden»: el rendimiento se mide sobre la forma final.

L3 — Decisión sobre S6: la nota del plan dice que el peso muerto «se puede adelantar en cualquier momento». Se adelanta el resto, no la retirada de plugins. Sin JDK no hay forma de comprobar que la aplicación siga compilando en Android, y un plugin retirado de `package.json` sin `npx cap sync` deja el proyecto nativo apuntando a un plugin que ya no existe. Queda bloqueada con nombre y motivo en lugar de ejecutarse a ciegas.

L4 — T2 se cerró sin cambios, con medición. Las cuatro rutas se visitan en un flujo lineal (equilibrio → velocidad → silla → resultados) y los chunks precargados suman 79,12 kB que se usan todos en la misma sesión. Cada precarga acerca una pantalla a su momento de uso: no había precarga muerta. Cerrar una tarea sin cambios porque la medición descarta el problema es el resultado correcto, no un incumplimiento.

L5 — T3 no reduce el peso: lo aumenta en 355 B. El encapsulado de Angular compila la hoja de cada componente por separado, así que `@use` duplica el texto en lugar de compartirlo. La ganancia real es de fuente única —trece declaraciones duplicadas pasan a cero— y el coste es de bytes. La vía que sí ahorraría bytes existe (registrar el parcial en el array `styles` de `angular.json`) y no se tomó: queda anotada como decisión disponible, no como pendiente olvidada.

L6 — Medición final: paquete publicado de 2,0 MB a 756 KB; assets de 1,2 MB a 20 KB; 152 pruebas en verde. Presupuestos: aviso a 8,8 kB del peso real, error a 38,8 kB.

L7 — Revisión de T5, por un defecto reportado por el usuario: «el contador solo hace esta cuenta 0.10, 0.20, 0.30 y cuando lo paro aparece 0.33». Bajar la cadencia a 100 ms era correcto como ahorro de repintado e **incorrecto como decisión de producto**: un cronómetro que muestra centésimos solo puede pintar múltiplos de 0,10 a 10 Hz, así que el valor final nunca coincidía con lo que se estaba viendo. Se corrige a 33 ms (30 Hz), que sigue siendo tres veces menos trabajo que los 100 Hz que tenían las posturas de equilibrio, y se agrega `src/app/timers.ts` con la regla escrita y una prueba que impide volver a subirlo de 50 ms.

L8 — El cambio de cadencia destapó un defecto mayor y preexistente: las tres posturas de equilibrio guardaban al detener el **último valor repintado**, no la lectura del reloj. Una parada legítima a 1,00 s se registraba como 0,99 s y el umbral de toque accidental la descartaba. Corregido: la parada manual lee el reloj, igual que ya hacían velocidad y silla. El corte automático a 10 s y el camino de «no puede realizarlo» quedan intactos.

L9 — La lección que importa de esta revisión: optimizar un número de repintado sin comprobar qué puede mostrar la pantalla a esa frecuencia no es una optimización, es un cambio de comportamiento disfrazado.
