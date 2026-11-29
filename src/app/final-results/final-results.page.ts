import { Component, computed, signal } from '@angular/core';
import { Router } from '@angular/router';
import {
  IonHeader,
  IonToolbar,
  IonTitle,
  IonContent,
  IonButtons,
  IonButton,
  IonIcon,
  IonCard,
  IonCardHeader,
  IonCardTitle,
  IonCardContent,
  IonList,
  IonItem,
  IonLabel
} from '@ionic/angular/standalone';
import { addIcons } from 'ionicons';
import { refresh, moon, sunny } from 'ionicons/icons';
import { LanguageSelectorComponent } from '../language-selector/language-selector.component';
import { LanguageService } from '../language.service';
import { ResetConfirmationComponent } from '../reset-confirmation.component';
import { ResultsService } from '../results.service';
import { ThemeService } from '../theme.service';

@Component({
  selector: 'app-final-results',
  templateUrl: './final-results.page.html',
  styleUrls: ['./final-results.page.scss'],
  imports: [
    IonHeader,
    IonToolbar,
    IonTitle,
    IonContent,
    IonButtons,
    IonButton,
    IonIcon,
    IonCard,
    IonCardHeader,
    IonCardTitle,
    IonCardContent,
    IonList,
    IonItem,
    IonLabel,
    LanguageSelectorComponent,
    ResetConfirmationComponent
  ]
})
export class FinalResultsPage {
  /**
   * La pantalla lee la sesión en curso, no la URL: un enlace directo, una recarga o el
   * cierre del proceso dejan la sesión vacía y la pantalla muestra el estado sin datos
   * en lugar de un `0 / 12` inventado.
   */
  readonly hasCompleteResults = computed(() => this.sessionResults.isComplete());
  readonly balanceScore = computed(() => this.sessionResults.balanceScore());
  readonly sideBySideScore = computed(() => this.sessionResults.balance()?.sideBySide ?? null);
  readonly semiTandemScore = computed(() => this.sessionResults.balance()?.semiTandem ?? null);
  readonly tandemScore = computed(() => this.sessionResults.balance()?.tandem ?? null);
  readonly trail1Score = computed(() => this.sessionResults.speed()?.trail1Score ?? null);
  readonly trail2Score = computed(() => this.sessionResults.speed()?.trail2Score ?? null);
  readonly bestMetersPerSecond = computed(() => this.sessionResults.speed()?.bestMetersPerSecond ?? null);
  readonly speedScore = computed(() => this.sessionResults.speedScore());
  readonly chairStandScore = computed(() => this.sessionResults.chairStandScore());
  readonly unableToPerform = computed(() => this.sessionResults.unableToPerform());
  readonly finalTotalScore = computed(() => this.sessionResults.totalScore());

  readonly resetConfirmationVisible = signal(false);

  constructor(
    private router: Router,
    private sessionResults: ResultsService,
    public theme: ThemeService,
    public language: LanguageService
  ) {
    addIcons({ refresh, moon, sunny });
  }

  /** Salida del estado sin datos: vuelve al inicio sin resultados que conservar. */
  goToStart() {
    void this.router.navigate(['/']);
  }

  /**
   * Pide confirmación antes de borrar la sesión. La confirmación es un modal propio
   * (ver `ResetConfirmationComponent`) sin la maquinaria de overlays de Ionic: el
   * cuadro nace visible, así que se ve y se puede usar con las animaciones desactivadas.
   */
  requestReset(): void {
    this.resetConfirmationVisible.set(true);
  }

  /** Cancelar cierra la confirmación y no toca ningún resultado. */
  cancelReset(): void {
    this.resetConfirmationVisible.set(false);
  }

  /** Sólo la confirmación explícita borra la sesión. */
  confirmReset(): void {
    this.resetConfirmationVisible.set(false);
    this.reset();
  }

  reset() {
    this.sessionResults.clear();

    void this.router.navigate(['/'], {
      queryParams: { restart: 1 },
      replaceUrl: true
    });
  }
}
