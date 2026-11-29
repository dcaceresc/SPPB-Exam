/**
 * El setup global (`src/test-setup.ts`) sólo sustituye `IonApp` e `IonRouterOutlet`, pero
 * la página y sus componentes hijos importan más piezas de Ionic. Este mock, local a esta
 * suite, completa el módulo con componentes vacíos para que el grafo de la página se pueda
 * cargar sin Ionic real: las plantillas se montan con `CUSTOM_ELEMENTS_SCHEMA` y sin
 * importaciones, así que los stubs nunca se renderizan.
 *
 * Son clases simples y se crean con `vi.hoisted` a propósito: el runner comparte el
 * registro de módulos entre archivos de prueba (`isolate: false`), así que esta factoría
 * puede ejecutarse mientras otro archivo todavía se está evaluando, y un `import` o un
 * `Component` de este archivo sería un binding que puede no estar inicializado («Cannot
 * access before initialization»).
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
import { provideRouter, Router } from '@angular/router';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { BalanceTestPage } from './balance-test.page';
import { BalanceMeasurementComponent } from './balance-measurement.component';
import { LanguageService } from '../language.service';
import { ResetConfirmationComponent } from '../reset-confirmation.component';
import { ResultsService } from '../results.service';
import { AppHeaderComponent } from '../app-header.component';
import { SideBySideComponent, sideBySideStopOutcome } from './side-by-side/side-by-side.component';
import { SemiTandemComponent } from './semi-tandem/semi-tandem.component';
import { TandemComponent } from './tandem/tandem.component';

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
 * El reinicio borra la sesión, así que la pantalla pide confirmación explícita. El
 * diálogo de superposición de Ionic no se puede usar en el equipo de destino: su
 * `.alert-wrapper` es `opacity: 0` hasta que la animación de entrada la hace visible,
 * y sin animación el usuario no ve ningún botón. Esta suite fija el reemplazo: el
 * modal se muestra al pedir el reinicio, cancelar no toca nada y sólo
 * confirmar borra la sesión.
 *
 * La confirmación la abre el estado compartido de `ResetFlow`, que las cuatro pantallas
 * usan con el mismo nombre: la suite entra por `page.resetFlow.requestReset()` y pulsa
 * los botones reales del modal, como haría el usuario.
 *
 * A diferencia de la suite del sello, aquí sí se monta el componente de confirmación
 * real (el resto de los componentes de la página siguen como elementos vacíos) para
 * pulsar los mismos botones que el usuario vería.
 */
