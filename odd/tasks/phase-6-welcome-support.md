# Fase 6 — Bienvenida y apoyo

Reemplaza a la fase de seguridad, que se descartó por no tener objeto: la aplicación no tiene autenticación, ni red externa, ni entrada de texto, ni datos de pacientes almacenados, y no hay un solo secreto versionado. El razonamiento completo está en el Log de este documento.

Esta fase agrega una pantalla informativa al iniciar y los enlaces de apoyo del proyecto. No pide dinero: explica qué es la aplicación y deja la puerta abierta a quien quiera sostenerla.

## Specs

**S1 — Aviso al iniciar.** Al abrir la aplicación aparece un modal que explica, en una frase, qué es: una herramienta de uso general para aplicar la prueba SPPB, de código abierto, desarrollada para cualquiera que la necesite, que no sustituye el criterio clínico y no envía datos a ningún servidor. No es una pantalla de bienvenida genérica: cada frase tiene que ser verificable en el código de esta aplicación.

**S2 — Enlaces de apoyo.** El modal ofrece apoyar el proyecto con **Ko-fi** como opción principal y **PayPal** como alternativa. Los enlaces abren el navegador del sistema, no una vista embebida. El texto deja claro que es opcional y no condiciona nada de la aplicación.

**S3 — No volver a mostrar.** Una casilla con su etiqueta permite no ver el aviso otra vez. La preferencia queda guardada y sobrevive al reinicio de la aplicación. Si el almacenamiento falla, el aviso se muestra igual: fallar hacia mostrarlo es más honesto que fallar hacia silenciarlo.

**S4 — Cerrar siempre disponible.** Un botón de cerrar visible cierra el aviso y no guarda la preferencia. Marcar la casilla y pulsar cerrar es el gesto que silencia el aviso para siempre.

**S5 — La visibilidad no depende de una animación.** El estado visible es el estado estático: sin opacidad animada, sin entrada que revele el contenido. Es el defecto que ya apareció con el modal de reinicio en un dispositivo con las animaciones desactivadas, y no se repite.

**S6 — Accesible.** Atrapa el foco, responde a Escape, devuelve el foco al salir, todos los objetivos táctiles llegan a 48 dp y las etiquetas describen la acción. El modal se anuncia como diálogo.

**S7 — Dos idiomas.** Todo el texto sale del diccionario, en español e inglés.

**S8 — README.** El archivo `README.md` menciona que el proyecto es de código abierto y de uso general, e incluye los enlaces de Ko-fi y PayPal en una sección de apoyo.

## Tasks

| ID | Spec | Qué hace | Ruta |
|---|---|---|---|
| T1 | S1, S2, S5, S6 | Componente del modal de bienvenida, reutilizando el patrón del modal de reinicio | commit propio |
| T2 | S3 | Servicio de preferencia con almacenamiento y su prueba de fallo | commit propio |
| T3 | S7 | Textos en el diccionario, en español e inglés | commit propio |
| T4 | S1 | Montar el modal en el arranque y no encima del modal de reinicio | commit propio |
| T5 | S8 | Sección de apoyo en el README | commit propio |

## Log

L1 — El usuario preguntó, textualmente: «Primero porque pide el permiso de internet si no lo ocupa? segundo lo que quiero agregar qes que al inicio de la aplicacion aparezca un modal donde explique que la aplicacion es uso general y de codigo libre y fue desarrollada para cualquier permiso que lo necesite pero que pueden apoyarme en paypal o ko-fi, y poner un check de no volver a mostrar, ademas de modiciar el red para tambien agregar los link que quieran apoyar no se si sale mejor por ko-fi o la de github».

L2 — Decisión de plataforma: **Ko-fi como principal y PayPal como alternativa**. El público son profesionales de la salud, no desarrolladores: quien apoya no debe crear una cuenta ni entender GitHub. GitHub Sponsors exige cuenta y aprobación, y se descartó para dentro de la aplicación; si algún día interesa, su sitio es el README y no el modal.

L3 — Decisión de presentación: **un solo modal**, con el aviso de intención de la aplicación, los enlaces de apoyo, la casilla de no volver a mostrar y un botón de cerrar. El usuario eligió esta forma sabiendo el riesgo de que mezclar un descargo con una invitación a donar debilita el descargo; queda registrado aquí para que la decisión no se reabra por accidente.

L4 — La fase de seguridad se descarta con evidencia, no por cansancio: cero `ion-input` en toda la aplicación, cero secretos versionados, `android/keystore.properties` ignorado por `android/.gitignore:57`, los resultados viven en memoria en `ResultsService` mediante `signal` y en disco solo hay dos claves, idioma y tema. Lo único pendiente es el permiso `INTERNET`, heredado de la plantilla de Capacitor, que necesita compilación y dispositivo para retirarse con garantías.

L5 — Pendiente de dato exacto: las direcciones reales de Ko-fi y PayPal. Se implementa con una constante única y marcada, para que reemplazarlas sea un cambio de dos líneas y no una búsqueda por todo el código.

L6 — El presupuesto de bundle que la fase 5 ajustó se disparó con este cambio: 596,09 kB contra el aviso en 590 kB. Se subió a 600 kB de aviso y 635 kB de error, conservando el margen relativo. La guarda hizo su trabajo: avisó de un crecimiento real en lugar de dejarlo pasar.

L7 — Dos cabos sueltos que la fase no puede cerrar sola y quedan declarados: (a) las direcciones reales de Ko-fi y PayPal, hoy con el marcador `TUUSUARIO`; (b) el repositorio no tiene archivo `LICENSE`, así que la frase «de código abierto» del aviso es la intención del autor y no todavía un hecho legal. Hasta que exista una licencia, el código es visible pero sin permiso explícito de reutilización.

L8 — El README está íntegramente en inglés, así que la sección de apoyo se escribió en inglés para no partir el archivo en dos idiomas. La versión en español quedó preparada en el reporte del worker por si se prefiere lo contrario.

L9 — El usuario aportó la dirección real de PayPal (`https://www.paypal.com/paypalme/dcacerescdev`), comprobada con una petición que devolvió 200. El botón vuelve a mostrarse y su prueba exige la dirección exacta. Antes estuvo oculto porque el marcador `TUUSUARIO` podía pertenecer a un desconocido y habría enviado el dinero a esa persona: un enlace de cobro inventado no es un detalle cosmético.
