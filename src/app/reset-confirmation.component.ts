import { AfterViewInit, Component, ElementRef, input, output, viewChild } from '@angular/core';

/** Los cuatro textos de la confirmación; los define el diccionario de `language.service.ts`. */
export interface ResetConfirmationStrings {
  resetConfirmationTitle: string;
  resetConfirmationMessage: string;
  resetConfirmationCancel: string;
  resetConfirmationConfirm: string;
}

/**
 * Confirmación modal del reinicio del examen.
 *
 * Reemplaza al diálogo de `AlertController`: el `.alert-wrapper` de `ion-alert` nace con
 * `opacity: 0` y sólo lo hace visible la animación de entrada, así que en un equipo con
 * las animaciones desactivadas el usuario ve el fondo y ningún botón. La regla que sale
 * de ese defecto es que **el estado visible es el estado estático**: este modal declara
 * `opacity: 1` en su regla base y no usa ninguna animación de entrada, así que sin
 * animaciones se ve igual de completo y centrado. Tampoco usa superposiciones ni
 * controladores de Ionic: el fondo y el cuadro son dos capas propias de la plantilla.
 *
 * Sólo emite la elección del usuario: la pantalla decide qué hacer con ella. Mientras
 * está abierto, el fondo tapa la página y atrapa el puntero; el teclado queda dentro del
 * cuadro (Tab y Shift+Tab), Escape y el clic en el fondo cancelan, y al cerrar el foco
 * vuelve al elemento que lo tenía antes. El foco arranca en cancelar para que la acción
 * segura sea la más cercana al teclado.
 */
@Component({
  selector: 'app-reset-confirmation',
  host: {
    '(document:keydown)': 'onDocumentKeydown($event)'
  },
  template: `
    <div class="reset-confirmation-backdrop" (click)="onBackdropClick($event)">
      <div
        #dialog
        class="reset-confirmation"
        role="alertdialog"
        aria-modal="true"
        [attr.aria-labelledby]="titleId"
        [attr.aria-describedby]="messageId"
      >
        <h2 class="reset-confirmation-title" [id]="titleId">{{ strings().resetConfirmationTitle }}</h2>
        <p class="reset-confirmation-message" [id]="messageId">{{ strings().resetConfirmationMessage }}</p>

        <div class="reset-confirmation-actions">
          <button
            #cancelButton
            type="button"
            class="reset-confirmation-button reset-confirmation-cancel"
            [attr.aria-label]="strings().resetConfirmationCancel"
            (click)="cancel()"
          >
            {{ strings().resetConfirmationCancel }}
          </button>
          <button
            type="button"
            class="reset-confirmation-button reset-confirmation-confirm"
            [attr.aria-label]="strings().resetConfirmationConfirm"
            (click)="confirm()"
          >
            {{ strings().resetConfirmationConfirm }}
          </button>
        </div>
      </div>
    </div>
  `,
  styles: [`
    /*
     * El host ocupa la ventana completa mientras el modal existe. La posición fija es
     * el estado estático: no depende de ninguna animación ni de ninguna clase que haya
     * que agregar después.
     */
    :host {
      display: block;
      position: fixed;
      inset: 0;
      z-index: 900;
    }

    /* Capa que tapa la página: recibe los clics dirigidos fuera del cuadro. */
    .reset-confirmation-backdrop {
      position: fixed;
      inset: 0;
      z-index: 900;
      display: flex;
      align-items: center;
      justify-content: center;
      padding: 24px;
      background: rgba(0, 0, 0, 0.55);
    }

    /*
     * Cuadro centrado. La opacidad completa en la regla base es obligatoria: si alguien
     * agrega una animación de entrada, su último fotograma tiene que ser exactamente
     * este estado, porque con las animaciones desactivadas esto es lo único que se pinta.
     */
    .reset-confirmation {
      position: relative;
      z-index: 901;
      width: 100%;
      max-width: 420px;
      max-height: 100%;
      overflow-y: auto;
      padding: 20px;
      border: 2px solid var(--ion-color-danger, #c5000f);
      border-radius: 12px;
      background: var(--ion-card-background, var(--ion-background-color, #ffffff));
      color: var(--ion-text-color, #000000);
      box-shadow: 0 12px 32px rgba(0, 0, 0, 0.4);
      opacity: 1;
    }

    .reset-confirmation-title {
      margin: 0 0 8px;
      font-size: 1.05rem;
      font-weight: 700;
      line-height: 1.3;
    }

    .reset-confirmation-message {
      margin: 0 0 16px;
      font-size: 0.95rem;
      line-height: 1.4;
      color: var(--ion-color-medium, #636469);
    }

    .reset-confirmation-actions {
      display: flex;
      flex-wrap: wrap;
      gap: 12px;
    }

    .reset-confirmation-button {
      flex: 1 1 132px;
      min-height: 48px;
      padding: 0 20px;
      font: inherit;
      font-weight: 600;
      border: 2px solid var(--ion-color-medium, #636469);
      border-radius: 8px;
      background: var(--ion-color-light, #f4f5f8);
      color: var(--ion-text-color, #000000);
      cursor: pointer;
    }

    .reset-confirmation-button:focus-visible {
      outline: 3px solid var(--ion-color-primary, #0054e9);
      outline-offset: 2px;
    }

    .reset-confirmation-confirm {
      border-color: var(--ion-color-danger-shade, #ad000d);
      background: var(--ion-color-danger, #c5000f);
      color: var(--ion-color-danger-contrast, #ffffff);
    }
  `]
})
export class ResetConfirmationComponent implements AfterViewInit {
  private static nextId = 0;

