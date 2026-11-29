/**
 * El ayudante de confirmación es la pieza que impide que el icono de reiniciar borre la
 * sesión con un solo toque. Estas pruebas fijan su contrato: un diálogo con título,
 * mensaje, acción de cancelar y acción destructiva, y un booleano que sólo es `true`
 * para la acción destructiva.
 *
 * No se importa Ionic en tiempo de ejecución: el controlador se sustituye por un doble
 * que registra las opciones y resuelve el rol con el que se cierra el diálogo.
 */
import type { AlertController } from '@ionic/angular/standalone';
import { describe, expect, it, vi } from 'vitest';

import { confirmReset, type ResetConfirmationStrings } from './reset-confirmation';

const STRINGS: ResetConfirmationStrings = {
  title: '¿Reiniciar el examen?',
  message: 'Se borran todos los resultados.',
  cancel: 'Cancelar',
  confirm: 'Reiniciar'
};

interface FakeAlert {
  present: () => Promise<void>;
  onDidDismiss: () => Promise<{ data: undefined; role: string | undefined }>;
}

/**
 * Doble del `AlertController` de Ionic que cierra el diálogo con el rol indicado,
 * simulando la acción que el usuario eligió.
 */
function fakeAlertController(role: string | undefined) {
  const create = vi.fn((options: unknown): Promise<FakeAlert> => {
    void options;
    return Promise.resolve({
      present: () => Promise.resolve(),
      onDidDismiss: () => Promise.resolve({ data: undefined, role })
    });
  });

  return { create } as unknown as AlertController & { create: typeof create };
}

describe('confirmReset', () => {
  it('abre un diálogo con título, mensaje, cancelar y una acción destructiva', async () => {
    const alertController = fakeAlertController('cancel');

    await confirmReset(alertController, STRINGS);

    expect(alertController.create).toHaveBeenCalledTimes(1);

    const options = alertController.create.mock.calls[0][0] as {
      header: string;
      message: string;
      buttons: { text: string; role: string; htmlAttributes?: Record<string, string> }[];
    };

    expect(options.header).toBe(STRINGS.title);
    expect(options.message).toBe(STRINGS.message);
    expect(options.buttons.map(button => button.text)).toEqual([STRINGS.cancel, STRINGS.confirm]);
    expect(options.buttons.map(button => button.role)).toEqual(['cancel', 'destructive']);
    expect(options.buttons[1].htmlAttributes?.['style']).toContain('--ion-color-danger');
  });

  it('resuelve verdadero sólo cuando el usuario elige la acción destructiva', async () => {
    await expect(confirmReset(fakeAlertController('destructive'), STRINGS)).resolves.toBe(true);
  });

  it('resuelve falso cuando el usuario cancela', async () => {
    await expect(confirmReset(fakeAlertController('cancel'), STRINGS)).resolves.toBe(false);
  });

  it('resuelve falso cuando el diálogo se cierra sin elegir una acción', async () => {
    await expect(confirmReset(fakeAlertController(undefined), STRINGS)).resolves.toBe(false);
  });
});
