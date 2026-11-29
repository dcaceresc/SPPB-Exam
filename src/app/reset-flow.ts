import { Signal, signal } from '@angular/core';

/**
 * Estado de la confirmación del reinicio, compartido por las cuatro pantallas.
 *
 * Cada pantalla declaraba su propia señal de visibilidad y sus tres manejadores, y el
 * nombre ya había divergido: equilibrio hablaba de `Restart` y el resto de `Reset`. Aquí
 * vive una sola implementación con un solo nombre; la pantalla sólo aporta lo que hace su
 * reinicio cuando el usuario confirma.
 *
 * El flujo es el de la confirmación, no el de la sesión: por sí mismo no borra nada, así
 * que cancelar nunca puede destruir resultados.
 */
export class ResetFlow {
  private readonly visible = signal(false);

  /** `true` mientras la confirmación está abierta. */
  readonly confirmationVisible: Signal<boolean> = this.visible.asReadonly();

  /** `onConfirmed` es el reinicio de la pantalla; sólo se invoca al confirmar. */
  constructor(private readonly onConfirmed: () => void) {}

  /** Pide confirmación antes de borrar la sesión; no toca ningún resultado. */
  requestReset(): void {
    this.visible.set(true);
  }

  /** Cancelar cierra la confirmación y no toca ningún resultado. */
  cancelReset(): void {
    this.visible.set(false);
  }

  /** Sólo la confirmación explícita cierra la confirmación y borra la sesión. */
  confirmReset(): void {
    this.visible.set(false);
    this.onConfirmed();
  }
}
