/**
 * El idioma de la app tiene tres reglas que no se pueden verificar mirando la pantalla:
 * cuál se elige al arrancar, qué dicen los textos accesibles de los controles de icono
 * en los dos idiomas, y cómo se interpolan la unidad de velocidad y los denominadores
 * del puntaje.
 *
 * Además, el idioma elegido tiene que llegar al documento: el WebView y el historial de
 * navegación leen `document.documentElement.lang` y `document.title`, y hasta ahora se
 * quedaban fijos en el valor del `index.html` aunque la interfaz cambiara de idioma.
 */
import { TestBed } from '@angular/core/testing';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { stubLocalStorage } from '../testing/local-storage.stub';

import {
  interpolate,
  LanguageService,
  resolveInitialLanguage,
  type LanguageCode
} from './language.service';

/** Idioma del dispositivo que verá el arranque, sin tocar el `navigator` real. */
function stubDeviceLanguage(language: string): void {
  vi.stubGlobal('navigator', { language });
}

/**
 * Resolución del idioma inicial, como función pura: recibe lo guardado y el idioma del
 * dispositivo, así que la prueba no depende de `localStorage` ni de `navigator`.
 */
describe('resolveInitialLanguage', () => {
  it('respeta un valor guardado válido por encima del idioma del dispositivo', () => {
    expect(resolveInitialLanguage('es', 'en-US')).toBe('es');
    expect(resolveInitialLanguage('en', 'es-ES')).toBe('en');
  });

  it('resuelve español en un dispositivo en español cuando no hay nada guardado', () => {
    expect(resolveInitialLanguage(null, 'es-ES')).toBe('es');
    expect(resolveInitialLanguage(null, 'es')).toBe('es');
    expect(resolveInitialLanguage(null, 'es-419')).toBe('es');
    expect(resolveInitialLanguage(null, 'ES-es')).toBe('es');
  });

  it('resuelve inglés en cualquier otro caso', () => {
    expect(resolveInitialLanguage(null, 'en-US')).toBe('en');
    expect(resolveInitialLanguage(null, 'fr-FR')).toBe('en');
    expect(resolveInitialLanguage(null, '')).toBe('en');
    expect(resolveInitialLanguage('fr', 'en-GB')).toBe('en');
    expect(resolveInitialLanguage('', 'pt-BR')).toBe('en');
  });
});

/**
 * La unidad y los denominadores son plantillas del diccionario: el número lo pone la
 * plantilla, de modo que una traducción puede cambiar el orden.
 */
describe('interpolate', () => {
  it('sustituye los marcadores con nombre y deja intactos los que no tienen valor', () => {
    expect(interpolate('{value} m/s', { value: 1.25 })).toBe('1.25 m/s');
    expect(interpolate('{value} / {total}', { value: 3, total: 4 })).toBe('3 / 4');
    expect(interpolate('{total} de {value}', { value: 3, total: 4 })).toBe('4 de 3');
    expect(interpolate('{value} m/s', {})).toBe('{value} m/s');
  });
});

