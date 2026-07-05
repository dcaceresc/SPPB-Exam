import { Component, OnDestroy, signal, computed, Output, EventEmitter } from '@angular/core';
import {
  IonCard,
  IonCardContent,
  IonCardHeader,
  IonCardTitle,
  IonButton,
  IonProgressBar
} from '@ionic/angular/standalone';
import { LanguageService } from '../../language.service';

@Component({
  selector: 'app-tandem',
  templateUrl: './tandem.component.html',
  styleUrls: ['./tandem.component.scss'],
  imports: [IonCard, IonCardContent, IonCardHeader, IonCardTitle, IonButton, IonProgressBar]
})
export class TandemComponent implements OnDestroy {

  time = signal(0);
  running = signal(false);
  completed = signal(false);

  @Output() result = new EventEmitter<number>();
  @Output() skipToSpeedTest = new EventEmitter<void>();

  private intervalId: any;

  constructor(public language: LanguageService) {}

  seconds = computed(() => Math.floor(this.time() / 1000));
  milliseconds = computed(() => this.time() % 1000);
  displayMilliseconds = computed(() => Math.floor(this.milliseconds() / 100));
  progress = computed(() => this.time() / 10000);
  buttonText = computed(() => this.running() ? this.language.strings().common.stop : this.language.strings().common.start);
  buttonColor = computed(() => this.running() ? 'danger' : 'success');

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
    this.completed.set(false);
  }

  startTimer() {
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
