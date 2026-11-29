/**
 * El aviso de bienvenida reutiliza el patrón del modal de reinicio y arrastra las mismas
 * reglas duras: el estado visible es el estado estático (sin `opacity: 0` que sólo una
 * animación de entrada pueda corregir), el teclado se queda dentro del cuadro, Escape y
 * el clic en el fondo cierran, y al cerrar el foco vuelve a donde estaba.
 *
 * Además este cuadro tiene dos cosas que el de reinicio no tenía: enlaces a sitios
 * externos, que deben salir al navegador del sistema y no a una vista embebida, y una
 * casilla de «no volver a mostrar», que sólo se guarda al pulsar el botón de cerrar.
 *
 * Las pruebas del arranque comprueban el montaje real desde `AppComponent`: si no hay
 * preferencia el aviso aparece, si la hay no aparece, y un almacenamiento que falla no
 * puede impedir ni el arranque ni el aviso.
 */
import { provideZonelessChangeDetection } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { stubLocalStorage } from '../testing/local-storage.stub';

import { AppComponent } from './app.component';
import { SUPPORT_LINKS } from './support-links';
import {
  WelcomeModalComponent,
  type WelcomeStrings
} from './welcome-modal.component';

/** Los textos vienen del diccionario; aquí se usan literalmente para fijar el contrato. */
const STRINGS: WelcomeStrings = {
  title: 'Sobre esta aplicación',
  purpose:
    'Es una herramienta de uso general para aplicar la prueba SPPB, de código abierto y pensada para cualquiera que la necesite.',
  privacy:
    'No sustituye el criterio clínico y ningún dato sale del dispositivo: los resultados se quedan en esta sesión.',
  supportOptional: 'Apoyar el proyecto es opcional y no cambia nada de la aplicación.',
  supportKoFi: 'Apoyar con Ko-fi',
  supportPaypal: 'Apoyar con PayPal',
  dontShowAgain: 'No volver a mostrar este aviso',
  close: 'Cerrar'
};

/** Clave en disco de la preferencia; se fija literalmente en la prueba del arranque. */
const STORAGE_KEY = 'welcome-dismissed';

