/**
 * La pantalla de velocidad en la dirección «guía paso a paso»: el cronómetro domina, el
 * objetivo de la prueba queda a su lado, el recorrido anterior se lee en una sola línea de
 * contexto y hay una única acción primaria con, como máximo, un escape secundario. El
 * camino de «no puede realizarlo» se conserva.
 *
 * Estas pruebas fijan esas reglas sobre la plantilla y sobre el comportamiento que ya
 * existía; no cambian el puntaje. El indicador de progreso se comprueba aquí porque cada
 * pantalla declara en qué paso está: la prueba en curso en velocidad es la segunda.
 *
 * La presentación de cifras tabulares vive en la hoja de estilos
 * (`font-variant-numeric: tabular-nums`) y no se puede afirmar sin calcular CSS, así que
 * aquí se fija la estructura que esa regla necesita: la cifra entera y los decimales
 * cuelgan del mismo elemento `.timer-number`, que es el que declara las cifras estables.
 *
 * El mock de Ionic es el mismo patrón que usan las otras suites de página: la plantilla se
 * monta con `CUSTOM_ELEMENTS_SCHEMA` y se mide el marcado propio de la pantalla. El
 * encabezado real sí se monta, con sus importaciones vaciadas, para poder leer el
 * indicador de progreso que la pantalla le pasa.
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
import { SpeedTestPage } from './speed-test.page';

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

describe('SpeedTestPage guía paso a paso', () => {
  let fixture: ComponentFixture<SpeedTestPage>;
  let page: SpeedTestPage;
  let language: LanguageService;
  let root: HTMLElement;

  const find = <T extends HTMLElement>(selector: string): T | null => root.querySelector(selector);
  const text = (selector: string): string | null => find(selector)?.textContent?.trim() ?? null;
  const count = (selector: string): number => root.querySelectorAll(selector).length;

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
    TestBed.overrideComponent(SpeedTestPage, {
      set: { imports: [AppHeaderComponent], schemas: [CUSTOM_ELEMENTS_SCHEMA] }
    });

    fixture = TestBed.createComponent(SpeedTestPage);
    fixture.detectChanges();

    page = fixture.componentInstance;
    language = TestBed.inject(LanguageService);
    root = fixture.nativeElement as HTMLElement;
  });

  afterEach(() => {
    fixture.destroy();
    vi.unstubAllGlobals();
  });

  it('pone el objetivo del recorrido junto al cronómetro', () => {
    const strings = language.strings();

    expect(find('.timer-card-content .timer-number')).not.toBeNull();
    expect(text('.timer-card-content .timer-target')).toBe(
      `${strings.common.target} ${strings.speedTest.targetValue}`
    );
  });

  it('agrupa la cifra y los decimales en el elemento que declara las cifras estables', () => {
    const number = find('.timer-number');

    expect(number).not.toBeNull();
    expect(number?.textContent?.trim()).toBe('0.0');
    expect(number?.querySelector('.timer-decimal')?.textContent?.trim()).toBe('.0');
  });

  it('muestra una sola acción primaria y como máximo un escape secundario en cada estado', () => {
    const strings = language.strings();

    expect(count('.primary-action')).toBe(1);
    expect(count('.secondary-action')).toBe(1);
    expect(text('.primary-action')).toBe(strings.common.start);
    expect(text('.secondary-action')).toBe(strings.common.unableToPerform);

    page.start();
    fixture.detectChanges();

    expect(count('.primary-action')).toBe(1);
    expect(count('.secondary-action')).toBe(1);
    expect(text('.primary-action')).toBe(strings.common.stop);

    page.stop();
    fixture.detectChanges();

    expect(count('.primary-action')).toBe(1);
    expect(count('.secondary-action')).toBe(1);
    expect(text('.primary-action')).toBe(strings.common.next);
  });

  it('muestra el resultado del recorrido anterior en una sola línea de contexto', () => {
    expect(find('.context-line')).toBeNull();

    page.trail1Score.set(3);
    page.trail1TimeMs.set(6200);
    page.goToNextStage();
    fixture.detectChanges();

    expect(text('.context-line')).toBe('Trial 1: 6.20 s · 3 / 4');
    expect(find('.context-line')?.tagName).toBe('P');
  });

  it('conserva el camino de «no puede realizarlo» con su texto y su acción siguiente', () => {
    const strings = language.strings();

    page.markUnableToPerform();
    fixture.detectChanges();

    expect(text('.unable-line')).toBe(strings.speedTest.unableState);
    expect(text('.primary-action')).toBe(strings.common.next);
  });

  it('marca la velocidad como la prueba en curso en el indicador de progreso', () => {
    const states = Array.from(
      root.querySelectorAll('.exam-progress-step') as NodeListOf<HTMLElement>
    ).map(step => step.getAttribute('data-state'));

    expect(states).toEqual(['done', 'current', 'pending']);
    expect(text('.exam-progress-step[data-state="current"] .exam-progress-name')).toBe(
      language.strings().common.speed
    );
  });

  it('deshabilita el reinicio del encabezado mientras el cronómetro corre', () => {
    const resetButton = () =>
      find(`[aria-label="${language.strings().common.resetExam}"]`) as HTMLElement & {
        disabled?: boolean;
      };

    expect(resetButton()?.disabled).not.toBe(true);

    page.start();
    fixture.detectChanges();

    expect(resetButton()?.disabled).toBe(true);
  });
});
