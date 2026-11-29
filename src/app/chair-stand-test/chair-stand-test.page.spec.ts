/**
 * La pantalla de levantarse de la silla en la dirección «guía paso a paso»: el cronómetro
 * domina, el objetivo de la prueba queda a su lado, el resultado de la prueba anterior se
 * lee en una sola línea de contexto y hay una única acción primaria con, como máximo, un
 * escape secundario. El camino de «no puede realizarlo» y la tarjeta de resultado se
 * conservan.
 *
 * El indicador de progreso se comprueba aquí porque esta pantalla es la tercera y última
 * prueba: las dos anteriores quedan hechas y ninguna pendiente.
 *
 * La presentación de cifras tabulares vive en la hoja de estilos
 * (`font-variant-numeric: tabular-nums`) y no se puede afirmar sin calcular CSS, así que
 * aquí se fija la estructura que esa regla necesita: la cifra entera y las centésimas
 * cuelgan del mismo elemento `.timer-number`, que es el que declara las cifras estables.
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
import { ChairStandTestPage } from './chair-stand-test.page';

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

describe('ChairStandTestPage guía paso a paso', () => {
  let fixture: ComponentFixture<ChairStandTestPage>;
  let page: ChairStandTestPage;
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
    TestBed.overrideComponent(ChairStandTestPage, {
      set: { imports: [AppHeaderComponent], schemas: [CUSTOM_ELEMENTS_SCHEMA] }
    });

    fixture = TestBed.createComponent(ChairStandTestPage);
    fixture.detectChanges();

    page = fixture.componentInstance;
    language = TestBed.inject(LanguageService);
    root = fixture.nativeElement as HTMLElement;
  });

  afterEach(() => {
    fixture.destroy();
    vi.unstubAllGlobals();
  });

  it('pone el objetivo de la prueba junto al cronómetro', () => {
    const strings = language.strings();

    expect(find('.timer-card-content .timer-number')).not.toBeNull();
    expect(text('.timer-card-content .timer-target')).toBe(
      `${strings.common.target} ${strings.chairStandTest.scoreRanges.excellent}`
    );
  });

  it('agrupa la cifra y las centésimas en el elemento que declara las cifras estables', () => {
    const number = find('.timer-number');

    expect(number?.textContent?.trim()).toBe('0.00');
    expect(number?.querySelector('.timer-decimal')?.textContent?.trim()).toBe('.00');
  });

  it('muestra el resultado de la prueba anterior en una sola línea de contexto', () => {
    page.speedScore.set(4);
    fixture.detectChanges();

    expect(text('.context-line')).toBe('Speed: 4 / 4');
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

  it('conserva el camino de «no puede realizarlo» con su puntaje y su acción siguiente', () => {
    const strings = language.strings();

    page.markUnableToPerform();
    fixture.detectChanges();

    expect(page.chairStandScore()).toBe(0);
    expect(text('.score-label')).toBe(strings.chairStandTest.scoreRanges.unable);
    expect(text('.primary-action')).toBe(strings.common.next);
  });

  it('marca la silla como la prueba en curso en el indicador de progreso', () => {
    const states = Array.from(
      root.querySelectorAll('.exam-progress-step') as NodeListOf<HTMLElement>
    ).map(step => step.getAttribute('data-state'));

    expect(states).toEqual(['done', 'done', 'current']);
    expect(text('.exam-progress-step[data-state="current"] .exam-progress-name')).toBe(
      language.strings().common.chair
    );
  });
});
