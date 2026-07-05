import { Component, OnDestroy, signal, computed, Output, EventEmitter } from '@angular/core';
import { IonCard, IonCardContent, IonCardHeader, IonCardTitle, IonButton, IonProgressBar } from '@ionic/angular/standalone';
import { LanguageService } from '../../language.service';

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

  @Output() nextStep = new EventEmitter<number>();
  @Output() skipToSpeedTest = new EventEmitter<void>();

  private intervalId: any;

  constructor(public language: LanguageService) {}

  // ⏱️ derivados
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

  goNext() {
    this.nextStep.emit(this.time() >= 10000 ? 1 : 0);
    if (this.time() < 10000) {
      this.skipToSpeedTest.emit();
    }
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

      // ⛔ cortar en 10 segundos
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
