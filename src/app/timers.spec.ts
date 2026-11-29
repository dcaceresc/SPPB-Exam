/**
 * Los cinco cronómetros muestran centésimos, así que la cadencia de repintado es parte de
 * la corrección de la pantalla y no una cifra de rendimiento libre.
 *
 * Con un repintado de 100 ms sólo se pueden pintar múltiplos de 0,10: el último dígito
 * nunca cambia y al detener el cronómetro aparece un valor que jamás se mostró. Por encima
 * de 50 ms (menos de 20 repintados por segundo) eso vuelve a ocurrir.
 */
import { describe, expect, it } from 'vitest';

import { TIMER_REFRESH_MS } from './timers';

describe('TIMER_REFRESH_MS', () => {
  it('repinta más rápido que 50 ms para poder pintar centésimos', () => {
    expect(
      TIMER_REFRESH_MS,
      'TIMER_REFRESH_MS debe ser menor que 50 ms: por encima de ese valor el cronómetro ' +
        'no puede pintar centésimos y el valor que aparece al detener no coincide con lo ' +
        'que se estaba viendo.'
    ).toBeLessThan(50);
  });
});
