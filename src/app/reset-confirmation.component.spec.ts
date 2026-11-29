/**
 * El reinicio del examen pide confirmación explícita en un diálogo modal propio. El
 * diálogo de Ionic no sirve en este equipo: su `.alert-wrapper` arranca con
 * `opacity: 0` y sólo lo hace visible la animación de entrada, así que sin animación el
 * usuario ve el fondo pero ningún botón.
 *
 * Estas pruebas fijan el contrato del modal que lo reemplaza:
 *
 * 1. El estado visible es el estado estático: el diálogo declara `opacity: 1` en su
 *    regla base y ningún estilo del componente lo esconde con `opacity: 0`. El fondo es
 *    una capa `position: fixed; inset: 0` sobre toda la ventana, de modo que la página
 *    queda tapada mientras el modal está abierto.
 * 2. Accesibilidad y teclado: `role="alertdialog"`, `aria-modal`, nombre y descripción,
 *    foco inicial en cancelar, Tab y Shift+Tab atrapados, Escape y clic en el fondo
 *    cancelan, y al cerrar el foco vuelve a donde estaba.
 * 3. Una sola emisión por interacción.
 *
 * Ninguna prueba espera fotogramas de animación: el modal se mide por su estado
 * estático, que es justamente el que el defecto original rompía.
 */
import { provideZonelessChangeDetection } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import {
  ResetConfirmationComponent,
  type ResetConfirmationStrings
} from './reset-confirmation.component';

/** Los cuatro textos vienen del diccionario; aquí se usan literalmente para fijarlos. */
const STRINGS: ResetConfirmationStrings = {
  resetConfirmationTitle: '¿Reiniciar el examen?',
  resetConfirmationMessage: 'Se borran todos los resultados de esta sesión y no se puede deshacer.',
  resetConfirmationCancel: 'Cancelar',
  resetConfirmationConfirm: 'Reiniciar'
};

