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

import {
  interpolate,
  LanguageService,
  resolveInitialLanguage,
  type LanguageCode
} from './language.service';

/** `localStorage` no existe en este entorno y el servicio lo usa al arrancar. */
function stubLocalStorage(): void {
  const values = new Map<string, string>();

  vi.stubGlobal('localStorage', {
    getItem: (key: string) => values.get(key) ?? null,
    setItem: (key: string, value: string) => void values.set(key, value),
    removeItem: (key: string) => void values.delete(key),
    clear: () => values.clear(),
    key: (index: number) => Array.from(values.keys())[index] ?? null,
    get length() {
      return values.size;
    }
  });
}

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
});
