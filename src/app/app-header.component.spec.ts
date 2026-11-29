/**
 * Las cuatro pantallas comparten un solo encabezado. Antes cada plantilla repetía el
 * bloque `<ion-header>` y las copias ya habían divergido: el reinicio se deshabilitaba
 * mientras la prueba corría en velocidad y silla, pero no en equilibrio, y los botones
 * de icono se anunciaban sin nombre.
 *
 * Estas pruebas fijan el contrato del encabezado compartido:
 *
 * 1. Muestra el título que recibe, tal cual: la pantalla decide de qué clave del
 *    diccionario sale.
 * 2. El reinicio se emite sólo cuando está habilitado; el estado deshabilitado se
 *    refleja además en el botón.
 * 3. Los botones de icono tienen nombre accesible desde el diccionario y describen la
 *    acción, no el icono: el botón de tema muestra un sol o una luna, así que su
 *    etiqueta cambia con el tema y nunca dice «sunny» ni «moon».
 *
 * El componente se monta con `CUSTOM_ELEMENTS_SCHEMA` y sin importaciones, para medir
 * sólo su plantilla: las etiquetas son atributos del elemento real y las pulsaciones son
 * eventos reales. Por eso esta suite no necesita los componentes de Ionic, sólo que el
 * módulo exista.
 *
 * Los stubs son clases simples y se crean con `vi.hoisted` a propósito: el runner comparte
 * el registro de módulos entre archivos de prueba (`isolate: false`), así que esta factoría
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
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { AppHeaderComponent } from './app-header.component';
import { LanguageService } from './language.service';
import { ThemeService } from './theme.service';

/** `localStorage` no existe en este entorno y los dos servicios lo usan al construirse. */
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

describe('AppHeaderComponent', () => {
  let fixture: ComponentFixture<AppHeaderComponent>;
  let header: AppHeaderComponent;
  let language: LanguageService;
  let theme: ThemeService;
  let root: HTMLElement;

  /** El botón cuyo nombre accesible es `label`; falla si no existe. */
  const iconButton = (label: string): HTMLElement => {
    const found = root.querySelector(`[aria-label="${label}"]`) as HTMLElement | null;

    if (!found) {
      const labels = Array.from(root.querySelectorAll('[aria-label]')).map(element =>
        element.getAttribute('aria-label')
      );
      throw new Error(`No se encontró el botón «${label}»; hay: ${JSON.stringify(labels)}`);
    }

    return found;
  };

  const click = (element: HTMLElement): void => {
    element.dispatchEvent(new MouseEvent('click', { bubbles: true }));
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
      providers: [provideZonelessChangeDetection()]
    });
    TestBed.overrideComponent(AppHeaderComponent, {
      set: { imports: [], schemas: [CUSTOM_ELEMENTS_SCHEMA] }
    });

    fixture = TestBed.createComponent(AppHeaderComponent);
    fixture.componentRef.setInput('title', 'Balance Test');
    fixture.detectChanges();

    header = fixture.componentInstance;
    language = TestBed.inject(LanguageService);
    theme = TestBed.inject(ThemeService);
    root = fixture.nativeElement as HTMLElement;
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('muestra el título que recibe', () => {
    expect(root.querySelector('ion-title')?.textContent?.trim()).toBe('Balance Test');

    fixture.componentRef.setInput('title', 'Prueba de velocidad');
    fixture.detectChanges();

    expect(root.querySelector('ion-title')?.textContent?.trim()).toBe('Prueba de velocidad');
  });

  it('emite el reinicio cuando está habilitado y no lo emite cuando está deshabilitado', () => {
    const reset = vi.fn();
    header.resetRequested.subscribe(reset);

    const enabledButton = iconButton(language.strings().common.resetExam);
    click(enabledButton);

    expect(reset).toHaveBeenCalledTimes(1);

    fixture.componentRef.setInput('resetEnabled', false);
    fixture.detectChanges();

    const disabledButton = iconButton(language.strings().common.resetExam);
    expect((disabledButton as HTMLButtonElement).disabled).toBe(true);

    click(disabledButton);

    expect(reset).toHaveBeenCalledTimes(1);
  });

  it('nombra el botón de tema por la acción, no por el icono, y lo emite al pulsarlo', () => {
    const themeToggle = vi.fn();
    header.themeToggle.subscribe(themeToggle);

    expect(theme.isDark()).toBe(false);

    const labels = () => Array.from(root.querySelectorAll('[aria-label]')).map(element =>
      element.getAttribute('aria-label')
    );

    expect(labels()).not.toContain('moon');
    expect(labels()).not.toContain('sunny');

    click(iconButton(language.strings().common.switchToDarkTheme));
    fixture.detectChanges();

    expect(themeToggle).toHaveBeenCalledTimes(1);
    expect(theme.isDark()).toBe(true);
    expect(iconButton(language.strings().common.switchToLightTheme)).not.toBeNull();
    expect(labels()).not.toContain('sunny');
  });

  it('anuncia el idioma cuando cambia y aloja el selector de idioma', () => {
    const changes: string[] = [];
    header.languageChange.subscribe(code => changes.push(code));

    expect(root.querySelector('app-language-selector')).not.toBeNull();
    expect(changes).toEqual([]);

    language.setLanguage('es');
    fixture.detectChanges();

    expect(changes).toEqual(['es']);
    expect(iconButton(language.strings().common.switchToDarkTheme)).not.toBeNull();
    expect(iconButton(language.strings().common.resetExam)).not.toBeNull();
  });
});