describe('ResetConfirmationComponent', () => {
  let fixture: ComponentFixture<ResetConfirmationComponent>;
  let root: HTMLElement;

  const buttons = () => Array.from(root.querySelectorAll('button'));
  const buttonLabelled = (label: string): HTMLButtonElement => {
    const found = buttons().find(button => button.textContent?.trim() === label);

    if (!found) {
      throw new Error(`No se encontró el botón «${label}»`);
    }

    return found;
  };

  const backdrop = (): HTMLElement => {
    const found = (fixture.nativeElement as HTMLElement).querySelector<HTMLElement>(
      '.reset-confirmation-backdrop'
    );

    if (!found) {
      throw new Error('No se encontró el fondo del diálogo');
    }

    return found;
  };

  /**
   * Estilos que el componente inyecta en el documento. Se leen del `<style>` real que
   * Angular agrega al renderizar, así la prueba mide la hoja de estilos y no una copia.
   */
  const componentStyles = (): string => {
    const sources = Array.from(document.querySelectorAll('style'))
      .map(style => style.textContent ?? '')
      .filter(text => text.includes('reset-confirmation-backdrop'));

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

  const subscription = () => {
    const confirmed = vi.fn();
    const cancelled = vi.fn();
    fixture.componentInstance.confirmed.subscribe(confirmed);
    fixture.componentInstance.cancelled.subscribe(cancelled);

    return { confirmed, cancelled };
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
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({
      imports: [ResetConfirmationComponent],
      providers: [provideZonelessChangeDetection()]
    });

    fixture = TestBed.createComponent(ResetConfirmationComponent);
    fixture.componentRef.setInput('strings', STRINGS);
    fixture.detectChanges();

    root = (fixture.nativeElement as HTMLElement).querySelector('[role="alertdialog"]') as HTMLElement;
  });

  afterEach(() => {
    fixture.destroy();
  });

  it('se anuncia como región de alerta con nombre accesible y muestra los cuatro textos', () => {
    expect(root).not.toBeNull();
    expect(root.getAttribute('role')).toBe('alertdialog');
    expect(root.getAttribute('aria-modal')).toBe('true');

    const title = root.querySelector('h2') as HTMLElement;
    const message = root.querySelector('p') as HTMLElement;

    expect(title.textContent?.trim()).toBe(STRINGS.resetConfirmationTitle);
    expect(message.textContent?.trim()).toBe(STRINGS.resetConfirmationMessage);
    expect(root.getAttribute('aria-labelledby')).toBe(title.id);
    expect(root.getAttribute('aria-describedby')).toBe(message.id);

    expect(buttons().map(button => button.textContent?.trim())).toEqual([
      STRINGS.resetConfirmationCancel,
      STRINGS.resetConfirmationConfirm
    ]);
  });

  it('usa botones HTML reales, con nombre accesible y sin componentes de superposición', () => {
    expect(buttons()).toHaveLength(2);

    for (const button of buttons()) {
      expect(button.tagName).toBe('BUTTON');
      expect(button.getAttribute('type')).toBe('button');
      expect((button.getAttribute('aria-label') ?? '').length).toBeGreaterThan(0);
    }

    const host = fixture.nativeElement as HTMLElement;

    expect(host.querySelector('ion-button')).toBeNull();
    expect(host.querySelector('ion-alert')).toBeNull();
    expect(host.querySelector('ion-backdrop')).toBeNull();
    expect(host.querySelector('ion-modal')).toBeNull();
  });

  it('se ve por su estado estático: fondo fijo a toda la ventana y diálogo opaco por defecto', () => {
    const backdropRule = ruleFor('.reset-confirmation-backdrop');

    expect(backdropRule).toMatch(/position:\s*fixed/);
    expect(backdropRule).toMatch(/inset:\s*0/);
    expect(backdropRule).toMatch(/z-index:\s*\d+/);

    // El estado por defecto del cuadro es visible; ninguna animación es necesaria.
    expect(ruleFor('.reset-confirmation')).toMatch(/opacity:\s*1/);
    expect(componentStyles()).not.toMatch(/opacity:\s*0(?:[;\s}]|$)/);

    // Nada en el DOM oculta el diálogo en línea ni lo aísla de la página.
    for (const element of [backdrop(), root]) {
      expect(element.getAttribute('style')).toBeNull();
      expect(element.hasAttribute('hidden')).toBe(false);
      expect(element.closest('[aria-hidden="true"]')).toBeNull();
    }
  });

  it('mantiene dos objetivos táctiles de 48 px con anillo de foco visible', () => {
    const buttonRule = ruleFor('.reset-confirmation-button');

    expect(buttonRule).toMatch(/min-height:\s*48px/);
    expect(componentStyles()).toMatch(/:focus-visible[^{]*\{[^}]*outline:\s*3px solid/);
  });

  it('lleva el foco a cancelar en cuanto aparece', () => {
    expect(document.activeElement).toBe(buttonLabelled(STRINGS.resetConfirmationCancel));
  });

  it('emite la confirmación exactamente una vez al pulsar reiniciar', () => {
    const { confirmed, cancelled } = subscription();

    buttonLabelled(STRINGS.resetConfirmationConfirm).click();

    expect(confirmed).toHaveBeenCalledTimes(1);
    expect(cancelled).not.toHaveBeenCalled();
  });

  it('emite la cancelación al pulsar cancelar y no confirma', () => {
    const { confirmed, cancelled } = subscription();

    buttonLabelled(STRINGS.resetConfirmationCancel).click();

    expect(cancelled).toHaveBeenCalledTimes(1);
    expect(confirmed).not.toHaveBeenCalled();
  });

  it('cancela con Escape una sola vez y nunca confirma', () => {
    const { confirmed, cancelled } = subscription();

    expect(pressKey('Escape').defaultPrevented).toBe(true);

    expect(cancelled).toHaveBeenCalledTimes(1);
    expect(confirmed).not.toHaveBeenCalled();
  });

  it('cancela una sola vez al pulsar el fondo, fuera del diálogo', () => {
    const { confirmed, cancelled } = subscription();

    backdrop().click();

    expect(cancelled).toHaveBeenCalledTimes(1);
    expect(confirmed).not.toHaveBeenCalled();
  });

  it('no cancela al pulsar dentro del diálogo', () => {
    const { confirmed, cancelled } = subscription();

    root.click();
    (root.querySelector('h2') as HTMLElement).click();
    (root.querySelector('p') as HTMLElement).click();

    expect(cancelled).not.toHaveBeenCalled();
    expect(confirmed).not.toHaveBeenCalled();
  });

  it('atrapa Tab y Shift+Tab dentro del diálogo', () => {
    const cancelButton = buttonLabelled(STRINGS.resetConfirmationCancel);
    const confirmButton = buttonLabelled(STRINGS.resetConfirmationConfirm);

    confirmButton.focus();

    const wrappedForward = pressKey('Tab');

    expect(wrappedForward.defaultPrevented).toBe(true);
    expect(document.activeElement).toBe(cancelButton);

    const insideForward = pressKey('Tab');

    expect(insideForward.defaultPrevented).toBe(false);
    expect(document.activeElement).toBe(cancelButton);

    const wrappedBackward = pressKey('Tab', { shiftKey: true });

    expect(wrappedBackward.defaultPrevented).toBe(true);
    expect(document.activeElement).toBe(confirmButton);
  });

  it('devuelve el foco al elemento que lo tenía antes de abrirse', () => {
    const opener = document.createElement('button');
    opener.type = 'button';
    opener.textContent = 'abrir confirmación';
    document.body.appendChild(opener);
    opener.focus();

    const second = TestBed.createComponent(ResetConfirmationComponent);
    second.componentRef.setInput('strings', STRINGS);
    second.detectChanges();

    const secondRoot = (second.nativeElement as HTMLElement).querySelector(
      '[role="alertdialog"]'
    ) as HTMLElement;
    const secondCancel = Array.from(secondRoot.querySelectorAll('button')).find(
      button => button.textContent?.trim() === STRINGS.resetConfirmationCancel
    ) as HTMLButtonElement;

    expect(document.activeElement).toBe(secondCancel);

    secondCancel.click();

    expect(document.activeElement).toBe(opener);

    second.destroy();
    opener.remove();
  });
});
