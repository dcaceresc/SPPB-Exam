import { Component, OnDestroy, signal, input, Output, EventEmitter } from '@angular/core';
import { BalanceMeasurementComponent } from '../balance-measurement.component';
import { SppbScoring } from '../../sppb-scoring';
import { TIMER_REFRESH_MS } from '../../timers';

@Component({
  selector: 'app-semi-tandem',
  templateUrl: './semi-tandem.component.html',
  styleUrls: ['./semi-tandem.component.scss'],
  imports: [BalanceMeasurementComponent]
})
export class SemiTandemComponent implements OnDestroy {

  readonly stanceProgress = input.required<string>();

  time = signal(0);
  running = signal(false);
  completed = signal(false);
  readonly unable = signal(false);

  @Output() nextStep = new EventEmitter<number>();
  @Output() skipToSpeedTest = new EventEmitter<void>();

  private intervalId: ReturnType<typeof setInterval> | undefined;
  private startTime = 0;

  toggleTimer() {
    if (this.running()) {
      this.stopTimer();

      // Lo medido es el reloj real, no el último tic: la frecuencia del repintado no puede
      // recortar el tiempo guardado ni el puntaje que se deduce de él.
      this.time.set(this.elapsedTime());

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
    this.nextStep.emit(SppbScoring.semiTandemScore(this.time()));
    if (SppbScoring.semiTandemShouldSkip(this.time())) {
      this.skipToSpeedTest.emit();
    }
  }

  resetCurrentAttempt() {
    this.stopTimer();
    this.time.set(0);
    this.unable.set(false);
    this.completed.set(false);
  }

  startTimer() {
    this.unable.set(false);
    this.completed.set(false);
    this.running.set(true);
    this.startTime = Date.now() - this.time();
    this.intervalId = setInterval(() => {
      const current = this.elapsedTime();
      if (current >= 10000) {
        this.time.set(10000);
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
