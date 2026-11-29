import type { LanguageCode } from '../language.service';

export type BalanceStance = 'side-by-side' | 'semi-tandem' | 'tandem';

interface BalanceMeasurementCopy {
  ready: Record<BalanceStance, string>;
  running: string;
  completed: string;
  unable: string;
}

export const BALANCE_MEASUREMENT_COPY: Record<LanguageCode, BalanceMeasurementCopy> = {
  en: {
    ready: {
      'side-by-side': 'Place the feet together, side by side.',
      'semi-tandem': 'Place the heel of one foot next to the big toe of the other.',
      tandem: 'Place one foot directly in front of the other, heel touching toe.'
    },
    running: 'Stop the timer if the patient loses the stance.',
    completed: 'Stance recorded.',
    unable: 'Recorded as unable to perform · 0 points'
  },
  es: {
    ready: {
      'side-by-side': 'Coloca los pies juntos, uno al lado del otro.',
      'semi-tandem': 'Coloca el talón de un pie junto al dedo gordo del otro.',
      tandem: 'Coloca un pie delante del otro, con el talón tocando la punta.'
    },
    running: 'Detén el cronómetro si el paciente pierde la postura.',
    completed: 'Postura registrada.',
    unable: 'Registrado como no puede realizarlo · 0 puntos'
  }
};
