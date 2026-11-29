import { Component, OnDestroy, signal, computed } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { IonContent, IonButton } from '@ionic/angular/standalone';
import { AppHeaderComponent } from '../app-header.component';
import { interpolate, LanguageService } from '../language.service';
import { ResetConfirmationComponent } from '../reset-confirmation.component';
import { ResetFlow } from '../reset-flow';
import { ResultsService } from '../results.service';
import { SppbScoring } from '../sppb-scoring';

/**
 * Diez repintados por segundo. La pantalla muestra una décima de segundo, así que un tic
 * más rápido sólo cuesta repintados. El tiempo medido no depende de esta frecuencia: al
 * detener el cronómetro se lee el reloj, no el último tic.
 */
const TIMER_REFRESH_MS = 100;

@Component({
  selector: 'app-speed-test',
  templateUrl: './speed-test.page.html',
  styleUrls: ['./speed-test.page.scss'],
  imports: [
    IonContent, IonButton,
    AppHeaderComponent,
    ResetConfirmationComponent
  ]
})
export class SpeedTestPage implements OnDestroy {

  time = signal(0);
  running = signal(false);
  unableToPerform = signal(false);
  currentTrail = signal<1 | 2>(1);
  secondTrailCompleted = signal(false);

  /** Estado de la confirmación del reinicio, compartido con el resto de pantallas. */
  readonly resetFlow = new ResetFlow(() => this.reset());

  trail1Score = signal<number | null>(null);
  trail2Score = signal<number | null>(null);
  trail1TimeMs = signal<number | null>(null);
  trail2TimeMs = signal<number | null>(null);

  trail1MetersPerSecond = computed(() => {
    const t = this.trail1TimeMs();
    return t ? +(4000 / t).toFixed(2) : null;
  });
  trail2MetersPerSecond = computed(() => {
    const t = this.trail2TimeMs();
    return t ? +(4000 / t).toFixed(2) : null;
  });
  sideBySideScore = signal(0);
  semiTandemScore = signal(0);
  tandemScore = signal(0);
  balanceScore = signal(0);

  private intervalId: ReturnType<typeof setInterval> | undefined;
  private startTime = 0;

  constructor(
    private router: Router,
    private route: ActivatedRoute,
    private sessionResults: ResultsService,
    public language: LanguageService
  ) {
    this.route.queryParamMap.subscribe(params => {
      this.resetSpeedState();

      const sideBySide = Number(params.get('sideBySideScore'));
      const semiTandem = Number(params.get('semiTandemScore'));
      const tandem = Number(params.get('tandemScore'));
      const balance = Number(params.get('balanceScore'));

      this.sideBySideScore.set(Number.isFinite(sideBySide) ? sideBySide : 0);
      this.semiTandemScore.set(Number.isFinite(semiTandem) ? semiTandem : 0);
      this.tandemScore.set(Number.isFinite(tandem) ? tandem : 0);

      const computedBalance = SppbScoring.balanceSectionScore(
        this.sideBySideScore(), this.semiTandemScore(), this.tandemScore()
      );
      this.balanceScore.set(Number.isFinite(balance) ? balance : computedBalance);
    });
  }

  seconds = computed(() => Math.floor(this.time() / 1000));
  displayMilliseconds = computed(() => Math.floor((this.time() % 1000) / 100));
  private readonly currentTrailScore = computed(() =>
    this.currentTrail() === 1 ? this.trail1Score() : this.trail2Score()
  );
  currentTrailCompleted = computed(() => this.currentTrailScore() !== null);

  readonly trialProgress = computed(() =>
    interpolate(this.language.strings().speedTest.trialProgress, { current: this.currentTrail(), total: 2 })
  );

  readonly timerHint = computed(() => {
    const strings = this.language.strings().speedTest;
    if (this.unableToPerform()) return strings.unableState;
    if (this.running()) return strings.runningHint;
    if (this.currentTrailCompleted()) {
      return interpolate(strings.recordedHint, { score: this.language.fraction(this.currentTrailScore(), 4) });
    }
    return strings.readyHint;
  });

  speedSectionScore = computed(() =>
    SppbScoring.speedSectionScore(this.trail1Score() ?? 0, this.trail2Score() ?? 0)
  );

  /**
   * Lo ya medido, en una sola línea: el resultado del recorrido anterior. En el primer
   * recorrido no hay nada medido, así que la línea no existe. El tiempo de un recorrido
   * marcado como «no puede realizarlo» no se inventa: se muestra el valor vacío.
   */
  readonly contextLine = computed(() => {
    if (this.currentTrail() !== 2 || this.trail1Score() === null) {
      return '';
    }

    return interpolate(this.language.strings().speedTest.previousTrial, {
      trail: 1,
      time: this.language.seconds(this.trail1TimeMs()),
      score: this.language.fraction(this.trail1Score(), 4)
    });
  });

