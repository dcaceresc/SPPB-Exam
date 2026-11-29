import { Injectable, computed, signal } from '@angular/core';

export type LanguageCode = 'en' | 'es';

export interface LanguageOption {
  code: LanguageCode;
  label: string;
  flag: string;
}

interface Translations {
  common: {
    appTitle: string;
    balance: string;
    languageSelector: string;
    metersPerSecond: string;
    next: string;
    reset: string;
    resetConfirmationCancel: string;
    resetConfirmationConfirm: string;
    resetConfirmationMessage: string;
    resetConfirmationTitle: string;
    resetExam: string;
    scoreOf: string;
    sectionScore: string;
    seconds: string;
    speed: string;
    start: string;
    stop: string;
    switchToDarkTheme: string;
    switchToLightTheme: string;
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
      appTitle: 'SPPB Exam',
      balance: 'Balance',
      languageSelector: 'Select language',
      metersPerSecond: '{value} m/s',
      next: 'Next',
      reset: 'Reset',
      resetConfirmationCancel: 'Cancel',
      resetConfirmationConfirm: 'Reset',
      resetConfirmationMessage: 'This clears every result of the current session and cannot be undone.',
      resetConfirmationTitle: 'Reset the exam?',
      resetExam: 'Reset the exam',
      scoreOf: '{value} / {total}',
      sectionScore: 'Section Score',
      seconds: 'seconds',
      speed: 'Speed',
      start: 'Start',
      stop: 'Stop',
      switchToDarkTheme: 'Switch to dark theme',
      switchToLightTheme: 'Switch to light theme',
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
      timerTitlePrefix: '4-Meter Walk · Trial',
      title: 'Speed Test',
      trail1: 'Trial 1',
      trail2: 'Trial 2',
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
      appTitle: 'Examen SPPB',
      balance: 'Balance',
      languageSelector: 'Seleccionar idioma',
      metersPerSecond: '{value} m/s',
      next: 'Siguiente',
      reset: 'Reiniciar',
      resetConfirmationCancel: 'Cancelar',
      resetConfirmationConfirm: 'Reiniciar',
      resetConfirmationMessage: 'Se borran todos los resultados de esta sesión y no se puede deshacer.',
      resetConfirmationTitle: '¿Reiniciar el examen?',
      resetExam: 'Reiniciar el examen',
      scoreOf: '{value} / {total}',
      sectionScore: 'Puntaje de sección',
      seconds: 'segundos',
      speed: 'Velocidad',
      start: 'Iniciar',
      stop: 'Detener',
      switchToDarkTheme: 'Cambiar al tema oscuro',
      switchToLightTheme: 'Cambiar al tema claro',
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
      timerTitlePrefix: 'Caminata de 4 metros · Intento',
      title: 'Prueba de velocidad',
      trail1: 'Intento 1',
      trail2: 'Intento 2',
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

/** Texto que ocupa el lugar de un valor que todavía no existe; no se traduce. */
const EMPTY_VALUE = '—';

/**
 * Sustituye los marcadores `{nombre}` de una plantilla del diccionario.
 *
 * La unidad y los denominadores viven en el diccionario como plantillas —`{value} m/s`,
 * `{value} / {total}`— y el número lo pone la plantilla, así que una traducción puede
 * cambiar el orden. Un marcador sin valor se deja tal cual: es un error del diccionario y
 * conviene verlo en la pantalla en lugar de leer «undefined».
 */
export function interpolate(
  template: string,
  values: Readonly<Record<string, string | number>>
): string {
  return template.replace(/\{(\w+)\}/g, (placeholder, name: string) => {
    const value = values[name];

    return value === undefined ? placeholder : String(value);
  });
}

/**
 * Idioma inicial: un valor guardado válido manda, un dispositivo en español sin
 * preferencia resuelve español, y cualquier otro caso resuelve inglés.
 *
 * Es una función pura —recibe lo guardado y el idioma del dispositivo— para poder fijar
 * las tres reglas sin depender de `localStorage` ni de `navigator`.
 */
export function resolveInitialLanguage(saved: string | null, deviceLanguage: string): LanguageCode {
  if (saved === 'en' || saved === 'es') {
    return saved;
  }

  return deviceLanguage.toLowerCase().startsWith('es') ? 'es' : 'en';
}

@Injectable({ providedIn: 'root' })
export class LanguageService {
  private readonly storageKey = 'language';

  readonly options = LANGUAGE_OPTIONS;
  readonly currentLanguage = signal<LanguageCode>(
    resolveInitialLanguage(localStorage.getItem(this.storageKey), navigator.language)
  );
  readonly selectedOption = computed(() => this.options.find(option => option.code === this.currentLanguage()) ?? this.options[0]);
  readonly strings = computed(() => TRANSLATIONS[this.currentLanguage()]);

  constructor() {
    this.syncDocumentMetadata(this.currentLanguage());
  }

  setLanguage(language: LanguageCode) {
    this.currentLanguage.set(language);
    localStorage.setItem(this.storageKey, language);
    this.syncDocumentMetadata(language);
  }

  /** Puntaje sobre su total, con el orden que fija el diccionario. */
  fraction(value: number | null, total: number): string {
    return interpolate(this.strings().common.scoreOf, { value: value ?? EMPTY_VALUE, total });
  }

  /** Velocidad con su unidad, con el orden que fija el diccionario. */
  metersPerSecond(value: number | null): string {
    return interpolate(this.strings().common.metersPerSecond, { value: value ?? EMPTY_VALUE });
  }

  /**
   * El idioma elegido llega también al documento: el WebView y el historial de navegación
   * leen `lang` y `title`, y sin esto se quedan fijos en el idioma del `index.html` aunque
   * la interfaz ya haya cambiado.
   */
  private syncDocumentMetadata(language: LanguageCode): void {
    document.documentElement.lang = language;
    document.title = TRANSLATIONS[language].common.appTitle;
  }
}

