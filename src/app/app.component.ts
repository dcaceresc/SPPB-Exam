import { Component, inject, signal } from '@angular/core';
import { IonApp, IonRouterOutlet } from '@ionic/angular/standalone';
import { LanguageService } from './language.service';
import { WelcomeModalComponent, type WelcomeClosedEvent } from './welcome-modal.component';
import { WelcomePreferenceService } from './welcome-preference.service';

/**
 * `true` si la confirmación de reinicio ya está montada en la pantalla.
 *
 * Las dos capas son fijas y cada una atrapa el teclado, así que dos cuadros modales a la
 * vez se pelearían por el foco. El aviso de bienvenida es el que cede: si el reinicio ya
 * está abierto espera, y cuando no lo está se monta por debajo de su capa, de modo que
 * nunca puede quedar encima de él.
 */
function resetConfirmationOpen(): boolean {
  return document.querySelector('app-reset-confirmation') !== null;
}

/**
 * Raíz de la aplicación. Además del enrutador, monta el aviso de bienvenida del arranque.
 *
 * El aviso depende de una sola decisión —la preferencia guardada— que el servicio resuelve
 * sin lanzar nunca: si el almacenamiento falla, el aviso se muestra igual y la aplicación
 * arranca igual. Aquí sólo se guarda la preferencia cuando el usuario marcó la casilla y
 * pulsó cerrar; cualquier otra salida del aviso no escribe nada.
 */
@Component({
  selector: 'app-root',
  templateUrl: 'app.component.html',
  imports: [IonApp, IonRouterOutlet, WelcomeModalComponent],
})
export class AppComponent {
  readonly language = inject(LanguageService);

  private readonly welcomePreference = inject(WelcomePreferenceService);

  private readonly welcomeVisibleState = signal(false);

  /** `true` mientras el aviso de bienvenida está en pantalla. */
  readonly welcomeVisible = this.welcomeVisibleState.asReadonly();

  constructor() {
    this.welcomeVisibleState.set(this.welcomePreference.shouldShow() && !resetConfirmationOpen());
  }

  /** Cierra el aviso y, si el usuario lo pidió, guarda que no se vuelva a mostrar. */
  onWelcomeClosed(event: WelcomeClosedEvent): void {
    if (event.dontShowAgain) {
      this.welcomePreference.dismiss();
    }

    this.welcomeVisibleState.set(false);
  }
}
