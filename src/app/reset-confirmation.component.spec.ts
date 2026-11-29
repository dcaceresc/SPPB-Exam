/**
 * El reinicio del examen pide confirmación explícita. El diálogo de Ionic no sirve en
 * este equipo: su `.alert-wrapper` arranca con `opacity: 0` y sólo lo hace visible la
 * animación de entrada, así que sin animación el usuario ve el fondo pero ningún botón.
 *
 * Estas pruebas fijan el contrato del bloque en página que lo reemplaza: título,
 * mensaje y las dos acciones visibles, botones HTML reales, un nombre accesible por
 * botón, el foco en cancelar al aparecer, y una sola emisión por cada elección.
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

    expect(root.querySelector('ion-button')).toBeNull();
    expect(root.querySelector('ion-alert')).toBeNull();
  });

  it('lleva el foco a cancelar en cuanto aparece', () => {
    expect(document.activeElement).toBe(buttonLabelled(STRINGS.resetConfirmationCancel));
  });

  it('emite la confirmación exactamente una vez al pulsar reiniciar', () => {
    const confirmed = vi.fn();
    const cancelled = vi.fn();
    fixture.componentInstance.confirmed.subscribe(confirmed);
    fixture.componentInstance.cancelled.subscribe(cancelled);

    buttonLabelled(STRINGS.resetConfirmationConfirm).click();

    expect(confirmed).toHaveBeenCalledTimes(1);
    expect(cancelled).not.toHaveBeenCalled();
  });

  it('emite la cancelación al pulsar cancelar y no confirma', () => {
    const confirmed = vi.fn();
    const cancelled = vi.fn();
    fixture.componentInstance.confirmed.subscribe(confirmed);
    fixture.componentInstance.cancelled.subscribe(cancelled);

    buttonLabelled(STRINGS.resetConfirmationCancel).click();

    expect(cancelled).toHaveBeenCalledTimes(1);
    expect(confirmed).not.toHaveBeenCalled();
  });
});