describe('BalanceTestPage confirmación del reinicio', () => {
  let fixture: ComponentFixture<BalanceTestPage>;
  let page: BalanceTestPage;
  let language: LanguageService;
  let sessionResults: ResultsService;

  const confirmationRoot = () =>
    fixture.nativeElement.querySelector('[role="alertdialog"]') as HTMLElement | null;

  const confirmationButton = (label: string): HTMLButtonElement => {
    const root = confirmationRoot();

    if (!root) {
      throw new Error('La confirmación del reinicio no está visible');
    }

    const found = Array.from(root.querySelectorAll('button')).find(
      button => button.textContent?.trim() === label
    );

    if (!found) {
      throw new Error(`No se encontró el botón «${label}»`);
    }

    return found;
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
    vi.stubGlobal(
      'fetch',
      vi.fn(() => Promise.resolve({ ok: true, json: () => Promise.resolve(BUILD_INFO) }))
    );
    stubLocalStorage();

    TestBed.resetTestingModule();
    TestBed.configureTestingModule({
      providers: [provideRouter([]), provideZonelessChangeDetection()]
    });
    TestBed.overrideComponent(BalanceTestPage, {
      set: { imports: [ResetConfirmationComponent], schemas: [CUSTOM_ELEMENTS_SCHEMA] }
    });

    fixture = TestBed.createComponent(BalanceTestPage);
    fixture.detectChanges();

    page = fixture.componentInstance;
    language = TestBed.inject(LanguageService);
    sessionResults = TestBed.inject(ResultsService);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('no muestra la confirmación hasta que se pide el reinicio', () => {
    expect(confirmationRoot()).toBeNull();

    page.resetFlow.requestReset();
    fixture.detectChanges();

    const root = confirmationRoot();
    expect(root).not.toBeNull();
    expect(root?.querySelector('h2')?.textContent?.trim()).toBe(
      language.strings().common.resetConfirmationTitle
    );
    expect(root?.querySelector('p')?.textContent?.trim()).toBe(
      language.strings().common.resetConfirmationMessage
    );
    expect(Array.from(root?.querySelectorAll('button') ?? []).map(button => button.textContent?.trim())).toEqual([
      language.strings().common.resetConfirmationCancel,
      language.strings().common.resetConfirmationConfirm
    ]);
  });

  it('cancelar esconde la confirmación y conserva los resultados de la sesión', () => {
    page.goToSemiTandem(1);
    page.goToTandem(1);
    sessionResults.setBalance({ sideBySide: 1, semiTandem: 1, tandem: 2 });
    const reset = vi.spyOn(page, 'reset');

    page.resetFlow.requestReset();
    fixture.detectChanges();
    confirmationButton(language.strings().common.resetConfirmationCancel).click();
    fixture.detectChanges();

    expect(reset).not.toHaveBeenCalled();
    expect(confirmationRoot()).toBeNull();
    expect(page.sideBySideScore()).toBe(1);
    expect(page.semiTandemScore()).toBe(1);
    expect(page.currentStep()).toBe('tandem');
    expect(sessionResults.balance()).toEqual({ sideBySide: 1, semiTandem: 1, tandem: 2 });
  });

  it('confirmar esconde la confirmación y reinicia la sesión', () => {
    page.goToSemiTandem(1);
    sessionResults.setBalance({ sideBySide: 1, semiTandem: 0, tandem: 0 });

    page.resetFlow.requestReset();
    fixture.detectChanges();
    confirmationButton(language.strings().common.resetConfirmationConfirm).click();
    fixture.detectChanges();

    expect(confirmationRoot()).toBeNull();
    expect(page.sideBySideScore()).toBeNull();
    expect(page.semiTandemScore()).toBeNull();
    expect(page.tandemScore()).toBeNull();
    expect(sessionResults.hasData()).toBe(false);
  });
});

describe('BalanceTestPage canvas de equilibrio', () => {
  let fixture: ComponentFixture<BalanceTestPage>;
  let language: LanguageService;
  let results: ResultsService;
  let router: Router;
  let root: HTMLElement;

  const find = (selector: string) => root.querySelector<HTMLElement>(selector);
  const text = (selector: string) => find(selector)?.textContent?.trim() ?? null;
  const buttons = () => Array.from(root.querySelectorAll<HTMLElement>('footer ion-button'));
  const actions = () => buttons().map(button => button.textContent?.trim());

  function click(label: string) {
    const action = buttons().find(button => button.textContent?.trim() === label);
    if (!action) {
      throw new Error(`No se encontró el botón «${label}»`);
    }
    action.click();
    fixture.detectChanges();
  }

  function tick(milliseconds: number) {
    vi.advanceTimersByTime(milliseconds);
    fixture.detectChanges();
  }

  function completeStance() {
    click('Start');
    tick(9_900);
    expect(text('[role="timer"]')).toBe('9.9 s');
    tick(100);
    expect(text('[role="timer"]')).toBe('10 s');
    expect(actions()).toEqual(['Next', 'Reset']);
    click('Next');
  }

  beforeEach(() => {
    vi.useFakeTimers();
    vi.stubGlobal('matchMedia', vi.fn(() => ({ matches: false })));
    vi.stubGlobal('fetch', vi.fn(() => Promise.resolve({ ok: false })));
    stubLocalStorage();

    TestBed.resetTestingModule();
    TestBed.configureTestingModule({
      providers: [provideRouter([]), provideZonelessChangeDetection()]
    });
    for (const component of [AppHeaderComponent, BalanceMeasurementComponent]) {
      TestBed.overrideComponent(component, {
        set: { imports: [], schemas: [CUSTOM_ELEMENTS_SCHEMA] }
      });
    }
    TestBed.overrideComponent(BalanceTestPage, {
      set: {
        imports: [AppHeaderComponent, SideBySideComponent, SemiTandemComponent, TandemComponent],
        schemas: [CUSTOM_ELEMENTS_SCHEMA]
      }
    });

    language = TestBed.inject(LanguageService);
    language.setLanguage('en');
    results = TestBed.inject(ResultsService);
    router = TestBed.inject(Router);
    vi.spyOn(router, 'navigate').mockResolvedValue(true);
    fixture = TestBed.createComponent(BalanceTestPage);
    fixture.detectChanges();
    root = fixture.nativeElement as HTMLElement;
  });

  afterEach(() => {
    fixture.destroy();
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  it('conserva el encabezado y el progreso localizado, no interactivo y antes de la medición', () => {
    const progress = find('app-header nav[aria-label="Exam progress"]');
    const steps = Array.from(progress?.querySelectorAll('li') ?? []);
    expect(steps.map(step => step.getAttribute('data-state'))).toEqual(['current', 'pending', 'pending']);
    expect(steps.map(step => step.querySelector('.exam-progress-name')?.textContent)).toEqual([
      'Balance', 'Speed', 'Chair Stand'
    ]);
    expect(steps[0].getAttribute('aria-current')).toBe('step');
    expect(progress?.querySelector('button, ion-button, a, [tabindex]')).toBeNull();
    expect(root.firstElementChild?.tagName).toBe('APP-HEADER');
  });

  it.each([
    [1, 'Pies juntos', 'side-by-side', 'Coloca los pies juntos, uno al lado del otro.'],
    [2, 'Semi-tándem', 'semi-tandem', 'Coloca el talón de un pie junto al dedo gordo del otro.'],
    [3, 'Tándem', 'tandem', 'Coloca un pie delante del otro, con el talón tocando la punta.']
  ] as const)('muestra la postura %i en un lienzo sin tarjetas con reloj y acciones accesibles', (number, title, art, hint) => {
    for (let previous = 1; previous < number; previous++) {
      completeStance();
    }
    language.setLanguage('es');
    fixture.detectChanges();

    expect(find('ion-content ion-card, ion-content ion-progress-bar')).toBeNull();
    expect(text('main .stance-progress')).toBe(`Postura ${number} de 3`);
    expect(text('main h2')).toBe(title);
    expect(find('main .balance-stance-image[aria-hidden="true"]')?.getAttribute('style')).toContain(`assets/balance/${art}.svg`);
    expect(text('main [role="timer"][aria-live="off"]')).toBe('0.0 s');
    expect(text('main .timer-target')).toBe('Objetivo: 10 s');
    expect(text('main [role="status"]')).toBe(hint);
    expect(actions()).toEqual(['Iniciar', 'No puede realizarlo']);
    expect(buttons()[0].getAttribute('color')).toBe('primary');
    expect(buttons()[1].getAttribute('fill')).toBe('outline');
    expect(results.balance()).toBeNull();
    expect(router.navigate).not.toHaveBeenCalled();
  });

  it('actualiza el reloj y la ayuda sin anunciar cada décima; descarta la parada accidental', () => {
    expect(text('[role="status"]')).toBe('Place the feet together, side by side.');
    click('Start');
    tick(600);
    expect(text('[role="timer"]')).toBe('0.6 s');
    expect(text('[role="status"]')).toBe('Stop the timer if the patient loses the stance.');
    expect(actions()).toEqual(['Stop']);
    expect(buttons()[0].getAttribute('color')).toBe('primary');

    click('Stop');
    expect(text('[role="timer"]')).toBe('0.0 s');
    expect(text('[role="status"]')).toBe('Place the feet together, side by side.');
    expect(actions()).toEqual(['Start', 'Unable to perform']);
    expect(results.balance()).toBeNull();
    expect(router.navigate).not.toHaveBeenCalled();
  });

  it.each([
    { number: 1, sideBySide: 0, semiTandem: 0 },
    { number: 2, sideBySide: 1, semiTandem: 0 },
    { number: 3, sideBySide: 1, semiTandem: 1 }
  ])('en la postura $number permite reiniciar un intento no realizado sin guardarlo', ({ number, sideBySide, semiTandem }) => {
    for (let previous = 1; previous < number; previous++) {
      completeStance();
    }

    click('Unable to perform');
    expect(text('[role="timer"]')).toBe('—');
    expect(text('[role="status"]')).toBe('Recorded as unable to perform · 0 points');
    expect(actions()).toEqual(['Next', 'Reset']);
    expect(results.balance()).toBeNull();
    expect(router.navigate).not.toHaveBeenCalled();

    click('Reset');
    expect(text('[role="timer"]')).toBe('0.0 s');
    expect(actions()).toEqual(['Start', 'Unable to perform']);
    expect(results.balance()).toBeNull();
    expect(router.navigate).not.toHaveBeenCalled();

    click('Unable to perform');
    click('Next');
    expect(results.balance()).toEqual({ sideBySide, semiTandem, tandem: 0 });
    expect(router.navigate).toHaveBeenCalledExactlyOnceWith(['/speed-test'], {
      queryParams: {
        sideBySideScore: sideBySide,
        semiTandemScore: semiTandem,
        tandemScore: 0,
        balanceScore: sideBySide + semiTandem
      }
    });
  });

  it.each([
    { previousStances: 0, elapsedMs: 1000, sideBySide: 0 },
    { previousStances: 1, elapsedMs: 9990, sideBySide: 1 }
  ])('avanza a velocidad tras una parada temprana a $elapsedMs ms', ({ previousStances, elapsedMs, sideBySide }) => {
    for (let previous = 0; previous < previousStances; previous++) {
      completeStance();
    }

    click('Start');
    tick(elapsedMs);
    click('Stop');
    expect(actions()).toEqual(['Next', 'Reset']);
    expect(results.balance()).toBeNull();
    expect(router.navigate).not.toHaveBeenCalled();

    click('Next');
    expect(results.balance()).toEqual({ sideBySide, semiTandem: 0, tandem: 0 });
    expect(router.navigate).toHaveBeenCalledExactlyOnceWith(['/speed-test'], {
      queryParams: { sideBySideScore: sideBySide, semiTandemScore: 0, tandemScore: 0, balanceScore: sideBySide }
    });
  });

  it('conserva el cierre automático a 10 s y guarda el puntaje anterior del tándem al avanzar', () => {
    completeStance();
    completeStance();
    click('Start');
    tick(3_000);
    click('Stop');
    expect(text('[role="timer"]')).toBe('3.0 s');
    expect(text('[role="status"]')).toBe('Stance recorded.');
    expect(actions()).toEqual(['Next', 'Reset']);
    expect(results.balance()).toBeNull();
    expect(router.navigate).not.toHaveBeenCalled();

    click('Next');
    expect(results.balance()).toEqual({ sideBySide: 1, semiTandem: 1, tandem: 1 });
    expect(router.navigate).toHaveBeenCalledExactlyOnceWith(['/speed-test'], {
      queryParams: { sideBySideScore: 1, semiTandemScore: 1, tandemScore: 1, balanceScore: 3 }
    });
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
