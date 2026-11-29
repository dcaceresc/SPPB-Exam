/**
 * La pantalla de levantarse de la silla en la dirección «guía paso a paso»: el cronómetro
 * domina, el objetivo de la prueba queda a su lado, el resultado de la prueba anterior se
 * lee en una sola línea de contexto y hay una única acción primaria con, como máximo, un
 * escape secundario. El camino de «no puede realizarlo» y el resumen del resultado se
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
import { ActivatedRoute, convertToParamMap, provideRouter, Router } from '@angular/router';
import { BehaviorSubject } from 'rxjs';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { AppHeaderComponent } from '../app-header.component';
import { FinalResultsPage } from '../final-results/final-results.page';
import { LanguageService } from '../language.service';
import { ResultsService } from '../results.service';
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
  let queryParamMap: BehaviorSubject<ReturnType<typeof convertToParamMap>>;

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
    queryParamMap = new BehaviorSubject(convertToParamMap({}));
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        provideZonelessChangeDetection(),
        { provide: ActivatedRoute, useValue: { queryParamMap } }
      ]
    });
    TestBed.overrideComponent(AppHeaderComponent, {
      set: { imports: [], schemas: [CUSTOM_ELEMENTS_SCHEMA] }
    });
    TestBed.overrideComponent(ChairStandTestPage, {
      set: { imports: [AppHeaderComponent], schemas: [CUSTOM_ELEMENTS_SCHEMA] }
    });

    TestBed.overrideComponent(FinalResultsPage, {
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
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  it('presenta las cinco repeticiones, el objetivo y el cronómetro accesible sin tarjeta', () => {
    const strings = language.strings();

    expect(find('main ion-card')).toBeNull();
    expect(text('main .kicker')).toBe('Chair Stand (5 repetitions)');
    expect(text('main .timer-target')).toBe(`${strings.common.target} ${strings.chairStandTest.scoreRanges.excellent}`);
    expect(find('main [role="timer"]')?.getAttribute('aria-label')).toBe('Elapsed time in seconds');
    expect(find('main [role="timer"]')?.getAttribute('aria-live')).toBe('off');
    expect(text('main [role="timer"] .timer-unit')).toBe('s');
    expect(count('footer .primary-action')).toBe(1);
    expect(count('footer .secondary-action')).toBe(1);
  });

  it('da instrucciones localizadas de inicio y detención durante las repeticiones', () => {
    language.setLanguage('es');
    fixture.detectChanges();
    expect(text('[role="status"]')).toBe('Inicia el cronómetro cuando el paciente comience a levantarse.');

    find('.primary-action')?.click();
    fixture.detectChanges();

    expect(text('[role="status"]')).toBe('Detén el cronómetro cuando se ponga de pie por quinta vez.');
  });

  it('agrupa la cifra y las centésimas en el elemento que declara las cifras estables', () => {
    const number = find('.timer-number');

    expect(number?.textContent?.trim()).toBe('0.00');
    expect(number?.querySelector('.timer-decimal')?.textContent?.trim()).toBe('.00');
  });

  it('muestra el contexto solo con un resultado anterior, incluido cero puntos reales', () => {
    expect(find('.context-line')).toBeNull();

    queryParamMap.next(convertToParamMap({ speedScore: '0' }));
    fixture.detectChanges();
    expect(text('.context-line')).toBe('Speed: 0 / 4');

    queryParamMap.next(convertToParamMap({ speedScore: '4' }));
    fixture.detectChanges();
    expect(text('.context-line')).toBe('Speed: 4 / 4');
    expect(count('main p.context-line')).toBe(1);

    queryParamMap.next(convertToParamMap({ speedScore: '' }));
    fixture.detectChanges();
    expect(find('.context-line')).toBeNull();

    TestBed.inject(ResultsService).setSpeed({
      bestMetersPerSecond: 1.3, trail1TimeMs: 3060, trail2TimeMs: 6000, trail1Score: 4, trail2Score: 3
    });
    fixture.detectChanges();
    expect(text('.context-line')).toBe('Speed: 4 / 4');
  });

  it.each([
    { balance: [1, 1, 1], trials: [2, 4], expectedSpeed: 4, expectedTotal: 7 },
    { balance: [0, 0, 0], trials: [0, 0], expectedSpeed: 0, expectedTotal: 0 }
  ])('usa la sesión, no los puntajes de la URL, para anticipar $expectedTotal / 12', ({
    balance: [sideBySide, semiTandem, tandem], trials: [trail1Score, trail2Score],
    expectedSpeed, expectedTotal
  }) => {
    const results = TestBed.inject(ResultsService);
    const navigate = vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true);
    results.setBalance({ sideBySide, semiTandem, tandem });
    results.setSpeed({
      bestMetersPerSecond: 0, trail1TimeMs: 0, trail2TimeMs: 0, trail1Score, trail2Score
    });
    queryParamMap.next(convertToParamMap({ balanceScore: '4', speedScore: '3', totalScore: '8' }));
    fixture.detectChanges();

    expect.soft(text('.context-line')).toBe(`Speed: ${expectedSpeed} / 4`);
    expect(find('.total-line')).toBeNull();
    find('.secondary-action')?.click();
    fixture.detectChanges();
    expect(text('.score-badge')).toBe('0 / 4');
    expect(text('.total-line')).toBe(`Final Total ${expectedTotal} / 12`);
    expect(results.totalScore()).toBeNull();

    find('.primary-action')?.click();
    expect(navigate).toHaveBeenCalledExactlyOnceWith(['/final-results'], expect.anything());

    const final = TestBed.createComponent(FinalResultsPage);
    final.detectChanges();
    const summary = final.nativeElement as HTMLElement;
    expect(summary.querySelector('.total-score')?.textContent?.trim()).toBe(`${expectedTotal} / 12`);
    expect(summary.querySelector('.summary > div:nth-child(2) dd')?.textContent?.trim()).toBe(
      `${expectedSpeed} / 4`
    );
    expect(results.totalScore()).toBe(expectedTotal);
  });

  it.each([
    {
      route: { sideBySideScore: '1', semiTandemScore: '1', tandemScore: '2', trail1Score: '4', trail2Score: '2' },
      context: 'Speed: 4 / 4', total: '8'
    },
    {
      route: { balanceScore: '1', speedScore: '3', totalScore: '0' },
      context: 'Speed: 3 / 4', total: '0'
    },
    {
      route: { balanceScore: '', speedScore: 'invalid', totalScore: 'invalid',
        sideBySideScore: '0', semiTandemScore: '0', tandemScore: '0', trail1Score: '0', trail2Score: '0' },
      context: 'Speed: 0 / 4', total: '0'
    },
    { route: { balanceScore: '0' }, context: null, total: '—' }
  ])('conserva el contexto y total disponible con sesión incompleta: $route', ({ route, context, total }) => {
    const results = TestBed.inject(ResultsService);
    queryParamMap.next(convertToParamMap(route));
    fixture.detectChanges();
    expect.soft(text('.context-line')).toBe(context);

    find('.secondary-action')?.click();
    fixture.detectChanges();

    expect(text('.total-line')).toBe(`Final Total ${total} / 12`);
    expect(results.hasData()).toBe(false);
    expect(results.totalScore()).toBeNull();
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
    expect(text('.secondary-action')).toBe(strings.common.reset);

    find('.secondary-action')?.click();
    fixture.detectChanges();

    expect(text('.timer-number')).toBe('0.00');
    expect(text('.primary-action')).toBe(strings.common.start);
    expect(text('.secondary-action')).toBe(strings.common.unableToPerform);
  });

  it.each([
    [0, '0.00', '4 / 4'],
    [11190, '11.19', '3 / 4']
  ])('muestra %s ms medidos con su puntaje, incluso sin una primera marca del reloj', (elapsedMs, displayedTime, score) => {
    vi.useFakeTimers({ toFake: ['Date', 'setInterval', 'clearInterval'] });
    expect(find('.score-badge')).toBeNull();

    find('.primary-action')?.click();
    fixture.detectChanges();
    vi.advanceTimersByTime(elapsedMs);
    find('.primary-action')?.click();
    fixture.detectChanges();

    expect(text('.timer-number')).toBe(displayedTime);
    expect(text('.score-badge')).toBe(score);
    expect(text('.primary-action')).toBe(language.strings().common.next);
  });

  it('conserva el camino de «no puede realizarlo» con su puntaje y su acción siguiente', () => {
    const strings = language.strings();

    page.markUnableToPerform();
    fixture.detectChanges();

    expect(text('.score-badge')).toBe('0 / 4');
    expect(text('.score-label')).toBe(strings.chairStandTest.scoreRanges.unable);
    expect(text('.timer-number')).toBe('—');
    expect(find('.timer-unit')).toBeNull();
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