describe('LanguageService', () => {
  let originalLanguage: string;
  let originalTitle: string;

  const service = () => TestBed.inject(LanguageService);
  const stringsFor = (code: LanguageCode) => {
    const instance = service();
    instance.setLanguage(code);

    return instance.strings();
  };

  beforeEach(() => {
    originalLanguage = document.documentElement.lang;
    originalTitle = document.title;
    vi.stubGlobal(
      'matchMedia',
      vi.fn(() => ({
        matches: false,
        addEventListener: vi.fn(),
        removeEventListener: vi.fn()
      }))
    );
    stubLocalStorage();
    stubDeviceLanguage('en-US');

    TestBed.resetTestingModule();
  });

  afterEach(() => {
    document.documentElement.lang = originalLanguage;
    document.title = originalTitle;
    vi.unstubAllGlobals();
  });

  it('sincroniza el idioma y el título del documento al arrancar', () => {
    service();

    expect(document.documentElement.lang).toBe('en');
    expect(document.title).toBe('SPPB Exam');
  });

  it('sincroniza el idioma y el título del documento al cambiar de idioma', () => {
    const instance = service();

    instance.setLanguage('es');

    expect(document.documentElement.lang).toBe('es');
    expect(document.title).toBe('Examen SPPB');

    instance.setLanguage('en');

    expect(document.documentElement.lang).toBe('en');
    expect(document.title).toBe('SPPB Exam');
  });

  it('arranca en el idioma guardado y lo refleja en el documento', () => {
    localStorage.setItem('language', 'es');
    stubDeviceLanguage('en-US');

    service();

    expect(service().currentLanguage()).toBe('es');
    expect(document.documentElement.lang).toBe('es');
    expect(document.title).toBe('Examen SPPB');
  });

  it('nombra los controles de icono en los dos idiomas', () => {
    const en = stringsFor('en');
    const es = stringsFor('es');

    for (const strings of [en, es]) {
      for (const label of [
        strings.common.languageSelector,
        strings.common.resetExam,
        strings.common.switchToDarkTheme,
        strings.common.switchToLightTheme
      ]) {
        expect(label.trim().length).toBeGreaterThan(0);
      }
    }

    // El nombre accesible describe la acción, así que los dos temas se distinguen.
    expect(en.common.switchToDarkTheme).not.toBe(en.common.switchToLightTheme);
    expect(es.common.switchToDarkTheme).not.toBe(es.common.switchToLightTheme);
    expect(en.common.switchToDarkTheme).not.toBe(es.common.switchToDarkTheme);
  });

  it('guarda la unidad y los denominadores en el diccionario, con el número aparte', () => {
    const en = stringsFor('en');
    const es = stringsFor('es');

    // La plantilla del servicio interpola el número en el orden que fija el diccionario.
    expect(service().fraction(3, 4)).toBe('3 / 4');
    expect(service().fraction(null, 12)).toBe('— / 12');
    expect(service().metersPerSecond(1.25)).toBe('1.25 m/s');

    for (const strings of [en, es]) {
      expect(strings.common.scoreOf).toContain('{value}');
      expect(strings.common.scoreOf).toContain('{total}');
      expect(strings.common.metersPerSecond).toContain('{value}');
      expect(strings.common.metersPerSecond).toContain('m/s');
    }

    expect(es.common.scoreOf).toBe(en.common.scoreOf);
    expect(es.common.metersPerSecond).toBe(en.common.metersPerSecond);
  });

  it('escribe «Trial» y no «Trail» en los dos diccionarios', () => {
    for (const strings of [stringsFor('en'), stringsFor('es')]) {
      const speedTexts = [
        strings.speedTest.timerTitlePrefix,
        strings.speedTest.trail1,
        strings.speedTest.trail2
      ];

      for (const text of speedTexts) {
        expect(text).not.toMatch(/trail/i);
      }
    }

    expect(stringsFor('en').speedTest.trail1).toBe('Trial 1');
    expect(stringsFor('en').speedTest.trail2).toBe('Trial 2');
    expect(stringsFor('en').speedTest.timerTitlePrefix).toContain('Trial');
  });

  /**
   * La guía paso a paso añade textos nuevos: el nombre corto de la tercera prueba, el
   * nombre accesible del indicador, los tres estados que anuncia y el objetivo de cada
   * prueba. Todos tienen que existir en los dos idiomas y decir algo: una clave vacía
   * deja un hueco en la pantalla que ninguna otra prueba detecta.
   */
  it('nombra las tres pruebas y los tres estados del indicador en los dos idiomas', () => {
    for (const strings of [stringsFor('en'), stringsFor('es')]) {
      for (const label of [
        strings.common.balance,
        strings.common.speed,
        strings.common.chair,
        strings.common.examProgress,
        strings.common.progressDone,
        strings.common.progressCurrent,
        strings.common.progressPending
      ]) {
        expect(label.trim().length).toBeGreaterThan(0);
      }

      // Los tres estados se distinguen entre sí: si dos coinciden, el indicador miente.
      const states = [
        strings.common.progressDone,
        strings.common.progressCurrent,
        strings.common.progressPending
      ];
      expect(new Set(states).size).toBe(3);
    }

    expect(stringsFor('es').common.chair).not.toBe(stringsFor('en').common.chair);
  });

  it('lleva el objetivo de cada prueba al diccionario', () => {
    for (const strings of [stringsFor('en'), stringsFor('es')]) {
      expect(strings.common.target.trim().length).toBeGreaterThan(0);
      expect(strings.balanceTest.targetValue.trim().length).toBeGreaterThan(0);
      expect(strings.speedTest.targetValue.trim().length).toBeGreaterThan(0);
      expect(strings.chairStandTest.scoreRanges.excellent.trim().length).toBeGreaterThan(0);

      // El objetivo va en texto secundario junto al cronómetro: una sola línea.
      expect(strings.balanceTest.targetValue).not.toContain('\n');
      expect(strings.speedTest.targetValue).not.toContain('\n');
    }
  });

  it('guarda las líneas de contexto y de postura como plantillas con marcadores', () => {
    for (const strings of [stringsFor('en'), stringsFor('es')]) {
      expect(strings.balanceTest.stanceProgress).toContain('{current}');
      expect(strings.balanceTest.stanceProgress).toContain('{total}');
      expect(strings.speedTest.previousTrial).toContain('{trail}');
      expect(strings.speedTest.previousTrial).toContain('{time}');
      expect(strings.speedTest.previousTrial).toContain('{score}');
      expect(strings.chairStandTest.previousTest).toContain('{score}');
      expect(strings.common.secondsValue).toContain('{value}');
    }

    expect(interpolate(stringsFor('en').common.secondsValue, { value: '4.82' })).toBe('4.82 s');
    expect(
      interpolate(stringsFor('en').speedTest.previousTrial, { trail: 1, time: '4.82 s', score: '4 / 4' })
    ).toBe('Trial 1: 4.82 s · 4 / 4');
  });

  /**
   * La preferencia de idioma sigue escribiéndose en su clave: la guarda de almacenamiento
   * sólo evita el error, no cambia lo que se guarda cuando el almacenamiento funciona.
   */
  it('guarda el idioma elegido en la clave que se lee al arrancar', () => {
    service().setLanguage('es');

    expect(localStorage.getItem('language')).toBe('es');
  });

  /**
   * El idioma es lo primero que se resuelve al arrancar, así que un almacenamiento
   * ausente no puede impedir que la aplicación se pinte: se resuelve con el idioma del
   * dispositivo, y el cambio de idioma no propaga el error de escritura. Es la misma
   * regla que sigue el aviso de bienvenida: la preferencia que no se puede guardar se
   * pierde, la pantalla no.
   */
  it('arranca con el idioma del dispositivo cuando el almacenamiento no está disponible', () => {
    vi.stubGlobal('localStorage', undefined);

    const instance = service();

    expect(instance.currentLanguage()).toBe('en');
    expect(() => instance.setLanguage('es')).not.toThrow();
    expect(instance.currentLanguage()).toBe('es');
  });

  it('ignora una lectura del almacenamiento que lanza', () => {
    vi.stubGlobal('localStorage', {
      getItem: () => {
        throw new Error('sin almacenamiento');
      },
      setItem: () => {
        throw new Error('sin almacenamiento');
      }
    });

    expect(service().currentLanguage()).toBe('en');
  });

  /**
   * El aviso de bienvenida sale entero del diccionario, así que sus claves tienen que
   * existir en los dos idiomas y decir algo: una clave vacía deja un hueco en la pantalla
   * que ninguna otra prueba detecta.
   *
   * Las dos afirmaciones que el usuario tiene que poder leer son las que sostienen el
   * aviso: que la aplicación no sustituye el criterio clínico y que ningún dato sale del
   * dispositivo. Comprobar el sentido y no la frase exacta deja reescribir el texto sin
   * debilitar la prueba, pero una traducción que pierda cualquiera de las dos falla aquí.
   */
  it('trae los textos del aviso de bienvenida en los dos idiomas', () => {
    const en = stringsFor('en');
    const es = stringsFor('es');

    const keys: (keyof typeof en.welcome)[] = [
      'title',
      'purpose',
      'privacy',
      'supportOptional',
      'supportKoFi',
      'supportPaypal',
      'dontShowAgain',
      'close'
    ];

    for (const strings of [en, es]) {
      for (const key of keys) {
        expect(strings.welcome[key].trim().length).toBeGreaterThan(0);
      }
    }

    // Ninguna clave repite el texto del otro idioma: una traducción pendiente se ve aquí.
    for (const key of keys) {
      expect(es.welcome[key]).not.toBe(en.welcome[key]);
    }

    expect(es.welcome.privacy).toMatch(/criterio clínico/);
    expect(es.welcome.privacy).toMatch(/sale del dispositivo/);
    expect(en.welcome.privacy).toMatch(/clinical judgement/);
    expect(en.welcome.privacy).toMatch(/leaves the device/);

    expect(es.welcome.purpose).toMatch(/código abierto/);
    expect(en.welcome.purpose).toMatch(/open source/);

    expect(es.welcome.supportOptional).toMatch(/opcional/);
    expect(en.welcome.supportOptional).toMatch(/optional/);
  });

  it('escribe el tiempo en segundos con dos decimales y no inventa una medición que falta', () => {
    const instance = service();

    expect(instance.seconds(4820)).toBe('4.82 s');
    expect(instance.seconds(60000)).toBe('60.00 s');
    expect(instance.seconds(0)).toBe('— s');
    expect(instance.seconds(null)).toBe('— s');

    instance.setLanguage('es');

    expect(instance.seconds(4820)).toBe('4.82 s');
    expect(instance.seconds(null)).toBe('— s');
  });
});
