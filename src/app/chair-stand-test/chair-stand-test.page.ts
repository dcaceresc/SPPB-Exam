import { Component, OnDestroy, computed, signal } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { IonContent, IonButton, IonBadge } from '@ionic/angular/standalone';
import { AppHeaderComponent } from '../app-header.component';
import { interpolate, LanguageService } from '../language.service';
import { ResetConfirmationComponent } from '../reset-confirmation.component';
import { ResetFlow } from '../reset-flow';
import { ResultsService } from '../results.service';
import { SppbScoring } from '../sppb-scoring';

/**
 * Diez repintados por segundo. La cifra conserva sus dos decimales y el tiempo medido no
 * depende de esta frecuencia: al detener el cronómetro se lee el reloj, no el último tic.
 */
const TIMER_REFRESH_MS = 100;

function parseRouteScore(value: string | null): number | null {
  if (!value?.trim()) return null;
  const score = Number(value);
  return Number.isFinite(score) ? score : null;
}

@Component({
  selector: 'app-chair-stand-test',
  templateUrl: './chair-stand-test.page.html',
  styleUrls: ['./chair-stand-test.page.scss'],
  imports: [
    IonContent,
    IonButton,
    IonBadge,
    AppHeaderComponent,
    ResetConfirmationComponent
  ]
})
export class ChairStandTestPage implements OnDestroy {
  time = signal(0);
  running = signal(false);
  finished = signal(false);
  unableToPerform = signal(false);

  /** Estado de la confirmación del reinicio, compartido con el resto de pantallas. */
  readonly resetFlow = new ResetFlow(() => this.reset());

  sideBySideScore = signal(0);
  semiTandemScore = signal(0);
  tandemScore = signal(0);
  trail1Score = signal(0);
  trail2Score = signal(0);
  trail1MetersPerSecond = signal(0);
  trail2MetersPerSecond = signal(0);
  private readonly routeBalanceScore = signal<number | null>(null);
  private readonly routeSpeedScore = signal<number | null>(null);
  private readonly routeTrialScore = signal<number | null>(null);
  private readonly routeSubtotal = signal<number | null>(null);
  private intervalId: ReturnType<typeof setInterval> | undefined;
  private startTime = 0;

  constructor(
    private router: Router,
    private route: ActivatedRoute,
    private sessionResults: ResultsService,
    public language: LanguageService
  ) {
    this.route.queryParamMap.subscribe(params => {
      this.resetInternalState();

      const sideBySide = parseRouteScore(params.get('sideBySideScore'));
      const semiTandem = parseRouteScore(params.get('semiTandemScore'));
      const tandem = parseRouteScore(params.get('tandemScore'));
      const trail1 = parseRouteScore(params.get('trail1Score'));
      const trail2 = parseRouteScore(params.get('trail2Score'));

      this.sideBySideScore.set(sideBySide ?? 0);
      this.semiTandemScore.set(semiTandem ?? 0);
      this.tandemScore.set(tandem ?? 0);
      this.trail1Score.set(trail1 ?? 0);
      this.trail2Score.set(trail2 ?? 0);

      const t1ms = Number(params.get('trail1MetersPerSecond'));
      const t2ms = Number(params.get('trail2MetersPerSecond'));
      this.trail1MetersPerSecond.set(Number.isFinite(t1ms) ? t1ms : 0);
      this.trail2MetersPerSecond.set(Number.isFinite(t2ms) ? t2ms : 0);

      const stanceScore = sideBySide === null && semiTandem === null && tandem === null
        ? null
        : SppbScoring.balanceSectionScore(sideBySide ?? 0, semiTandem ?? 0, tandem ?? 0);
      const trialScore = trail1 === null && trail2 === null
        ? null
        : SppbScoring.speedSectionScore(trail1 ?? 0, trail2 ?? 0);

      this.routeBalanceScore.set(parseRouteScore(params.get('balanceScore')) ?? stanceScore);
      this.routeSpeedScore.set(parseRouteScore(params.get('speedScore')));
      this.routeTrialScore.set(trialScore);
      this.routeSubtotal.set(parseRouteScore(params.get('totalScore')));
    });
  }

  private readonly previousTotalScore = computed(() => {
    const recordedBalance = this.sessionResults.balanceScore();
    const recordedSpeed = this.sessionResults.speedScore();
    if (recordedBalance !== null && recordedSpeed !== null) {
      return SppbScoring.totalScore(recordedBalance, recordedSpeed);
    }

    const subtotal = this.routeSubtotal();
    if (subtotal !== null) return subtotal;

    const balance = this.routeBalanceScore() ?? recordedBalance;
    const speed = this.routeSpeedScore() ?? this.routeTrialScore() ?? recordedSpeed;
    return balance === null || speed === null ? null : SppbScoring.totalScore(balance, speed);
  });

