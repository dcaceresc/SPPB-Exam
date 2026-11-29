import { Component, computed, inject, input, output } from '@angular/core';
import { IonButton } from '@ionic/angular/standalone';
import { LanguageService } from '../language.service';
import { BALANCE_MEASUREMENT_COPY, BalanceStance } from './balance-measurement.copy';

const STANCE_NAMES = {
  'side-by-side': 'sideBySide',
  'semi-tandem': 'semiTandem',
  tandem: 'tandem'
} as const;

@Component({
  selector: 'app-balance-measurement',
  templateUrl: './balance-measurement.component.html',
  styleUrl: './balance-measurement.component.scss',
  imports: [IonButton]
})
export class BalanceMeasurementComponent {
  readonly stance = input.required<BalanceStance>();
  readonly stanceProgress = input.required<string>();
  readonly time = input.required<number>();
  readonly running = input.required<boolean>();
  readonly completed = input.required<boolean>();
  readonly unable = input.required<boolean>();

  readonly primaryAction = output<void>();
  readonly secondaryAction = output<void>();

  readonly language = inject(LanguageService);
  readonly title = computed(() => this.language.strings().balanceTest[STANCE_NAMES[this.stance()]]);
  readonly stanceMask = computed(() => `url('assets/balance/${this.stance()}.svg')`);
  readonly clock = computed(() => {
    const seconds = Math.floor(this.time() / 100) / 10;
    return this.completed() && seconds === 10 ? '10' : seconds.toFixed(1);
  });

  readonly hint = computed(() => {
    const copy = BALANCE_MEASUREMENT_COPY[this.language.currentLanguage()];

    if (this.unable()) {
      return copy.unable;
    }
    if (this.completed()) {
      return copy.completed;
    }

    return this.running() ? copy.running : copy.ready[this.stance()];
  });

  readonly primaryLabel = computed(() => {
    const { start, stop, next } = this.language.strings().common;

    if (this.completed()) {
      return next;
    }

    return this.running() ? stop : start;
  });
}
