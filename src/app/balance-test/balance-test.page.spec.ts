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
import { provideRouter } from '@angular/router';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { BalanceTestPage } from './balance-test.page';
import { LanguageService } from '../language.service';
import { ResetConfirmationComponent } from '../reset-confirmation.component';
import { ResultsService } from '../results.service';
import { AppHeaderComponent } from '../app-header.component';
import { SideBySideComponent, sideBySideStopOutcome } from './side-by-side/side-by-side.component';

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

/**
 * La pantalla de balance en la dirección «guía paso a paso»: el indicador de progreso
 * marca esta prueba como la que corre ahora, el objetivo de la postura queda junto al
 * cronómetro dentro del paso montado y hay una única acción primaria con su escape
 * secundario. La línea que dice en qué postura va reemplaza la tabla de puntajes que
 * competía con el cronómetro.
 *
 * El paso montado se mide de verdad —el componente de pies juntos se monta con sus
 * importaciones vaciadas— porque el cronómetro y su objetivo viven ahí, y una prueba que
 * sólo mirara la página no vería el número que domina la pantalla.
 */
describe('BalanceTestPage guía paso a paso', () => {
  let fixture: ComponentFixture<BalanceTestPage>;
  let page: BalanceTestPage;
  let language: LanguageService;
  let root: HTMLElement;

  const find = <T extends HTMLElement>(selector: string): T | null => root.querySelector(selector);
  const text = (selector: string): string | null => find(selector)?.textContent?.trim() ?? null;

  const stepStates = (): (string | null)[] =>
    Array.from(root.querySelectorAll('.exam-progress-step') as NodeListOf<HTMLElement>).map(step =>
      step.getAttribute('data-state')
    );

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
    TestBed.overrideComponent(AppHeaderComponent, {
      set: { imports: [], schemas: [CUSTOM_ELEMENTS_SCHEMA] }
    });
    TestBed.overrideComponent(SideBySideComponent, {
      set: { imports: [], schemas: [CUSTOM_ELEMENTS_SCHEMA] }
    });
    TestBed.overrideComponent(BalanceTestPage, {
      set: {
        imports: [AppHeaderComponent, SideBySideComponent],
        schemas: [CUSTOM_ELEMENTS_SCHEMA]
      }
    });

    fixture = TestBed.createComponent(BalanceTestPage);
    fixture.detectChanges();

    page = fixture.componentInstance;
    language = TestBed.inject(LanguageService);
    root = fixture.nativeElement as HTMLElement;
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('marca el balance como la prueba en curso en el indicador de progreso', () => {
    expect(stepStates()).toEqual(['current', 'pending', 'pending']);
    expect(text('.exam-progress-step[data-state="current"] .exam-progress-name')).toBe(
      language.strings().common.balance
    );
  });

  it('dice en una sola línea en qué postura va', () => {
    expect(text('.stance-progress')).toBe('Stance 1 of 3');

    page.goToSemiTandem(1);
    fixture.detectChanges();

    expect(text('.stance-progress')).toBe('Stance 2 of 3');
  });

  it('pone el objetivo de la postura junto al cronómetro del paso montado', () => {
    const strings = language.strings();

    expect(find('.timer-card-content .timer-number')).not.toBeNull();
    expect(text('.timer-card-content .timer-target')).toBe(
      `${strings.common.target} ${strings.balanceTest.targetValue}`
    );
  });

  it('muestra una sola acción primaria y un solo escape secundario en el paso montado', () => {
    const buttons = Array.from(
      root.querySelectorAll('app-side-by-side ion-button') as NodeListOf<HTMLElement>
    );
    const secondary = buttons.filter(button => button.getAttribute('fill') === 'outline');
    const primary = buttons.filter(button => button.getAttribute('fill') !== 'outline');

    expect(primary.length).toBe(1);
    expect(secondary.length).toBe(1);
    expect(primary[0].textContent?.trim()).toBe(language.strings().common.start);
    expect(secondary[0].textContent?.trim()).toBe(language.strings().common.unableToPerform);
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