  seconds = computed(() => Math.floor(this.time() / 1000));
  centiseconds = computed(() => Math.floor((this.time() % 1000) / 10));
  displayCentiseconds = computed(() => this.centiseconds().toString().padStart(2, '0'));

  chairStandScore = computed(() => {
    if (!this.finished()) return null;
    if (this.unableToPerform()) return 0;
    return SppbScoring.chairStandScore(this.time());
  });

  finalTotalScore = computed(() => {
    const previousTotal = this.previousTotalScore();
    const chairStand = this.chairStandScore();
    return previousTotal === null || chairStand === null ? null : SppbScoring.totalScore(previousTotal, chairStand);
  });

  /**
   * Lo ya medido, en una sola línea: el puntaje de la prueba de velocidad, que es la que
   * se acaba de terminar. La guía oculta el resto de los recorridos a propósito.
   */
  readonly previousTestLine = computed(() => {
    const recordedSpeed = this.sessionResults.speedScore();
    const speed = this.sessionResults.balanceScore() !== null && recordedSpeed !== null
      ? recordedSpeed
      : this.routeSpeedScore() ?? recordedSpeed ?? this.routeTrialScore();
    return speed === null ? '' : interpolate(this.language.strings().chairStandTest.previousTest, {
      score: this.language.fraction(speed, 4)
    });
  });

  scoreLabel = computed(() => {
    const score = this.chairStandScore();
    if (score === null) return '';
    if (score === 4) return this.language.strings().chairStandTest.scoreRanges.excellent;
    if (score === 3) return this.language.strings().chairStandTest.scoreRanges.good;
    if (score === 2) return this.language.strings().chairStandTest.scoreRanges.fair;
    if (score === 1) return this.language.strings().chairStandTest.scoreRanges.poor;
    return this.language.strings().chairStandTest.scoreRanges.unable;
  });

  scoreColor = computed(() => {
    const score = this.chairStandScore();
    if (score === 4) return 'success';
    if (score === 3) return 'primary';
    if (score === 2) return 'warning';
    if (score === 1) return 'danger';
    if (score === 0) return 'medium';
    return 'medium';
  });

  start() {
    this.time.set(0);
    this.finished.set(false);
    this.unableToPerform.set(false);
    this.running.set(true);

    this.startTime = Date.now();
    this.intervalId = setInterval(() => {
      this.time.set(Date.now() - this.startTime);
    }, TIMER_REFRESH_MS);
  }

  stop() {
    clearInterval(this.intervalId);

    // Lo medido es el reloj real, no el último tic: la frecuencia del repintado no puede
    // recortar el tiempo guardado ni el puntaje que se deduce de él.
    if (this.running()) {
      this.time.set(Date.now() - this.startTime);
    }

    this.running.set(false);
    this.finished.set(true);
    this.unableToPerform.set(false);
  }

  markUnableToPerform() {
    clearInterval(this.intervalId);
    this.running.set(false);
    this.time.set(0);
    this.finished.set(true);
    this.unableToPerform.set(true);
  }

  continueToFinalResults() {
    this.goToFinalResults(this.chairStandScore() ?? 0);
  }

  resetCurrentSection() {
    this.resetInternalState();
  }

  goToFinalResults(chairStandScore: number) {
    this.sessionResults.setChairStand({
      timeMs: this.time(),
      score: chairStandScore,
      unableToPerform: this.unableToPerform()
    });

    this.router.navigate(['/final-results'], {
      queryParams: {
        sideBySideScore: this.sideBySideScore(),
        semiTandemScore: this.semiTandemScore(),
        tandemScore: this.tandemScore(),
        trail1Score: this.trail1Score(),
        trail2Score: this.trail2Score(),
        trail1MetersPerSecond: this.trail1MetersPerSecond(),
        trail2MetersPerSecond: this.trail2MetersPerSecond(),
        chairStandScore
      }
    });
  }

  /**
   * Borra la sesión y vuelve al inicio. Lo llama la confirmación del reinicio
   * (ver `ResetFlow`), nunca un botón por sí mismo.
   */
  reset() {
    this.resetInternalState();

    this.sideBySideScore.set(0);
    this.semiTandemScore.set(0);
    this.tandemScore.set(0);
    this.trail1Score.set(0);
    this.trail2Score.set(0);
    this.trail1MetersPerSecond.set(0);
    this.trail2MetersPerSecond.set(0);
    this.routeBalanceScore.set(null);
    this.routeSpeedScore.set(null);
    this.routeTrialScore.set(null);
    this.routeSubtotal.set(null);

    this.sessionResults.clear();

    this.router.navigate(['/'], {
      queryParams: { restart: 1 }
    });
  }

  private resetInternalState() {
    clearInterval(this.intervalId);
    this.time.set(0);
    this.running.set(false);
    this.finished.set(false);
    this.unableToPerform.set(false);
  }

  ngOnDestroy() {
    clearInterval(this.intervalId);
  }
}
