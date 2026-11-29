# Sistema de diseño — SPPB Exam

La aplicación usa la paleta por defecto de Ionic 8, que entra por `@ionic/angular/css/core.css`, y la variante oscura que activa la clase `.ion-palette-dark` mediante el import de `@ionic/angular/css/palettes/dark.class.css` en `src/global.scss:36`.

Además, `src/theme/variables.scss` declara cuatro custom properties `:root` propias para lo que la paleta de Ionic no tiene: superficies, radios, sombra y filetes. No son una paleta nueva; el color sigue saliendo de Ionic.

Todo lo que sigue son valores encontrados en esas fuentes, no propuestas.

## Color — claro

| Token | Valor |
|---|---|
| `--ion-color-primary` | `#0054e9` |
| `--ion-color-primary-shade` | `#004acd` |
| `--ion-color-primary-tint` | `#1a65eb` |
| `--ion-color-secondary` | `#0163aa` |
| `--ion-color-tertiary` | `#6030ff` |
| `--ion-color-success` | `#2dd55b` |
| `--ion-color-warning` | `#ffc409` |
| `--ion-color-danger` | `#c5000f` |
| `--ion-color-light` | `#f4f5f8` |
| `--ion-color-medium` | `#636469` |
| `--ion-color-dark` | `#222428` |

Fuente: `www/styles-GL7P2NK4.css`, primera regla `:root` (paleta de `@ionic/angular/css/core.css`).

## Color — oscuro

Activo bajo `.ion-palette-dark`, que `ThemeService` alterna en `document.documentElement`.

| Token | Valor |
|---|---|
| `--ion-color-primary` | `#4d8dff` |
| `--ion-color-secondary` | `#46b1ff` |
| `--ion-color-tertiary` | `#8482fb` |
| `--ion-color-danger` | `#f24c58` |
| `--ion-color-warning` | `#ffce31` |
| `--ion-color-light` | `#222428` |
| `--ion-color-medium` | `#989aa2` |
| `--ion-color-dark` | `#f4f5f8` |

Fuente: `@ionic/angular/css/palettes/dark.class.css`, importado en `src/global.scss:36`.

## Superficie, radios, sombra y filetes

Declaradas en `src/theme/variables.scss`, en `:root`. Son los valores que el artboard usa y que la paleta de Ionic no define: sustituyen a los literales que antes se repetían en las hojas de pantalla.

| Token | Valor | Uso |
|---|---|---|
| `--app-hairline` | `rgba(0, 0, 0, 0.1)` | Filete de 1 px: separación entre filas, contorno de control y línea de la guía de progreso |
| `--app-surface-radius` | `16px` | Radio de tarjeta o superficie |
| `--app-control-radius` | `12px` | Radio de botón |
| `--app-shadow-card` | `0 1px 3px rgba(0, 0, 0, 0.08)` | Sombra en reposo de una tarjeta |

## Tipografía

| Token | Valor |
|---|---|
| `--ion-font-family` | `var(--ion-default-font)` |

`--ion-default-font` resuelve a la pila del sistema: `-apple-system`, `BlinkMacSystemFont`, `"Helvetica Neue"`, `"Roboto"`, `sans-serif`. No se carga ninguna fuente remota, y el artboard debe respetar eso.

Fuente: `www/styles-GL7P2NK4.css`.

## Escala tipográfica observada

| Uso | Valor |
|---|---|
| Título de pantalla (`ion-title`) | `1.125rem`, peso 500 |
| Título de tarjeta (`ion-card-title`) | `1.25rem`, peso 500 |
| Cuerpo (`ion-label`) | `1rem`, peso 400 |
| Etiqueta secundaria | `0.875rem`, peso 400, color `--ion-color-medium` |
| Sello de build | `0.7rem`, peso 400, opacidad .7 |

Fuente: valores por defecto de los componentes de Ionic usados en las cuatro plantillas.

## Espaciado

Múltiplos de 4 px, que es la retícula que Ionic aplica en `ion-card`, `ion-item` y `ion-toolbar`.

| Uso | Valor |
|---|---|
| Relleno de tarjeta | `16px` |
| Separación entre tarjetas | `16px` |
| Relleno horizontal de contenido | `16px` |
| Área táctil mínima | `48px` |
| Radio de tarjeta | `var(--app-surface-radius)` — `16px` |
| Radio de botón | `var(--app-control-radius)` — `12px` |
| Filete | `1px` de `var(--app-hairline)` |

Fuente: `src/app/balance-test/balance-test.page.scss`, `src/app/app-header.component.scss`, `src/app/final-results/final-results.page.scss`, `src/theme/variables.scss`.

## Reglas de componente

- **Encabezado**: `ion-toolbar` con título del diccionario a la izquierda y tres acciones de icono de 48 dp a la derecha, en este orden: tema, idioma, reiniciar. El reinicio se deshabilita mientras corre un cronómetro.
- **Fila de puntaje**: altura mínima 52 dp, etiqueta a la izquierda y valor a la derecha, y un filete de `1px` de `var(--app-hairline)` en la parte superior de cada fila salvo la primera.
- **Tarjeta**: superficie con radio `var(--app-surface-radius)` y sombra `var(--app-shadow-card)`; el título de la tarjeta nombra la sección. El resultado final usa relleno de 24 px × 20 px; `ion-card` mantiene el suyo de 16 px.
- **Botón primario**: `color="primary"`, expandido al ancho del contenedor, altura mínima 48 dp.
- **Cronómetro**: cifra en `--ion-color-primary`, tamaño de título grande, con el tiempo objetivo siempre visible junto a él.
- **Estado vacío**: título, mensaje y una acción de salida; nunca ceros inventados.

## Modo oscuro

Las propiedades propias se invierten bajo la clase `ion-palette-dark`, que es el mismo gancho que usa la paleta oscura de Ionic (`theme.service.ts` alterna esa clase en el elemento raíz):

| Propiedad | Claro | Oscuro |
|---|---|---|
| `--app-hairline` | `rgba(0, 0, 0, 0.1)` | `rgba(255, 255, 255, 0.14)` |
| `--app-shadow-card` | `0 1px 3px rgba(0, 0, 0, 0.08)` | `0 1px 3px rgba(0, 0, 0, 0.4)` |

El filete tiene que invertirse: negro al 10 % sobre una superficie oscura no se ve, y el separador de filas y el conector de la guía desaparecían justo cuando el contraste general es más bajo. Los artboards no definen variante oscura, así que el valor oscuro es una decisión del proyecto y no del artboard.
