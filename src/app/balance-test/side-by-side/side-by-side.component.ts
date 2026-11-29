import { Component, OnDestroy, signal, input, Output, EventEmitter } from '@angular/core';
import { BalanceMeasurementComponent } from '../balance-measurement.component';
import { SIDE_BY_SIDE_FULL_MS, SppbScoring, type SideBySideStopOutcome } from '../../sppb-scoring';

export { SIDE_BY_SIDE_ACCIDENTAL_MS, SIDE_BY_SIDE_FULL_MS, sideBySideStopOutcome } from '../../sppb-scoring';
export type { SideBySideStopOutcome } from '../../sppb-scoring';

/**
 * Diez repintados por segundo. La pantalla muestra una décima de segundo y la postura se
 * cierra en un tiempo fijo, así que el tic no decide lo medido: cortar en 10 s fija el
 * valor exacto y una parada manual conserva la última décima completa.
 */
const TIMER_REFRESH_MS = 100;

@Component({
  selector: 'app-side-by-side',
  templateUrl: './side-by-side.component.html',
  styleUrls: ['./side-by-side.component.scss'],
  imports: [BalanceMeasurementComponent]
})
export class SideBySideComponent implements OnDestroy {

  readonly stanceProgress = input.required<string>();

  // 🔥 estado
  time = signal(0); // ms
  running = signal(false);
  completed = signal(false);
  unable = signal(false);

  @Output() nextStep = new EventEmitter<number>();
  @Output() skipToSpeedTest = new EventEmitter<void>();

  private intervalId: ReturnType<typeof setInterval> | undefined;

  toggleTimer() {
    if (this.running()) {
      this.stopTimer();

      // ⛔ un toque por debajo de un segundo no avanza ni salta: se descarta
      if (SppbScoring.sideBySideStopOutcome(this.time()) === 'ignore') {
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
    const outcome: SideBySideStopOutcome = this.unable() ? 'unable' : SppbScoring.sideBySideStopOutcome(this.time());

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
    }, TIMER_REFRESH_MS);
  }

  stopTimer() {
    this.running.set(false);
    clearInterval(this.intervalId);
  }

  ngOnDestroy() {
    clearInterval(this.intervalId);
  }
}
