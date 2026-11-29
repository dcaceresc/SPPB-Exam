import { Component, OnDestroy, signal, computed, Output, EventEmitter } from '@angular/core';
import { IonCard, IonCardContent, IonCardHeader, IonCardTitle, IonButton, IonProgressBar } from '@ionic/angular/standalone';
import { LanguageService } from '../../language.service';

/** Qué hacer al detener el cronómetro de pies juntos. */
export type SideBySideStopOutcome = 'ignore' | 'unable' | 'advance';

/** Un toque por debajo de este tiempo es accidental y no debe tener efecto. */
export const SIDE_BY_SIDE_ACCIDENTAL_MS = 1000;

/** Tiempo que la prueba mantiene la postura; al alcanzarlo avanza a semi-tándem. */
export const SIDE_BY_SIDE_FULL_MS = 10000;

/**
 * Decisión pura al detener la prueba de pies juntos:
 * - menos de un segundo: toque accidental, no avanza ni salta a ninguna prueba;
 * - de un segundo a menos de diez: «no puede realizarlo» y salta a velocidad;
 * - diez segundos o más: avanza a semi-tándem.
 */
export function sideBySideStopOutcome(elapsedMs: number): SideBySideStopOutcome {
  if (elapsedMs < SIDE_BY_SIDE_ACCIDENTAL_MS) {
    return 'ignore';
  }

  return elapsedMs < SIDE_BY_SIDE_FULL_MS ? 'unable' : 'advance';
}

@Component({
  selector: 'app-side-by-side',
  templateUrl: './side-by-side.component.html',
  styleUrls: ['./side-by-side.component.scss'],
  imports: [
    IonCard,
    IonCardHeader,
    IonCardTitle,
    IonCardContent,
    IonButton,
    IonProgressBar
  ]
})
export class SideBySideComponent implements OnDestroy {

  // 🔥 estado
  time = signal(0); // ms
  running = signal(false);
  completed = signal(false);
  unable = signal(false);

  @Output() nextStep = new EventEmitter<number>();
  @Output() skipToSpeedTest = new EventEmitter<void>();

  private intervalId: any;

  constructor(public language: LanguageService) {}

  // ⏱️ derivados
  seconds = computed(() => Math.floor(this.time() / 1000));
  milliseconds = computed(() => this.time() % 1000);

  displayMilliseconds = computed(() => Math.floor(this.milliseconds() / 100));
  progress = computed(() => this.time() / SIDE_BY_SIDE_FULL_MS);

  buttonText = computed(() => this.running() ? this.language.strings().common.stop : this.language.strings().common.start);
  buttonColor = computed(() => this.running() ? 'danger' : 'success');

  toggleTimer() {
    if (this.running()) {
      this.stopTimer();

      // ⛔ un toque por debajo de un segundo no avanza ni salta: se descarta
      if (sideBySideStopOutcome(this.time()) === 'ignore') {
        this.time.set(0);
        this.completed.set(false);
        this.unable.set(false);
        return;
      }

      this.completed.set(true);
    } else {
      this.startTimer();
    }
  }

  cannotPerform() {
    this.stopTimer();
    this.time.set(0);
    this.unable.set(true);
    this.completed.set(true);
  }

  goNext() {
    const outcome: SideBySideStopOutcome = this.unable() ? 'unable' : sideBySideStopOutcome(this.time());

    if (outcome === 'ignore') {
      return;
    }

    this.nextStep.emit(outcome === 'advance' ? 1 : 0);

    if (outcome === 'unable') {
      this.skipToSpeedTest.emit();
    }
  }

  resetCurrentAttempt() {
    this.stopTimer();
    this.time.set(0);
    this.completed.set(false);
    this.unable.set(false);
  }

  startTimer() {
    this.completed.set(false);
    this.unable.set(false);
    this.running.set(true);

    const start = Date.now() - this.time();

    this.intervalId = setInterval(() => {
      const current = Date.now() - start;

      // ⛔ cortar en 10 segundos
      if (current >= SIDE_BY_SIDE_FULL_MS) {
        this.time.set(SIDE_BY_SIDE_FULL_MS);
        this.stopTimer();
        this.completed.set(true);
        return;
      }

      this.time.set(current);
    }, 10);
  }

  stopTimer() {
    this.running.set(false);
    clearInterval(this.intervalId);
  }

  ngOnDestroy() {
    clearInterval(this.intervalId);
  }
}
