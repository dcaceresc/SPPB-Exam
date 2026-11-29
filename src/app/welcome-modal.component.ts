import { AfterViewInit, Component, ElementRef, input, output, viewChild } from '@angular/core';

import { openExternalLink, SUPPORT_LINKS } from './support-links';

/** Los textos del aviso; los define la sección `welcome` del diccionario. */
export interface WelcomeStrings {
  title: string;
  purpose: string;
  privacy: string;
  supportOptional: string;
  supportKoFi: string;
  supportPaypal: string;
  dontShowAgain: string;
  close: string;
}

/** Lo que emite el aviso al cerrarse, con la intención que el usuario expresó. */
export interface WelcomeClosedEvent {
  /** `true` sólo cuando marcó la casilla y pulsó cerrar. */
  dontShowAgain: boolean;
}

/**
 * Aviso que explica qué es la aplicación al arrancar y ofrece apoyar el proyecto.
 *
 * Sigue el patrón del modal de reinicio, y por la misma razón: `ion-alert` y `ion-modal`
 * nacen con `opacity: 0` y sólo los hace visibles la animación de entrada, así que en un
 * equipo con las animaciones desactivadas el usuario ve el fondo y ningún botón. La regla
 * que sale de ese defecto es que **el estado visible es el estado estático**: el cuadro
 * declara `opacity: 1` en su regla base y no usa ninguna animación de entrada.
 *
 * La capa queda por debajo de la confirmación de reinicio (`z-index` 800 frente a 900) y
 * `AppComponent` no lo monta si esa confirmación ya está abierta: dos cuadros modales a la
 * vez se pelearían por el foco y por el teclado.
 *
 * Las dos únicas salidas son la casilla y el botón de cerrar, más Escape y el clic en el
 * fondo. Sólo el botón de cerrar puede pedir que no se vuelva a mostrar: el gesto que
 * silencia el aviso para siempre es marcar la casilla **y** pulsar cerrar, así que Escape
 * y el fondo cierran sin guardar nada aunque la casilla esté marcada.
 *
 * El foco arranca en cerrar y no se escapa del cuadro: Tab y Shift+Tab recorren los dos
 * enlaces, la casilla y el botón, y al cerrar el foco vuelve al elemento que lo tenía
 * antes. Los enlaces externos salen al navegador del sistema y nunca se abren dentro del
 * WebView de la aplicación.
 */
@Component({
  selector: 'app-welcome-modal',
  host: {
    '(document:keydown)': 'onDocumentKeydown($event)'
  },
  template: `
    <div class="welcome-backdrop" (click)="onBackdropClick($event)">
      <div
        #dialog
        class="welcome-modal"
        role="dialog"
        aria-modal="true"
        [attr.aria-labelledby]="titleId"
        [attr.aria-describedby]="descriptionId"
      >
        <h2 class="welcome-title" [id]="titleId">{{ strings().title }}</h2>
        <p class="welcome-text" [id]="purposeId">{{ strings().purpose }}</p>
        <p class="welcome-text" [id]="privacyId">{{ strings().privacy }}</p>

        <div class="welcome-support">
          <p class="welcome-support-hint">{{ strings().supportOptional }}</p>
          <div class="welcome-support-actions">
            <button
              type="button"
              class="welcome-button welcome-button-primary"
              [attr.aria-label]="strings().supportKoFi"
              (click)="openSupport(supportLinks.koFi)"
            >
              {{ strings().supportKoFi }}
            </button>
            @if (supportLinks.paypal) {
              <button
                type="button"
                class="welcome-button"
                [attr.aria-label]="strings().supportPaypal"
                (click)="openSupport(supportLinks.paypal)"
              >
                {{ strings().supportPaypal }}
              </button>
            }
          </div>
        </div>

        <label class="welcome-checkbox">
          <input #dontShowAgainInput type="checkbox" />
          <span>{{ strings().dontShowAgain }}</span>
        </label>

        <button
          #closeButton
          type="button"
          class="welcome-button welcome-close"
          [attr.aria-label]="strings().close"
          (click)="close()"
        >
          {{ strings().close }}
        </button>
      </div>
    </div>
  `,
  styleUrl: './welcome-modal.component.scss'
})
export class WelcomeModalComponent implements AfterViewInit {
  private static nextId = 0;

  private readonly instanceId = WelcomeModalComponent.nextId++;

  readonly titleId = `welcome-title-${this.instanceId}`;
  readonly purposeId = `welcome-purpose-${this.instanceId}`;
  readonly privacyId = `welcome-privacy-${this.instanceId}`;

  /** Los dos párrafos descriptivos describen el diálogo para un lector de pantalla. */
  readonly descriptionId = `${this.purposeId} ${this.privacyId}`;

  /** Textos del diccionario; el diccionario trae exactamente estas claves. */
  readonly strings = input.required<WelcomeStrings>();

  /** El aviso se cerró; `dontShowAgain` dice si hay que guardar la preferencia. */
  readonly closed = output<WelcomeClosedEvent>();

  /** Enlaces de apoyo, en una sola constante provisional. */
  readonly supportLinks = SUPPORT_LINKS;

  private readonly dialog = viewChild.required<ElementRef<HTMLElement>>('dialog');
  private readonly closeButton = viewChild.required<ElementRef<HTMLButtonElement>>('closeButton');
  private readonly dontShowAgainInput = viewChild.required<ElementRef<HTMLInputElement>>('dontShowAgainInput');

  /** Elemento que tenía el foco antes de abrirse el aviso; se restaura al cerrar. */
  private previouslyFocused: HTMLElement | null = null;

  ngAfterViewInit(): void {
    this.previouslyFocused = document.activeElement as HTMLElement | null;
    this.closeButton().nativeElement.focus();
  }

  /** Escape y la trampa de Tab/Shift+Tab: el teclado no sale del cuadro. */
  onDocumentKeydown(event: KeyboardEvent): void {
    if (event.key === 'Escape') {
      event.preventDefault();
      this.emitClosed(false);
      return;
    }

    if (event.key !== 'Tab') {
      return;
    }

    const focusable = Array.from(
      this.dialog().nativeElement.querySelectorAll<HTMLElement>('button:not([disabled]), input:not([disabled])')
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
   * Sólo cierra cuando el clic nace en el fondo; un clic dentro del cuadro burbujea hasta
   * aquí y debe ignorarse. Como Escape, cierra sin guardar la preferencia.
   */
  onBackdropClick(event: MouseEvent): void {
    if (event.target !== event.currentTarget) {
      return;
    }

    this.emitClosed(false);
  }

  /** El gesto que silencia el aviso: cerrar con la casilla marcada. */
  close(): void {
    this.emitClosed(this.dontShowAgainInput().nativeElement.checked);
  }

  /** Abre un enlace de apoyo fuera de la aplicación. */
  openSupport(url: string): void {
    openExternalLink(url);
  }

  private emitClosed(dontShowAgain: boolean): void {
    this.restoreFocus();
    this.closed.emit({ dontShowAgain });
  }

  private restoreFocus(): void {
    const target = this.previouslyFocused;
    this.previouslyFocused = null;

    if (target !== null && target.isConnected) {
      target.focus();
    }
  }
}
