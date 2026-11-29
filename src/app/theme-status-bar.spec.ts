import { describe, expect, it } from 'vitest';
import { Style } from '@capacitor/status-bar';
import { statusBarStyleFor } from './theme.service';

/**
 * Capacitor nombra los estilos por el color del texto, no por el del fondo:
 * `Style.Dark` es texto oscuro para fondos claros y `Style.Light` es texto claro
 * para fondos oscuros. Invertirlos deja la barra de estado con el contraste
 * cambiado en los dos temas, y ninguna otra prueba lo detectaría.
 */
describe('statusBarStyleFor', () => {
  it('pide texto oscuro cuando el tema es claro', () => {
    expect(statusBarStyleFor(false)).toBe(Style.Dark);
  });

  it('pide texto claro cuando el tema es oscuro', () => {
    expect(statusBarStyleFor(true)).toBe(Style.Light);
  });
});
