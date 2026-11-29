/**
 * Cadencia de repintado de los cinco cronómetros del examen.
 *
 * Regla: un cronómetro que muestra centésimos necesita repintar más rápido que 10 veces
 * por segundo. A 100 ms el último dígito de la cifra no puede cambiar, así que el valor
 * que aparece al detener el cronómetro no coincide con lo que se estaba viendo.
 *
 * 33 ms son 30 Hz, la cadencia habitual de un cronómetro, y sigue siendo tres veces menos
 * trabajo que los 100 Hz que tenían los cronómetros de equilibrio.
 *
 * El tiempo medido no depende de esta frecuencia: al detener se lee el reloj, no el
 * último tic.
 */
export const TIMER_REFRESH_MS = 33;
