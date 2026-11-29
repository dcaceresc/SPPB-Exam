import { Component, computed } from '@angular/core';
import { Router } from '@angular/router';
import {
  IonContent,
  IonButton,
  IonCard,
  IonCardHeader,
  IonCardTitle,
  IonCardContent,
  IonList,
  IonItem,
  IonLabel
} from '@ionic/angular/standalone';
import { AppHeaderComponent } from '../app-header.component';
import { LanguageService } from '../language.service';
import { ResetConfirmationComponent } from '../reset-confirmation.component';
import { ResetFlow } from '../reset-flow';
import { ResultsService } from '../results.service';

@Component({
  selector: 'app-final-results',
  templateUrl: './final-results.page.html',
  styleUrls: ['./final-results.page.scss'],
  imports: [
    IonContent,
    IonButton,
    IonCard,
    IonCardHeader,
    IonCardTitle,
    IonCardContent,
    IonList,
    IonItem,
    IonLabel,
    AppHeaderComponent,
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

  /** Estado de la confirmación del reinicio, compartido con el resto de pantallas. */
  readonly resetFlow = new ResetFlow(() => this.reset());

  constructor(
    private router: Router,
    private sessionResults: ResultsService,
    public language: LanguageService
  ) {}

  /** Salida del estado sin datos: vuelve al inicio sin resultados que conservar. */
  goToStart() {
    void this.router.navigate(['/']);
  }

  /**
   * Borra la sesión y vuelve al inicio. Lo llama la confirmación del reinicio
   * (ver `ResetFlow`), nunca un botón por sí mismo.
   */
  reset() {
    this.sessionResults.clear();

    void this.router.navigate(['/'], {
      queryParams: { restart: 1 },
      replaceUrl: true
    });
  }
}
