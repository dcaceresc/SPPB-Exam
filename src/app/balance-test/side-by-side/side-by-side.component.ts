import { Component, OnDestroy, signal, input, Output, EventEmitter } from '@angular/core';
import { BalanceMeasurementComponent } from '../balance-measurement.component';
import { SIDE_BY_SIDE_FULL_MS, SppbScoring, type SideBySideStopOutcome } from '../../sppb-scoring';
import { TIMER_REFRESH_MS } from '../../timers';

export { SIDE_BY_SIDE_ACCIDENTAL_MS, SIDE_BY_SIDE_FULL_MS, sideBySideStopOutcome } from '../../sppb-scoring';
export type { SideBySideStopOutcome } from '../../sppb-scoring';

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
  private startTime = 0;

  toggleTimer() {
    if (this.running()) {
      this.stopTimer();

      // Lo medido es el reloj real, no el último tic: la frecuencia del repintado no puede
      // recortar el tiempo guardado ni perder un toque legítimo en el umbral de un segundo.
      this.time.set(this.elapsedTime());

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

    this.startTime = Date.now() - this.time();

    this.intervalId = setInterval(() => {
      const current = this.elapsedTime();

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

  private elapsedTime() {
    return Date.now() - this.startTime;
  }

  ngOnDestroy() {
    clearInterval(this.intervalId);
  }
}
