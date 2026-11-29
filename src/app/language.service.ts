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
    chair: string;
    elapsedTime: string;
    examProgress: string;
    languageSelector: string;
    metersPerSecond: string;
    next: string;
    progressCurrent: string;
    progressDone: string;
    progressPending: string;
    reset: string;
    resetConfirmationCancel: string;
    resetConfirmationConfirm: string;
    resetConfirmationMessage: string;
    resetConfirmationTitle: string;
    resetExam: string;
    scoreOf: string;
    sectionScore: string;
    seconds: string;
    secondsValue: string;
    speed: string;
    start: string;
    stop: string;
    switchToDarkTheme: string;
    switchToLightTheme: string;
    target: string;
    totalScore: string;
    unableToPerform: string;
  };
  balanceTest: {
    semiTandem: string;
    sideBySide: string;
    stanceProgress: string;
    summaryTitle: string;
    tandem: string;
    targetValue: string;
    title: string;
  };
  speedTest: {
    distance: string;
    previousTrial: string;
    readyHint: string;
    recordedHint: string;
    runningHint: string;
    summaryTitle: string;
    targetValue: string;
    timerTitlePrefix: string;
    title: string;
    trail1: string;
    trail2: string;
    trialProgress: string;
    unableState: string;
  };
  chairStandTest: {
    previousTest: string;
    readyHint: string;
    runningHint: string;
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
  /**
   * Aviso de bienvenida. Cada frase es una afirmación sobre esta aplicación y tiene que
   * seguir siendo cierta: qué es, que no sustituye el criterio clínico, que ningún dato
   * sale del dispositivo y que apoyar el proyecto es opcional.
   */
  welcome: {
    title: string;
    purpose: string;
    privacy: string;
    supportOptional: string;
    supportKoFi: string;
    supportPaypal: string;
    dontShowAgain: string;
    close: string;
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
      chair: 'Chair Stand',
      elapsedTime: 'Elapsed time in seconds',
      examProgress: 'Exam progress',
      languageSelector: 'Select language',
      metersPerSecond: '{value} m/s',
      next: 'Next',
      progressCurrent: 'In progress',
      progressDone: 'Completed',
      progressPending: 'Pending',
      reset: 'Reset',
      resetConfirmationCancel: 'Cancel',
      resetConfirmationConfirm: 'Reset',
      resetConfirmationMessage: 'This clears every result of the current session and cannot be undone.',
      resetConfirmationTitle: 'Reset the exam?',
      resetExam: 'Reset the exam',
      scoreOf: '{value} / {total}',
      sectionScore: 'Section Score',
      seconds: 'seconds',
      secondsValue: '{value} s',
      speed: 'Speed',
      start: 'Start',
      stop: 'Stop',
      switchToDarkTheme: 'Switch to dark theme',
      switchToLightTheme: 'Switch to light theme',
      target: 'Target',
      totalScore: 'Total Score',
      unableToPerform: 'Unable to perform'
    },
    balanceTest: {
      semiTandem: 'Semi-Tandem',
      sideBySide: 'Side-by-Side',
      stanceProgress: 'Stance {current} of {total}',
      summaryTitle: 'Balance',
      tandem: 'Tandem',
      targetValue: '10 s',
      title: 'Balance Test'
    },
    speedTest: {
      distance: '4-Meter Walk',
      previousTrial: 'Trial {trail}: {time} · {score}',
      readyHint: 'Start the timer when the patient begins walking.',
      recordedHint: 'Time recorded · {score} points',
      runningHint: 'Stop the timer when the patient’s foot crosses the mark.',
      summaryTitle: 'Speed',
      targetValue: '< 4.82 s',
      timerTitlePrefix: '4-Meter Walk · Trial',
      title: 'Speed Test',
      trail1: 'Trial 1',
      trail2: 'Trial 2',
      trialProgress: 'Trial {current} of {total}',
      unableState: 'Recorded as unable to perform · 0 points'
    },
    chairStandTest: {
      previousTest: 'Speed: {score}',
      readyHint: 'Start the timer when the patient begins to stand up.',
      runningHint: 'Stop the timer when the patient stands up for the fifth time.',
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
    },
    welcome: {
      title: 'About this app',
      purpose: 'A general-purpose tool for administering the SPPB test, open source and made for anyone who needs it.',
      privacy: 'It does not replace clinical judgement, and no data leaves the device: results stay in this session.',
      supportOptional: 'Supporting the project is optional and changes nothing in the app.',
      supportKoFi: 'Support with Ko-fi',
      supportPaypal: 'Support with PayPal',
      dontShowAgain: 'Don’t show this notice again',
      close: 'Close'
    }
  },
  es: {
    common: {
      appTitle: 'Examen SPPB',
      balance: 'Balance',
      chair: 'Silla',
      elapsedTime: 'Tiempo transcurrido en segundos',
      examProgress: 'Progreso del examen',
      languageSelector: 'Seleccionar idioma',
      metersPerSecond: '{value} m/s',
      next: 'Siguiente',
      progressCurrent: 'En curso',
      progressDone: 'Completada',
      progressPending: 'Pendiente',
      reset: 'Reiniciar',
      resetConfirmationCancel: 'Cancelar',
      resetConfirmationConfirm: 'Reiniciar',
      resetConfirmationMessage: 'Se borran todos los resultados de esta sesión y no se puede deshacer.',
      resetConfirmationTitle: '¿Reiniciar el examen?',
      resetExam: 'Reiniciar el examen',
      scoreOf: '{value} / {total}',
      sectionScore: 'Puntaje de sección',
      seconds: 'segundos',
      secondsValue: '{value} s',
      speed: 'Velocidad',
      start: 'Iniciar',
      stop: 'Detener',
      switchToDarkTheme: 'Cambiar al tema oscuro',
      switchToLightTheme: 'Cambiar al tema claro',
      target: 'Objetivo',
      totalScore: 'Puntaje total',
      unableToPerform: 'No puede realizarlo'
    },
    balanceTest: {
      semiTandem: 'Semi-tándem',
      sideBySide: 'Pies juntos',
      stanceProgress: 'Postura {current} de {total}',
      summaryTitle: 'Balance',
      tandem: 'Tándem',
      targetValue: '10 s',
      title: 'Prueba de balance'
    },
    speedTest: {
      distance: 'Caminata de 4 metros',
      previousTrial: 'Recorrido {trail}: {time} · {score}',
      readyHint: 'Inicia el cronómetro cuando el paciente comience a caminar.',
      recordedHint: 'Tiempo registrado · {score} puntos',
      runningHint: 'Detén el cronómetro cuando el pie del paciente cruce la marca.',
      summaryTitle: 'Velocidad',
      targetValue: '< 4.82 s',
      timerTitlePrefix: 'Caminata de 4 metros · Intento',
      title: 'Prueba de velocidad',
      trail1: 'Intento 1',
      trail2: 'Intento 2',
      trialProgress: 'Recorrido {current} de {total}',
      unableState: 'Registrado como no puede realizarlo · 0 puntos'
    },
    chairStandTest: {
      previousTest: 'Velocidad: {score}',
      readyHint: 'Inicia el cronómetro cuando el paciente comience a levantarse.',
      runningHint: 'Detén el cronómetro cuando se ponga de pie por quinta vez.',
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
    },
    welcome: {
      title: 'Sobre esta aplicación',
      purpose: 'Es una herramienta de uso general para aplicar la prueba SPPB, de código abierto y pensada para cualquiera que la necesite.',
      privacy: 'No sustituye el criterio clínico y ningún dato sale del dispositivo: los resultados se quedan en esta sesión.',
      supportOptional: 'Apoyar el proyecto es opcional y no cambia nada de la aplicación.',
      supportKoFi: 'Apoyar con Ko-fi',
      supportPaypal: 'Apoyar con PayPal',
      dontShowAgain: 'No volver a mostrar este aviso',
      close: 'Cerrar'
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

/**
 * Idioma guardado en el dispositivo.
 *
 * Un almacenamiento ausente o que lanza no es un idioma: se lee como si no hubiera nada
 * guardado y decide el idioma del dispositivo. Sin esta guarda, un WebView sin
 * almacenamiento no podría ni arrancar, porque el idioma es lo primero que se resuelve.
 */
function readSavedLanguage(key: string): string | null {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

/**
 * Guarda el idioma elegido sin poder romper la pantalla.
 *
 * Si la escritura falla, la elección vale para esta sesión y el siguiente arranque vuelve
 * al idioma del dispositivo; es preferible a propagar un error al cambiar de idioma.
 */
function saveLanguage(key: string, language: LanguageCode): void {
  try {
    localStorage.setItem(key, language);
  } catch {
    // La elección se pierde; la aplicación no.
  }
}

@Injectable({ providedIn: 'root' })
export class LanguageService {
  private readonly storageKey = 'language';

  readonly options = LANGUAGE_OPTIONS;
  readonly currentLanguage = signal<LanguageCode>(
    resolveInitialLanguage(readSavedLanguage(this.storageKey), navigator.language)
  );
  readonly selectedOption = computed(() => this.options.find(option => option.code === this.currentLanguage()) ?? this.options[0]);
  readonly strings = computed(() => TRANSLATIONS[this.currentLanguage()]);

  constructor() {
    this.syncDocumentMetadata(this.currentLanguage());
  }

  setLanguage(language: LanguageCode) {
    this.currentLanguage.set(language);
    saveLanguage(this.storageKey, language);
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
   * Tiempo de una medición en segundos y con dos decimales, con la unidad del diccionario.
   *
   * `null` y `0` no son una medición: el cronómetro en cero es el que todavía no arrancó o
   * el que se marcó como «no puede realizarlo», y escribir «0.00 s» inventaría un tiempo
   * que nadie midió.
   */
  seconds(milliseconds: number | null): string {
    return interpolate(this.strings().common.secondsValue, {
      value: milliseconds ? (milliseconds / 1000).toFixed(2) : EMPTY_VALUE
    });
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