describe('WelcomeModalComponent', () => {
  let fixture: ComponentFixture<WelcomeModalComponent>;
  let root: HTMLElement;

  const buttons = () => Array.from(root.querySelectorAll('button'));
  const buttonLabelled = (label: string): HTMLButtonElement => {
    const found = buttons().find(button => button.textContent?.trim() === label);

    if (!found) {
      throw new Error(`No se encontró el botón «${label}»`);
    }

    return found;
  };

  const checkbox = (): HTMLInputElement => {
    const found = root.querySelector<HTMLInputElement>('input[type="checkbox"]');

    if (!found) {
      throw new Error('No se encontró la casilla de no volver a mostrar');
    }

    return found;
  };

  const backdrop = (): HTMLElement => {
    const found = (fixture.nativeElement as HTMLElement).querySelector<HTMLElement>(
      '.welcome-backdrop'
    );

    if (!found) {
      throw new Error('No se encontró el fondo del aviso');
    }

    return found;
  };

  /** Estilos que el componente inyecta en el documento, leídos del `<style>` real. */
  const componentStyles = (): string => {
    const sources = Array.from(document.querySelectorAll('style'))
      .map(style => style.textContent ?? '')
      .filter(text => text.includes('welcome-backdrop'));

    if (sources.length === 0) {
      throw new Error('El componente no inyectó sus estilos en el documento');
    }

    return sources.join('\n');
  };

  /** Una regla CSS del componente, con el atributo de encapsulación opcional. */
  const ruleFor = (selector: string): string => {
    const pattern = new RegExp(
      `${selector.replace('.', '\\.')}\\s*(?:\\[[^\\]]*\\])?\\s*\\{([^}]*)\\}`
    );
    const match = pattern.exec(componentStyles());

    if (!match) {
      throw new Error(`No se encontró la regla de «${selector}»`);
    }

    return match[1];
  };

  const closedEvents = () => {
    const closed = vi.fn();
    fixture.componentInstance.closed.subscribe(closed);

    return closed;
  };

  /** Envía una tecla real al elemento que tiene el foco, sin esperar animación alguna. */
  const pressKey = (
    key: string,
    options: { shiftKey?: boolean; target?: HTMLElement } = {}
  ): KeyboardEvent => {
    const target = options.target ?? (document.activeElement as HTMLElement | null) ?? document.body;
    const event = new KeyboardEvent('keydown', {
      key,
      shiftKey: options.shiftKey ?? false,
      bubbles: true,
      cancelable: true
    });

    target.dispatchEvent(event);

    return event;
  };

  beforeEach(() => {
    vi.spyOn(window, 'open').mockReturnValue({} as Window);

    TestBed.resetTestingModule();
    TestBed.configureTestingModule({
      imports: [WelcomeModalComponent],
      providers: [provideZonelessChangeDetection()]
    });

    fixture = TestBed.createComponent(WelcomeModalComponent);
    fixture.componentRef.setInput('strings', STRINGS);
    fixture.detectChanges();

    root = (fixture.nativeElement as HTMLElement).querySelector('[role="dialog"]') as HTMLElement;
  });

  afterEach(() => {
    fixture.destroy();
    vi.restoreAllMocks();
  });

  it('se anuncia como diálogo modal con nombre y descripción accesibles', () => {
    expect(root).not.toBeNull();
    expect(root.getAttribute('role')).toBe('dialog');
    expect(root.getAttribute('aria-modal')).toBe('true');

    const title = root.querySelector('h2') as HTMLElement;
    const paragraphs = Array.from(root.querySelectorAll('p'));

    expect(title.textContent?.trim()).toBe(STRINGS.title);
    expect(root.getAttribute('aria-labelledby')).toBe(title.id);

    const describedBy = (root.getAttribute('aria-describedby') ?? '').split(' ');

    expect(describedBy).toContain(paragraphs[0].id);
    expect(describedBy).toContain(paragraphs[1].id);
    expect(paragraphs[0].textContent?.trim()).toBe(STRINGS.purpose);
    expect(paragraphs[1].textContent?.trim()).toBe(STRINGS.privacy);
  });

  it('presenta el contenido en el orden pedido: qué es, privacidad, apoyo, casilla y cerrar', () => {
    const sequence = Array.from(root.querySelectorAll('h2, p, button, input')).map(element =>
      element.tagName === 'INPUT'
        ? `input:${(element.closest('label')?.textContent ?? '').trim()}`
        : element.tagName === 'BUTTON'
          ? element.textContent?.trim()
          : `${element.tagName}:${element.textContent?.trim()}`
    );

    expect(sequence).toEqual([
      `H2:${STRINGS.title}`,
      `P:${STRINGS.purpose}`,
      `P:${STRINGS.privacy}`,
      `P:${STRINGS.supportOptional}`,
      STRINGS.supportKoFi,
      STRINGS.supportPaypal,
      `input:${STRINGS.dontShowAgain}`,
      STRINGS.close
    ]);
  });

  it('usa botones HTML reales y una casilla real, sin componentes de superposición', () => {
    // Ko-fi, PayPal y cerrar.
    expect(buttons()).toHaveLength(3);

    for (const button of buttons()) {
      expect(button.tagName).toBe('BUTTON');
      expect(button.getAttribute('type')).toBe('button');
    }

    expect(checkbox().tagName).toBe('INPUT');
    expect(checkbox().type).toBe('checkbox');
    expect((checkbox().closest('label')?.textContent ?? '').trim()).toBe(STRINGS.dontShowAgain);

    const host = fixture.nativeElement as HTMLElement;

    expect(host.querySelector('ion-button')).toBeNull();
    expect(host.querySelector('ion-alert')).toBeNull();
    expect(host.querySelector('ion-backdrop')).toBeNull();
    expect(host.querySelector('ion-modal')).toBeNull();
  });

  it('se ve por su estado estático: fondo fijo a toda la ventana y cuadro opaco por defecto', () => {
    const backdropRule = ruleFor('.welcome-backdrop');

    expect(backdropRule).toMatch(/position:\s*fixed/);
    expect(backdropRule).toMatch(/inset:\s*0/);
    expect(backdropRule).toMatch(/z-index:\s*\d+/);

    // El estado por defecto del cuadro es visible; ninguna animación es necesaria.
    expect(ruleFor('.welcome-modal')).toMatch(/opacity:\s*1/);
    expect(componentStyles()).not.toMatch(/opacity:\s*0(?:[;\s}]|$)/);
    expect(componentStyles()).not.toMatch(/@keyframes|animation:/);

    for (const element of [backdrop(), root]) {
      expect(element.getAttribute('style')).toBeNull();
      expect(element.hasAttribute('hidden')).toBe(false);
      expect(element.closest('[aria-hidden="true"]')).toBeNull();
    }
  });

  it('nunca se pinta encima de la confirmación de reinicio', () => {
    const zIndex = (css: string): number => {
      const match = /z-index:\s*(\d+)/.exec(css);

      if (!match) {
        throw new Error('La capa no declara z-index');
      }

      return Number(match[1]);
    };

    // La confirmación de reinicio usa 900; el aviso queda por debajo de esa capa.
    expect(zIndex(ruleFor('.welcome-backdrop'))).toBeLessThan(900);
  });

  it('mantiene objetivos táctiles de 48 px o más, con anillo de foco visible', () => {
    expect(ruleFor('.welcome-button')).toMatch(/min-height:\s*48px/);
    expect(ruleFor('.welcome-checkbox')).toMatch(/min-height:\s*48px/);
    expect(componentStyles()).toMatch(/:focus-visible[^{]*\{[^}]*outline:\s*3px solid/);
  });

  it('abre Ko-fi en el navegador del sistema, sin vista embebida', () => {
    buttonLabelled(STRINGS.supportKoFi).click();

    expect(window.open).toHaveBeenNthCalledWith(1, SUPPORT_LINKS.koFi, '_system');
    expect(fixture.nativeElement.querySelector('iframe')).toBeNull();
  });

  it('ofrece PayPal con su dirección real y la abre fuera de la aplicación', () => {
    const labels = Array.from(
      fixture.nativeElement.querySelectorAll(
        '.welcome-support-actions button'
      ) as HTMLElement[]
    ).map((element) => element.getAttribute('aria-label'));

    expect(SUPPORT_LINKS.paypal).toBe('https://www.paypal.com/paypalme/dcacerescdev');
    expect(labels).toEqual([STRINGS.supportKoFi, STRINGS.supportPaypal]);

    buttonLabelled(STRINGS.supportPaypal).click();

    expect(window.open).toHaveBeenCalledWith(SUPPORT_LINKS.paypal, '_system');
  });

  it('usa «_blank» como respaldo cuando «_system» no abre nada', () => {
    vi.mocked(window.open).mockReturnValue(null);

    buttonLabelled(STRINGS.supportKoFi).click();

    expect(window.open).toHaveBeenNthCalledWith(1, SUPPORT_LINKS.koFi, '_system');
    expect(window.open).toHaveBeenNthCalledWith(2, SUPPORT_LINKS.koFi, '_blank');
  });

  it('pide no volver a mostrarlo cuando la casilla está marcada y se pulsa cerrar', () => {
    const closed = closedEvents();

    checkbox().click();
    buttonLabelled(STRINGS.close).click();

    expect(closed).toHaveBeenCalledTimes(1);
    expect(closed).toHaveBeenCalledWith({ dontShowAgain: true });
  });

  it('no pide guardar nada cuando se pulsa cerrar sin marcar la casilla', () => {
    const closed = closedEvents();

    buttonLabelled(STRINGS.close).click();

    expect(closed).toHaveBeenCalledTimes(1);
    expect(closed).toHaveBeenCalledWith({ dontShowAgain: false });
  });

  it('cierra con Escape sin guardar la preferencia, aunque la casilla esté marcada', () => {
    const closed = closedEvents();

    checkbox().click();

    expect(pressKey('Escape').defaultPrevented).toBe(true);

    expect(closed).toHaveBeenCalledTimes(1);
    expect(closed).toHaveBeenCalledWith({ dontShowAgain: false });
  });

  it('cierra al pulsar el fondo y no al pulsar dentro del cuadro', () => {
    const closed = closedEvents();

    root.click();
    (root.querySelector('h2') as HTMLElement).click();

    expect(closed).not.toHaveBeenCalled();

    backdrop().click();

    expect(closed).toHaveBeenCalledTimes(1);
    expect(closed).toHaveBeenCalledWith({ dontShowAgain: false });
  });

  it('lleva el foco a cerrar en cuanto aparece', () => {
    expect(document.activeElement).toBe(buttonLabelled(STRINGS.close));
  });

  it('atrapa Tab y Shift+Tab dentro del cuadro, casilla incluida', () => {
    const firstButton = buttonLabelled(STRINGS.supportKoFi);
    const closeButton = buttonLabelled(STRINGS.close);

    // Desde el último control, Tab vuelve al primero.
    const wrappedForward = pressKey('Tab');

    expect(wrappedForward.defaultPrevented).toBe(true);
    expect(document.activeElement).toBe(firstButton);

    // Desde el primero, Shift+Tab vuelve al último.
    const wrappedBackward = pressKey('Tab', { shiftKey: true });

    expect(wrappedBackward.defaultPrevented).toBe(true);
    expect(document.activeElement).toBe(closeButton);

    // La casilla es un paso más dentro del recorrido y no queda fuera del encierro.
    checkbox().focus();

    const forwardFromCheckbox = pressKey('Tab');

    expect(forwardFromCheckbox.defaultPrevented).toBe(false);
    expect(document.activeElement).toBe(checkbox());
  });

  it('trae el foco al cuadro si el teclado estaba fuera', () => {
    (document.activeElement as HTMLElement | null)?.blur();
    document.body.focus();

    const trapped = pressKey('Tab', { target: document.body });

    expect(trapped.defaultPrevented).toBe(true);
    expect(document.activeElement).toBe(buttonLabelled(STRINGS.supportKoFi));
  });

  it('devuelve el foco al elemento que lo tenía antes de abrirse', () => {
    const opener = document.createElement('button');
    opener.type = 'button';
    opener.textContent = 'abrir aviso';
    document.body.appendChild(opener);
    opener.focus();

    const second = TestBed.createComponent(WelcomeModalComponent);
    second.componentRef.setInput('strings', STRINGS);
    second.detectChanges();

    const secondClose = Array.from(
      (second.nativeElement as HTMLElement).querySelectorAll('button')
    ).find(button => button.textContent?.trim() === STRINGS.close) as HTMLButtonElement;

    expect(document.activeElement).toBe(secondClose);

    secondClose.click();

    expect(document.activeElement).toBe(opener);

    second.destroy();
    opener.remove();
  });
});