  private readonly instanceId = ResetConfirmationComponent.nextId++;

  readonly titleId = `reset-confirmation-title-${this.instanceId}`;
  readonly messageId = `reset-confirmation-message-${this.instanceId}`;

  /** Textos del diccionario; el diccionario ya trae exactamente estas cuatro claves. */
  readonly strings = input.required<ResetConfirmationStrings>();

  /** El usuario eligió reiniciar. */
  readonly confirmed = output<void>();

  /** El usuario eligió cancelar; no cambia nada. */
  readonly cancelled = output<void>();

  private readonly dialog = viewChild.required<ElementRef<HTMLElement>>('dialog');
  private readonly cancelButton = viewChild.required<ElementRef<HTMLButtonElement>>('cancelButton');

  /** Elemento que tenía el foco antes de abrirse el modal; se restaura al cerrar. */
  private previouslyFocused: HTMLElement | null = null;

  ngAfterViewInit(): void {
    this.previouslyFocused = document.activeElement as HTMLElement | null;
    this.cancelButton().nativeElement.focus();
  }

  /** Escape y la trampa de Tab/Shift+Tab: el teclado no sale del cuadro. */
  onDocumentKeydown(event: KeyboardEvent): void {
    if (event.key === 'Escape') {
      event.preventDefault();
      this.cancel();
      return;
    }

    if (event.key !== 'Tab') {
      return;
    }

    const focusable = Array.from(
      this.dialog().nativeElement.querySelectorAll<HTMLElement>('button:not([disabled])')
    );

    if (focusable.length === 0) {
      return;
    }

    const first = focusable[0];
    const last = focusable[focusable.length - 1];
    const active = document.activeElement as HTMLElement | null;
    const insideDialog = active !== null && this.dialog().nativeElement.contains(active);

    if (!insideDialog) {
      event.preventDefault();
      first.focus();
      return;
    }

    if (event.shiftKey && active === first) {
      event.preventDefault();
      last.focus();
      return;
    }

    if (!event.shiftKey && active === last) {
      event.preventDefault();
      first.focus();
    }
  }

  /**
   * Sólo cancela cuando el clic nace en el fondo; un clic dentro del cuadro burbujea
   * hasta aquí y debe ignorarse.
   */
  onBackdropClick(event: MouseEvent): void {
    if (event.target !== event.currentTarget) {
      return;
    }

    this.cancel();
  }

  cancel(): void {
    this.restoreFocus();
    this.cancelled.emit();
  }

  confirm(): void {
    this.restoreFocus();
    this.confirmed.emit();
  }

  private restoreFocus(): void {
    const target = this.previouslyFocused;
    this.previouslyFocused = null;

    if (target !== null && target.isConnected) {
      target.focus();
    }
  }
}
