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
 * La plantilla se monta con `CUSTOM_ELEMENTS_SCHEMA` y se mide el marcado propio de la pantalla. El
 * encabezado real sí se monta, con sus importaciones vaciadas, para poder leer el
 * indicador de progreso que la pantalla le pasa.
 */
import { CUSTOM_ELEMENTS_SCHEMA, provideZonelessChangeDetection } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap, provideRouter, Router } from '@angular/router';
import { of } from 'rxjs';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { stubLocalStorage } from '../../testing/local-storage.stub';

import { AppHeaderComponent } from '../app-header.component';
import { LanguageService } from '../language.service';
import { ResultsService } from '../results.service';
import { SpeedTestPage } from './speed-test.page';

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
      providers: [
        provideRouter([]),
        provideZonelessChangeDetection(),
        { provide: ActivatedRoute, useValue: { queryParamMap: of(convertToParamMap({ balanceScore: '3' })) } }
      ]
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
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  it('presenta la distancia, el objetivo y el cronómetro accesible sin tarjeta', () => {
    const strings = language.strings();

    expect(find('main ion-card')).toBeNull();
    expect(text('main .kicker')).toBe('Trial 1 of 2');
    expect(text('main .timer-target')).toBe(`4-Meter Walk · ${strings.common.target} ${strings.speedTest.targetValue}`);
    expect(find('main [role="timer"]')?.getAttribute('aria-label')).toBe('Elapsed time in seconds');
    expect(find('main [role="timer"]')?.getAttribute('aria-live')).toBe('off');
    expect(text('main [role="timer"] .timer-unit')).toBe('s');
    expect(count('footer .primary-action')).toBe(1);
    expect(count('footer .secondary-action')).toBe(1);
  });

  it('da instrucciones localizadas de inicio y detención durante el recorrido', () => {
    language.setLanguage('es');
    fixture.detectChanges();
    expect(text('.kicker')).toBe('Recorrido 1 de 2');
    expect(text('[role="status"]')).toBe('Inicia el cronómetro cuando el paciente comience a caminar.');
    expect(find('[role="timer"]')?.getAttribute('aria-label')).toBe('Tiempo transcurrido en segundos');

    find('.primary-action')?.click();
    fixture.detectChanges();

    expect(text('[role="status"]')).toBe('Detén el cronómetro cuando el pie del paciente cruce la marca.');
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
    expect(text('.secondary-action')).toBe(strings.common.reset);

    find('.secondary-action')?.click();
    fixture.detectChanges();

    expect(text('.timer-number')).toBe('0.0');
    expect(text('.primary-action')).toBe(strings.common.start);
    expect(text('.secondary-action')).toBe(strings.common.unableToPerform);
  });

  it('muestra el tiempo medido del primer recorrido y deja el segundo listo sin iniciarlo', () => {
    vi.useFakeTimers({ toFake: ['Date', 'setInterval', 'clearInterval'] });
    expect(find('.context-line')).toBeNull();

    find('.primary-action')?.click();
    fixture.detectChanges();
    vi.advanceTimersByTime(6210);
    find('.primary-action')?.click();
    fixture.detectChanges();
    expect(text('[role="status"]')).toBe('Time recorded · 2 / 4 points');

    find('.primary-action')?.click();
    vi.advanceTimersByTime(1000);
    fixture.detectChanges();

    expect(text('.timer-number')).toBe('0.0');
    expect(text('.primary-action')).toBe(language.strings().common.start);
    expect(text('.context-line')).toBe('Trial 1: 6.21 s · 2 / 4');
    expect(count('main p.context-line')).toBe(1);
    expect(text('.kicker')).toBe('Trial 2 of 2');
    expect(text('[role="status"]')).toBe('Start the timer when the patient begins walking.');

    find('.primary-action')?.click();
    vi.advanceTimersByTime(1050);
    fixture.detectChanges();

    expect(text('.timer-number')).toBe('1.0');
    expect(text('.primary-action')).toBe(language.strings().common.stop);
    expect(text('.context-line')).toBe('Trial 1: 6.21 s · 2 / 4');
  });

  it('registra el tiempo exacto aunque el último tic del cronómetro llegue antes de detenerlo', () => {
    vi.useFakeTimers({ toFake: ['Date', 'setInterval', 'clearInterval'] });

    find('.primary-action')?.click();
    fixture.detectChanges();
    vi.advanceTimersByTime(6250);
    find('.primary-action')?.click();
    fixture.detectChanges();

    // La pantalla redondea a una décima, pero lo guardado es el reloj real, no el último tic.
    expect(text('.timer-number')).toBe('6.2');
    expect(page.trail1TimeMs()).toBe(6250);
    expect(page.trail1MetersPerSecond()).toBe(0.64);

    find('.primary-action')?.click();
    fixture.detectChanges();

    expect(text('.context-line')).toBe('Trial 1: 6.25 s · 2 / 4');
  });

  it('envía el mejor de dos recorridos distintos y suma una sola vez el puntaje de velocidad', () => {
    vi.useFakeTimers({ toFake: ['Date', 'setInterval', 'clearInterval'] });
    const navigate = vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true);

    const clickPrimary = () => {
      find('.primary-action')?.click();
      fixture.detectChanges();
    };

    clickPrimary();
    vi.advanceTimersByTime(6210);
    clickPrimary();
    expect(text('[role="status"]')).toBe('Time recorded · 2 / 4 points');
    clickPrimary();
    clickPrimary();
    vi.advanceTimersByTime(3000);
    clickPrimary();
    expect(text('[role="status"]')).toBe('Time recorded · 4 / 4 points');
    clickPrimary();

    expect(navigate).toHaveBeenCalledExactlyOnceWith(['/chair-stand-test'], {
      queryParams: {
        sideBySideScore: 0, semiTandemScore: 0, tandemScore: 0,
        trail1Score: 2, trail2Score: 4, trail1MetersPerSecond: 0.64, trail2MetersPerSecond: 1.33,
        balanceScore: 3, speedScore: 4, totalScore: 7
      }
    });
    expect(TestBed.inject(ResultsService).speedScore()).toBe(4);
  });

  it('registra cero milisegundos cronometrados como cuatro puntos, no como un intento pendiente o no realizado', () => {
    vi.useFakeTimers({ toFake: ['Date', 'setInterval', 'clearInterval'] });
    expect(page.currentTrailCompleted()).toBe(false);

    find('.primary-action')?.click();
    fixture.detectChanges();
    find('.primary-action')?.click();
    fixture.detectChanges();

    expect(text('.timer-number')).toBe('0.0');
    expect(text('[role="status"]')).toBe('Time recorded · 4 / 4 points');
    expect(page.trail1TimeMs()).toBe(0);
    expect(page.trail1Score()).toBe(4);
  });

  it('pasa a la silla sin ofrecer el segundo recorrido si el paciente no puede realizar el primero', () => {
    const strings = language.strings();
    const navigate = vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true);

    find('.secondary-action')?.click();
    fixture.detectChanges();

    expect(text('[role="status"]')).toBe(strings.speedTest.unableState);
    expect(text('.timer-number')).toBe('—');
    expect(find('.timer-unit')).toBeNull();
    expect(text('.primary-action')).toBe(strings.common.next);
    expect(navigate).not.toHaveBeenCalled();

    find('.primary-action')?.click();
    fixture.detectChanges();

    expect(text('.kicker')).toBe('Trial 1 of 2');
    expect(navigate).toHaveBeenCalledExactlyOnceWith(['/chair-stand-test'], {
      queryParams: {
        sideBySideScore: 0, semiTandemScore: 0, tandemScore: 0,
        trail1Score: 0, trail2Score: 0, trail1MetersPerSecond: 0, trail2MetersPerSecond: 0,
        balanceScore: 3, speedScore: 0, totalScore: 3
      }
    });
    expect(TestBed.inject(ResultsService).speedScore()).toBe(0);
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
