import { Injectable, computed, signal } from '@angular/core';

export type LanguageCode = 'en' | 'es';

export interface LanguageOption {
  code: LanguageCode;
  label: string;
  flag: string;
}

interface Translations {
  common: {
    balance: string;
    languageSelector: string;
    next: string;
    reset: string;
    resetConfirmationCancel: string;
    resetConfirmationConfirm: string;
    resetConfirmationMessage: string;
    resetConfirmationTitle: string;
    sectionScore: string;
    seconds: string;
    speed: string;
    start: string;
    stop: string;
    totalScore: string;
    unableToPerform: string;
  };
  balanceTest: {
    semiTandem: string;
    sideBySide: string;
    summaryTitle: string;
    tandem: string;
    title: string;
  };
  speedTest: {
    summaryTitle: string;
    timerTitlePrefix: string;
    title: string;
    trail1: string;
    trail2: string;
    unableState: string;
  };
  chairStandTest: {
    scoreLabel: string;
    scoreRanges: {
      excellent: string;
      fair: string;
      good: string;
      poor: string;
      unable: string;
    };
    summaryTitle: string;
    title: string;
    totalFinal: string;
  };
  finalResults: {
    bestSpeed: string;
    emptyMessage: string;
    emptyStart: string;
    emptyTitle: string;
    resetTests: string;
    summaryTitle: string;
    title: string;
    totalFinal: string;
  };
}

const LANGUAGE_OPTIONS: readonly LanguageOption[] = [
  { code: 'en', label: 'English', flag: '🇬🇧' },
  { code: 'es', label: 'Español', flag: '🇪🇸' }
];

const TRANSLATIONS: Record<LanguageCode, Translations> = {
  en: {
    common: {
      balance: 'Balance',
      languageSelector: 'Select language',
      next: 'Next',
      reset: 'Reset',
      resetConfirmationCancel: 'Cancel',
      resetConfirmationConfirm: 'Reset',
      resetConfirmationMessage: 'This clears every result of the current session and cannot be undone.',
      resetConfirmationTitle: 'Reset the exam?',
      sectionScore: 'Section Score',
      seconds: 'seconds',
      speed: 'Speed',
      start: 'Start',
      stop: 'Stop',
      totalScore: 'Total Score',
      unableToPerform: 'Unable to perform'
    },
    balanceTest: {
      semiTandem: 'Semi-Tandem',
      sideBySide: 'Side-by-Side',
      summaryTitle: 'Balance',
      tandem: 'Tandem',
      title: 'Balance Test'
    },
    speedTest: {
      summaryTitle: 'Speed',
      timerTitlePrefix: '4-Meter Walk · Trail',
      title: 'Speed Test',
      trail1: 'Trail 1',
      trail2: 'Trail 2',
      unableState: 'Recorded as unable to perform · 0 points'
    },
    chairStandTest: {
      scoreLabel: 'Chair Stand Score',
      scoreRanges: {
        excellent: '< 11.19 s',
        fair: '13.70 - 16.69 s',
        good: '11.20 - 13.69 s',
        poor: '16.70 - 59.99 s',
        unable: '> 60 s or unable'
      },
      summaryTitle: 'Chair Stand (5 repetitions)',
      title: 'Chair Stand Test',
      totalFinal: 'Final Total'
    },
    finalResults: {
      bestSpeed: 'Best Speed',
      emptyMessage: 'Complete the three tests to see the SPPB summary.',
      emptyStart: 'Go to the start',
      emptyTitle: 'No results yet',
      resetTests: 'Reset Tests',
      summaryTitle: 'SPPB Summary',
      title: 'Final Results',
      totalFinal: 'Final Total SPPB'
    }
  },
  es: {
    common: {
      balance: 'Balance',
      languageSelector: 'Seleccionar idioma',
      next: 'Siguiente',
      reset: 'Reiniciar',
      resetConfirmationCancel: 'Cancelar',
      resetConfirmationConfirm: 'Reiniciar',
      resetConfirmationMessage: 'Se borran todos los resultados de esta sesión y no se puede deshacer.',
      resetConfirmationTitle: '¿Reiniciar el examen?',
      sectionScore: 'Puntaje de sección',
      seconds: 'segundos',
      speed: 'Velocidad',
      start: 'Iniciar',
      stop: 'Detener',
      totalScore: 'Puntaje total',
      unableToPerform: 'No puede realizarlo'
    },
    balanceTest: {
      semiTandem: 'Semi-tándem',
      sideBySide: 'Pies juntos',
      summaryTitle: 'Balance',
      tandem: 'Tándem',
      title: 'Prueba de balance'
    },
    speedTest: {
      summaryTitle: 'Velocidad',
      timerTitlePrefix: 'Caminata de 4 metros · Recorrido',
      title: 'Prueba de velocidad',
      trail1: 'Recorrido 1',
      trail2: 'Recorrido 2',
      unableState: 'Registrado como no puede realizarlo · 0 puntos'
    },
    chairStandTest: {
      scoreLabel: 'Puntaje de levantarse de la silla',
      scoreRanges: {
        excellent: '< 11.19 s',
        fair: '13.70 - 16.69 s',
        good: '11.20 - 13.69 s',
        poor: '16.70 - 59.99 s',
        unable: '> 60 s o no puede'
      },
      summaryTitle: 'Levantarse de la silla (5 repeticiones)',
      title: 'Prueba de levantarse de la silla',
      totalFinal: 'Total final'
    },
    finalResults: {
      bestSpeed: 'Mejor velocidad',
      emptyMessage: 'Completa las tres pruebas para ver el resumen SPPB.',
      emptyStart: 'Ir al inicio',
      emptyTitle: 'Todavía no hay resultados',
      resetTests: 'Reiniciar pruebas',
      summaryTitle: 'Resumen SPPB',
      title: 'Resultados finales',
      totalFinal: 'Total final SPPB'
    }
  }
};

@Injectable({ providedIn: 'root' })
export class LanguageService {
  private readonly storageKey = 'language';

  readonly options = LANGUAGE_OPTIONS;
  readonly currentLanguage = signal<LanguageCode>(this.resolveInitialLanguage());
  readonly selectedOption = computed(() => this.options.find(option => option.code === this.currentLanguage()) ?? this.options[0]);
  readonly strings = computed(() => TRANSLATIONS[this.currentLanguage()]);

  setLanguage(language: LanguageCode) {
    this.currentLanguage.set(language);
    localStorage.setItem(this.storageKey, language);
  }

  private resolveInitialLanguage(): LanguageCode {
    const savedLanguage = localStorage.getItem(this.storageKey);

    if (savedLanguage === 'en' || savedLanguage === 'es') {
      return savedLanguage;
    }

    return navigator.language.toLowerCase().startsWith('es') ? 'es' : 'en';
  }
}
