import { Component, OnDestroy, signal, input, Output, EventEmitter } from '@angular/core';
import { BalanceMeasurementComponent } from '../balance-measurement.component';

@Component({
  selector: 'app-tandem',
  templateUrl: './tandem.component.html',
  styleUrls: ['./tandem.component.scss'],
  imports: [BalanceMeasurementComponent]
})
export class TandemComponent implements OnDestroy {

  readonly stanceProgress = input.required<string>();

  time = signal(0);
  running = signal(false);
  completed = signal(false);
  readonly unable = signal(false);

  @Output() result = new EventEmitter<number>();
  @Output() skipToSpeedTest = new EventEmitter<void>();

  private intervalId: any;

  toggleTimer() {
    if (this.running()) {
      this.stopTimer();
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

  submitResult() {
    const elapsed = this.time();

    if (elapsed >= 10000) {
      return 2;
    }

    if (elapsed >= 3000) {
      return 1;
    }

    return 0;
  }

  goNext() {
    this.result.emit(this.submitResult());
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
    const start = Date.now() - this.time();
    this.intervalId = setInterval(() => {
      const current = Date.now() - start;
      if (current >= 10000) {
        this.time.set(10000);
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
