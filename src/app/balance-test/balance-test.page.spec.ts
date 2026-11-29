/**
 * El setup global (`src/test-setup.ts`) sólo sustituye `IonApp` e `IonRouterOutlet`,
 * pero la página y sus componentes hijos importan más piezas de Ionic. Este mock,
 * local a esta suite, completa el módulo con componentes vacíos para que el grafo de
 * la página se pueda cargar sin Ionic real. Debe ir antes de los imports para que
 * Vitest lo registre en el mismo orden en que lo ejecuta.
 */
vi.mock('@ionic/angular/standalone', async () => {
  const { Component, Injectable } = await import('@angular/core');
  const stub = (selector: string) =>
    Component({ selector, template: '<ng-content></ng-content>', standalone: true })(class {});

  return {
    IonApp: stub('ion-app'),
    IonRouterOutlet: stub('ion-router-outlet'),
    IonHeader: stub('ion-header'),
    IonToolbar: stub('ion-toolbar'),
    IonTitle: stub('ion-title'),
    IonContent: stub('ion-content'),
    IonButtons: stub('ion-buttons'),
    IonButton: stub('ion-button'),
    IonIcon: stub('ion-icon'),
    IonCard: stub('ion-card'),
    IonCardContent: stub('ion-card-content'),
    IonCardHeader: stub('ion-card-header'),
    IonCardTitle: stub('ion-card-title'),
    IonList: stub('ion-list'),
    IonItem: stub('ion-item'),
    IonLabel: stub('ion-label'),
    IonPopover: stub('ion-popover'),
    IonProgressBar: stub('ion-progress-bar'),
    // La página sólo usa el controlador para pedir confirmación al reiniciar; esta
    // suite no abre diálogos, así que basta un inyectable vacío con el mismo nombre.
    AlertController: Injectable({ providedIn: 'root' })(class {})
  };
});

import { CUSTOM_ELEMENTS_SCHEMA, provideZonelessChangeDetection } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { BalanceTestPage } from './balance-test.page';
import { sideBySideStopOutcome } from './side-by-side/side-by-side.component';

/** Sello de build que la página debe leer desde `assets/build-info.json`. */
const BUILD_INFO = {
  version: '1.2.3',
  versionCode: 10203,
  commit: 'abcdef1234567890',
  buildDate: '2026-03-04T05:06:07Z'
};

/** Día que muestra el sello; la hora del build no se muestra. */
const BUILD_DATE = '2026-03-04';

/**
 * Texto exacto del sello: la plantilla muestra los tres campos separados por ` · `.
 * Comparar el texto completo, y no sólo que contenga cada parte, hace fallar la prueba
 * si un campo desaparece o cambia de orden.
 */
const EXPECTED_STAMP = `${BUILD_INFO.version} · ${BUILD_INFO.commit.slice(0, 7)} · ${BUILD_DATE}`;

/**
 * `localStorage` no está disponible en el entorno de pruebas y `ThemeService` lo usa
 * al construirse, así que esta suite instala un almacén en memoria.
 */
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

/**
 * Además del mock de Ionic de arriba, esta suite reemplaza las importaciones de la
 * página por `CUSTOM_ELEMENTS_SCHEMA` para renderizar sólo su plantilla, sin depender
 * del resto de los componentes de Ionic ni de los componentes hijos.
 */
describe('BalanceTestPage build stamp', () => {
  let fixture: ComponentFixture<BalanceTestPage>;

  beforeEach(() => {
    vi.stubGlobal(
      'matchMedia',
      vi.fn(() => ({
        matches: false,
        addEventListener: vi.fn(),
        removeEventListener: vi.fn()
      }))
    );
    stubLocalStorage();

    TestBed.resetTestingModule();
    TestBed.configureTestingModule({
      providers: [provideRouter([]), provideZonelessChangeDetection()]
    });
    TestBed.overrideComponent(BalanceTestPage, {
      set: { imports: [], schemas: [CUSTOM_ELEMENTS_SCHEMA] }
    });
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('muestra versión, commit corto y fecha de build en el sello', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(() => Promise.resolve({ ok: true, json: () => Promise.resolve(BUILD_INFO) }))
    );

    fixture = TestBed.createComponent(BalanceTestPage);
    fixture.detectChanges();

    await vi.waitFor(() => {
      fixture.detectChanges();
      const stamp = fixture.nativeElement.querySelector('.build-stamp') as HTMLElement | null;
      expect(stamp).not.toBeNull();
      expect(stamp?.textContent).toBe(EXPECTED_STAMP);
    });
  });

  it('mantiene el sello por defecto, sin fallar, cuando el archivo no se puede leer', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(() => Promise.reject(new Error('sin build-info')))
    );

    fixture = TestBed.createComponent(BalanceTestPage);
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();

    const stamp = fixture.nativeElement.querySelector('.build-stamp') as HTMLElement | null;
    expect(stamp).not.toBeNull();
    expect(stamp?.textContent).toBe('dev · dev · dev');
  });
});

/**
 * Decisión de la prueba de pies juntos, extraída como función pura. Es la regla que
 * impide que un toque accidental (iniciar y detener en el mismo instante) salte a la
 * prueba de velocidad y deje semi-tándem y tándem en cero.
 */
describe('sideBySideStopOutcome', () => {
  it('trata como accidental un tiempo detenido por debajo de un segundo', () => {
    expect(sideBySideStopOutcome(0)).toBe('ignore');
    expect(sideBySideStopOutcome(999)).toBe('ignore');
  });

  it('cuenta como «no puede realizarlo» en cuanto alcanza un segundo y todavía no llega a diez', () => {
    expect(sideBySideStopOutcome(1000)).toBe('unable');
    expect(sideBySideStopOutcome(9999)).toBe('unable');
  });

  it('avanza a semi-tándem al llegar a los diez segundos, igual que el temporizador', () => {
    expect(sideBySideStopOutcome(10000)).toBe('advance');
    expect(sideBySideStopOutcome(10500)).toBe('advance');
  });
});