/**
 * El montaje del aviso en el arranque. Se prueba aquí, con `AppComponent` real, porque lo
 * que importa es el efecto observable —el aviso aparece o no aparece al abrir la
 * aplicación— y no el detalle interno de quién decide.
 */
describe('Aviso de bienvenida al arrancar la aplicación', () => {
  const welcomeDialog = (fixture: ComponentFixture<AppComponent>): HTMLElement | null =>
    (fixture.nativeElement as HTMLElement).querySelector('app-welcome-modal [role="dialog"]');

  const start = (): ComponentFixture<AppComponent> => {
    const fixture = TestBed.createComponent(AppComponent);
    fixture.detectChanges();

    return fixture;
  };

  beforeEach(() => {
    vi.spyOn(window, 'open').mockReturnValue({} as Window);
    stubLocalStorage();

    TestBed.resetTestingModule();
    TestBed.configureTestingModule({
      imports: [AppComponent],
      providers: [provideRouter([]), provideZonelessChangeDetection()]
    });
  });

  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  it('muestra el aviso cuando no hay preferencia guardada', () => {
    const fixture = start();

    expect(welcomeDialog(fixture)).not.toBeNull();
    expect(localStorage.getItem(STORAGE_KEY)).toBeNull();
  });

  it('no muestra el aviso cuando la preferencia está guardada', () => {
    localStorage.setItem(STORAGE_KEY, 'true');

    const fixture = start();

    expect(welcomeDialog(fixture)).toBeNull();
  });

  it('guarda la preferencia al marcar la casilla y cerrar, y el siguiente arranque ya no lo muestra', () => {
    const fixture = start();
    const dialog = welcomeDialog(fixture) as HTMLElement;

    (dialog.querySelector('input[type="checkbox"]') as HTMLInputElement).click();
    (dialog.querySelector('.welcome-close') as HTMLButtonElement).click();

    fixture.detectChanges();

    expect(localStorage.getItem(STORAGE_KEY)).toBe('true');
    expect(welcomeDialog(fixture)).toBeNull();

    // Reinicio simulado: la aplicación se vuelve a montar sobre el mismo almacenamiento.
    const restarted = start();

    expect(welcomeDialog(restarted)).toBeNull();
  });

  it('cerrar sin marcar la casilla no guarda la preferencia y el siguiente arranque sí lo muestra', () => {
    const fixture = start();
    const dialog = welcomeDialog(fixture) as HTMLElement;

    (dialog.querySelector('.welcome-close') as HTMLButtonElement).click();

    fixture.detectChanges();

    expect(localStorage.getItem(STORAGE_KEY)).toBeNull();
    expect(welcomeDialog(fixture)).toBeNull();
    expect(welcomeDialog(start())).not.toBeNull();
  });

  it('muestra el aviso y arranca igual cuando la lectura de la preferencia falla', () => {
    const values = new Map<string, string>();

    vi.stubGlobal('localStorage', {
      getItem: (key: string) => {
        if (key === STORAGE_KEY) {
          throw new Error('almacenamiento no disponible');
        }

        return values.get(key) ?? null;
      },
      setItem: (key: string, value: string) => {
        if (key === STORAGE_KEY) {
          throw new Error('almacenamiento no disponible');
        }

        values.set(key, value);
      },
      removeItem: (key: string) => void values.delete(key),
      clear: () => values.clear(),
      key: (index: number) => Array.from(values.keys())[index] ?? null,
      get length() {
        return values.size;
      }
    });

    const fixture = start();

    expect(welcomeDialog(fixture)).not.toBeNull();
  });

  it('no lo pinta cuando la confirmación de reinicio ya está abierta', () => {
    const resetConfirmation = document.createElement('app-reset-confirmation');
    document.body.appendChild(resetConfirmation);

    try {
      const fixture = start();

      expect(welcomeDialog(fixture)).toBeNull();
    } finally {
      resetConfirmation.remove();
    }
  });
});