  totalScore = computed(() => SppbScoring.totalScore(this.balanceScore(), this.speedSectionScore()));


  start() {
    if (this.secondTrailCompleted() || this.currentTrailCompleted()) {
      return;
    }

    this.time.set(0);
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
    // recortar el tiempo guardado.
    if (this.running()) {
      this.time.set(Date.now() - this.startTime);
    }

    this.running.set(false);
    this.unableToPerform.set(false);

    const currentScore = SppbScoring.speedScore(this.time());

    if (this.currentTrail() === 1) {
      this.trail1Score.set(currentScore);
      this.trail1TimeMs.set(this.time());
      return;
    }

    this.trail2Score.set(currentScore);
    this.trail2TimeMs.set(this.time());
    this.secondTrailCompleted.set(true);
  }

  markUnableToPerform() {
    clearInterval(this.intervalId);
    this.running.set(false);
    this.time.set(0);
    this.unableToPerform.set(true);

    if (this.currentTrail() === 1) {
      this.trail1Score.set(0);
      this.trail1TimeMs.set(0);
    } else {
      this.trail2Score.set(0);
      this.trail2TimeMs.set(0);
      this.secondTrailCompleted.set(true);
    }
  }

  goToNextStage() {
    if (this.currentTrail() === 1) {
      this.time.set(0);
      this.unableToPerform.set(false);
      this.currentTrail.set(2);
      return;
    }

    this.goToChairStandTest();
  }

  resetCurrentTrail() {
    clearInterval(this.intervalId);
    this.time.set(0);
    this.running.set(false);
    this.unableToPerform.set(false);

    if (this.currentTrail() === 1) {
      this.trail1Score.set(null);
      this.trail1TimeMs.set(null);
      return;
    }

    this.trail2Score.set(null);
    this.trail2TimeMs.set(null);
    this.secondTrailCompleted.set(false);
  }

  goToChairStandTest() {
    this.sessionResults.setSpeed({
      bestMetersPerSecond: Math.max(this.trail1MetersPerSecond() ?? 0, this.trail2MetersPerSecond() ?? 0),
      trail1TimeMs: this.trail1TimeMs() ?? 0,
      trail2TimeMs: this.trail2TimeMs() ?? 0,
      trail1Score: this.trail1Score() ?? 0,
      trail2Score: this.trail2Score() ?? 0
    });

    this.router.navigate(['/chair-stand-test'], {
      queryParams: {
        sideBySideScore: this.sideBySideScore(),
        semiTandemScore: this.semiTandemScore(),
        tandemScore: this.tandemScore(),
        trail1Score: this.trail1Score() ?? 0,
        trail2Score: this.trail2Score() ?? 0,
        trail1MetersPerSecond: this.trail1MetersPerSecond() ?? 0,
        trail2MetersPerSecond: this.trail2MetersPerSecond() ?? 0,
        balanceScore: this.balanceScore(),
        speedScore: this.speedSectionScore(),
        totalScore: this.totalScore()
      }
    });
  }

  /**
   * Borra la sesión y vuelve al inicio. Lo llama la confirmación del reinicio
   * (ver `ResetFlow`), nunca un botón por sí mismo.
   */
  reset() {
    clearInterval(this.intervalId);
    this.time.set(0);
    this.running.set(false);
    this.unableToPerform.set(false);
    this.currentTrail.set(1);
    this.secondTrailCompleted.set(false);

    this.trail1Score.set(null);
    this.trail2Score.set(null);
    this.trail1TimeMs.set(null);
    this.trail2TimeMs.set(null);

    this.sideBySideScore.set(0);
    this.semiTandemScore.set(0);
    this.tandemScore.set(0);
    this.balanceScore.set(0);

    this.sessionResults.clear();

    this.router.navigate(['/'], {
      queryParams: { restart: 1 }
    });
  }

  private resetSpeedState() {
    clearInterval(this.intervalId);
    this.time.set(0);
    this.running.set(false);
    this.unableToPerform.set(false);
    this.currentTrail.set(1);
    this.secondTrailCompleted.set(false);
    this.trail1Score.set(null);
    this.trail2Score.set(null);
    this.trail1TimeMs.set(null);
    this.trail2TimeMs.set(null);
  }



  ngOnDestroy() {
    clearInterval(this.intervalId);
  }
}
