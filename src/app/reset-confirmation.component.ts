import { AfterViewInit, Component, ElementRef, input, output, viewChild } from '@angular/core';

/** Los cuatro textos de la confirmación; los define el diccionario de `language.service.ts`. */
export interface ResetConfirmationStrings {
  resetConfirmationTitle: string;
  resetConfirmationMessage: string;
  resetConfirmationCancel: string;
  resetConfirmationConfirm: string;
}

/**
 * Confirmación en página del reinicio del examen.
 *
 * Reemplaza al diálogo de `AlertController`: el `.alert-wrapper` de `ion-alert` nace con
 * `opacity: 0` y sólo lo hace visible la animación de entrada, así que en un equipo con
 * las animaciones desactivadas el usuario ve el fondo y ningún botón. Este bloque no usa
 * superposiciones, ni controladores de Ionic, ni animación alguna, y por eso se ve y se
 * puede usar siempre.
 *
 * Sólo emite la elección del usuario: la pantalla decide qué hacer con ella. El foco
 * arranca en cancelar para que la acción segura sea la más cercana al teclado.
 */
@Component({
  selector: 'app-reset-confirmation',
  template: `
    <div
      class="reset-confirmation"
      role="alertdialog"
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
  `,
  styles: [`
    :host {
      display: block;
    }

    .reset-confirmation {
      margin: 16px 12px 0;
      padding: 16px;
      border: 2px solid var(--ion-color-danger, #c5000f);
      border-radius: 12px;
      background: var(--ion-card-background, var(--ion-background-color, #ffffff));
      color: var(--ion-text-color, #000000);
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
      color: var(--ion-color-medium, #92949c);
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
      border: 2px solid var(--ion-color-medium, #92949c);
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

  private readonly cancelButton = viewChild.required<ElementRef<HTMLButtonElement>>('cancelButton');

  ngAfterViewInit(): void {
    this.cancelButton().nativeElement.focus();
  }

  cancel(): void {
    this.cancelled.emit();
  }

  confirm(): void {
    this.confirmed.emit();
  }
}
