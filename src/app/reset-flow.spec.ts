/**
 * El reinicio del examen pide confirmación explícita. Las cuatro pantallas tenían cada
 * una su propia señal de visibilidad y sus propios tres manejadores, y el nombre ya
 * había divergido: equilibrio hablaba de `Restart` y el resto de `Reset`.
 *
 * Estas pruebas fijan la pieza compartida: nace cerrada, pedir el reinicio abre la
 * confirmación sin borrar nada, cancelar cierra sin tocar la sesión y sólo confirmar
 * ejecuta el reinicio de la pantalla, una vez por confirmación.
 */
import { describe, expect, it, vi } from 'vitest';

import { ResetFlow } from './reset-flow';

describe('ResetFlow', () => {
  it('nace con la confirmación cerrada', () => {
    const flow = new ResetFlow(() => undefined);

    expect(flow.confirmationVisible()).toBe(false);
  });

  it('abre la confirmación al pedir el reinicio y no reinicia nada', () => {
    const reset = vi.fn();
    const flow = new ResetFlow(reset);

    flow.requestReset();

    expect(flow.confirmationVisible()).toBe(true);
    expect(reset).not.toHaveBeenCalled();
  });

  it('cancela cerrando la confirmación sin reiniciar', () => {
    const reset = vi.fn();
    const flow = new ResetFlow(reset);

    flow.requestReset();
    flow.cancelReset();

    expect(flow.confirmationVisible()).toBe(false);
    expect(reset).not.toHaveBeenCalled();
  });

  it('confirma cerrando la confirmación y reiniciando una sola vez', () => {
    const reset = vi.fn();
    const flow = new ResetFlow(reset);

    flow.requestReset();
    flow.confirmReset();

    expect(flow.confirmationVisible()).toBe(false);
    expect(reset).toHaveBeenCalledTimes(1);

    // Volver a pedir y cancelar no repite el reinicio ya confirmado.
    flow.requestReset();
    flow.cancelReset();

    expect(reset).toHaveBeenCalledTimes(1);
  });
});
