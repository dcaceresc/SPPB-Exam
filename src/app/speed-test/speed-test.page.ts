import { Component, OnDestroy, signal, computed } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import {
  IonHeader, IonToolbar, IonTitle, IonContent, IonButtons, IonButton, IonIcon,
  IonCard, IonCardContent, IonCardHeader, IonCardTitle,
  IonList, IonItem, IonLabel
} from '@ionic/angular/standalone';
import { addIcons } from 'ionicons';
import { walk, refresh, moon, sunny } from 'ionicons/icons';
import { LanguageSelectorComponent } from '../language-selector/language-selector.component';
import { LanguageService } from '../language.service';
import { ResetConfirmationComponent } from '../reset-confirmation.component';
import { ResultsService } from '../results.service';
import { ThemeService } from '../theme.service';

@Component({
  selector: 'app-speed-test',
  templateUrl: './speed-test.page.html',
  styleUrls: ['./speed-test.page.scss'],
  imports: [
    IonHeader, IonToolbar, IonTitle, IonContent, IonButtons, IonButton, IonIcon,
    IonCard, IonCardContent, IonCardHeader, IonCardTitle,
    IonList, IonItem, IonLabel,
    LanguageSelectorComponent,
    ResetConfirmationComponent
  ]
})
export class SpeedTestPage implements OnDestroy {

  time = signal(0);
  running = signal(false);
  unableToPerform = signal(false);
  currentTrail = signal<1 | 2>(1);
  secondTrailCompleted = signal(false);
  resetConfirmationVisible = signal(false);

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

  private intervalId: any;
  private startTime = 0;

  constructor(
    private router: Router,
    private route: ActivatedRoute,
    private sessionResults: ResultsService,
    public theme: ThemeService,
    public language: LanguageService
  ) {
    addIcons({ walk, refresh, moon, sunny });

    this.route.queryParamMap.subscribe(params => {
      this.resetSpeedState();

      const sideBySide = Number(params.get('sideBySideScore'));
      const semiTandem = Number(params.get('semiTandemScore'));
      const tandem = Number(params.get('tandemScore'));
      const balance = Number(params.get('balanceScore'));

      this.sideBySideScore.set(Number.isFinite(sideBySide) ? sideBySide : 0);
      this.semiTandemScore.set(Number.isFinite(semiTandem) ? semiTandem : 0);
      this.tandemScore.set(Number.isFinite(tandem) ? tandem : 0);

      const computedBalance = this.sideBySideScore() + this.semiTandemScore() + this.tandemScore();
      this.balanceScore.set(Number.isFinite(balance) ? balance : computedBalance);
    });
  }

  seconds = computed(() => Math.floor(this.time() / 1000));
  displayMilliseconds = computed(() => Math.floor((this.time() % 1000) / 100));
  currentTrailCompleted = computed(() => {
    return this.currentTrail() === 1 ? this.trail1Score() !== null : this.trail2Score() !== null;
  });

  speedSectionScore = computed(() => {
    return Math.max(this.trail1Score() ?? 0, this.trail2Score() ?? 0);
  });

  totalScore = computed(() => {
    return this.balanceScore() + this.speedSectionScore();
  });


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
    }, 30);
  }

  stop() {
    clearInterval(this.intervalId);
    this.running.set(false);
    this.unableToPerform.set(false);

    const currentScore = this.getScoreForTime(this.time());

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

  private getScoreForTime(timeMs: number): number {
    if (timeMs < 4820) return 4;
    if (timeMs <= 6200) return 3;
    if (timeMs <= 8700) return 2;
    return 1;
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
