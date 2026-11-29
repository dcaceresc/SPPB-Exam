/**
 * La pantalla de resultados en la dirección «guía paso a paso»: una sola acción dominante
 * —continuar el examen reiniciándolo— y los puntajes de sección como detalle secundario.
 * El estado sin datos se conserva tal como estaba: no inventa ceros y ofrece la salida al
 * inicio.
 *
 * La pantalla no declara un paso del indicador porque no es una prueba: el indicador guía
 * las tres pruebas y aquí ya están todas hechas. Eso también se fija aquí.
 */
const ionicStubs = vi.hoisted(() => {
  const stub = () => class {};

  return {
    IonApp: stub(),
    IonRouterOutlet: stub(),
    IonHeader: stub(),
    IonToolbar: stub(),
    IonTitle: stub(),
    IonContent: stub(),
    IonButtons: stub(),
    IonButton: stub(),
    IonIcon: stub(),
    IonBadge: stub(),
    IonCard: stub(),
    IonCardContent: stub(),
    IonCardHeader: stub(),
    IonCardTitle: stub(),
    IonList: stub(),
    IonItem: stub(),
    IonLabel: stub(),
    IonPopover: stub(),
    IonProgressBar: stub()
  };
});

vi.mock('@ionic/angular/standalone', () => ionicStubs);

import { CUSTOM_ELEMENTS_SCHEMA, provideZonelessChangeDetection } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { AppHeaderComponent } from '../app-header.component';
import { LanguageService } from '../language.service';
import { ResultsService } from '../results.service';
import { FinalResultsPage } from './final-results.page';

/** `localStorage` no está disponible en el entorno de pruebas y los servicios lo usan. */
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

describe('FinalResultsPage guía paso a paso', () => {
  let fixture: ComponentFixture<FinalResultsPage>;
  let language: LanguageService;
  let sessionResults: ResultsService;
  let root: HTMLElement;

  const find = <T extends HTMLElement>(selector: string): T | null => root.querySelector(selector);
  const text = (selector: string): string | null => find(selector)?.textContent?.trim() ?? null;
  const count = (selector: string): number => root.querySelectorAll(selector).length;

  /** Las tres secciones escritas: es la única forma de que exista un resultado SPPB. */
  const completeSession = (): void => {
    sessionResults.setBalance({ sideBySide: 1, semiTandem: 1, tandem: 2 });
    sessionResults.setSpeed({
      bestMetersPerSecond: 1.25,
      trail1TimeMs: 4000,
      trail2TimeMs: 3200,
      trail1Score: 3,
      trail2Score: 4
    });
    sessionResults.setChairStand({ timeMs: 11000, score: 3, unableToPerform: false });
    fixture.detectChanges();
  };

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
    TestBed.overrideComponent(AppHeaderComponent, {
      set: { imports: [], schemas: [CUSTOM_ELEMENTS_SCHEMA] }
    });
    TestBed.overrideComponent(FinalResultsPage, {
      set: { imports: [AppHeaderComponent], schemas: [CUSTOM_ELEMENTS_SCHEMA] }
    });

    fixture = TestBed.createComponent(FinalResultsPage);
    fixture.detectChanges();

    language = TestBed.inject(LanguageService);
    sessionResults = TestBed.inject(ResultsService);
    root = fixture.nativeElement as HTMLElement;
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('conserva el estado sin datos con su mensaje y su salida al inicio', () => {
    const strings = language.strings();

    expect(text('main h2')).toBe(strings.finalResults.emptyTitle);
    expect(text('.empty-message')).toBe(strings.finalResults.emptyMessage);
    expect(text('footer .primary-action')).toBe(strings.finalResults.emptyStart);
    expect(find('.summary')).toBeNull();
    expect(find('.total-score')).toBeNull();
    expect(count('.exam-progress-step[data-state="pending"]')).toBe(3);
  });

  it('muestra una sola acción dominante y los puntajes como detalle secundario', () => {
    const strings = language.strings();

    completeSession();

    expect(count('.primary-action')).toBe(1);
    expect(text('footer .primary-action')).toBe(strings.finalResults.resetTests);
    expect(text('.total-score')).toBe('11 / 12');
    expect(count('.exam-progress-step[data-state="done"]')).toBe(3);
    expect(find('[aria-current="step"]')).toBeNull();
    expect(count('.summary > div')).toBeGreaterThanOrEqual(5);
    expect(find('.empty-message')).toBeNull();
  });

  it('pide confirmar el reinicio y no borra la sesión al tocar la acción', () => {
    completeSession();
    (find('footer .primary-action') as HTMLElement).click();
    fixture.detectChanges();

    expect(fixture.componentInstance.resetFlow.confirmationVisible()).toBe(true);
    expect(sessionResults.isComplete()).toBe(true);
  });
});
