/**
 * La preferencia «no volver a mostrar» tiene que sobrevivir al reinicio de la aplicación,
 * y su camino de fallo importa más que su camino feliz: si el almacenamiento no responde,
 * la única respuesta honesta es volver a mostrar el aviso. Silenciarlo por un error de
 * lectura escondería el descargo justo cuando no hay forma de saber si el usuario lo leyó.
 *
 * Estas pruebas fijan el contrato:
 *
 * 1. La clave en disco es una sola y no se mezcla con las de idioma y tema.
 * 2. Sin preferencia guardada, o con cualquier valor que no sea el aceptado, se muestra.
 * 3. Guardar deja la clave escrita y la siguiente lectura ya no muestra el aviso.
 * 4. Toda lectura que lance, o un almacenamiento ausente, resuelven «mostrar».
 * 5. Guardar nunca propaga el error: una preferencia que no se pudo escribir no puede
 *    romper el cierre del aviso.
 */
import { TestBed } from '@angular/core/testing';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { stubLocalStorage } from '../testing/local-storage.stub';

import {
  WelcomePreferenceService,
  resolveWelcomeVisible
} from './welcome-preference.service';

/**
 * La clave se fija literalmente: es el contrato con lo que ya quedó guardado en los
 * dispositivos, así que renombrarla es una decisión de migración y no un detalle interno.
 */
const STORAGE_KEY = 'welcome-dismissed';

/** Valor aceptado para «no volver a mostrar». */
const DISMISSED = 'true';

describe('resolveWelcomeVisible', () => {
  it('muestra el aviso cuando no hay nada guardado', () => {
    expect(resolveWelcomeVisible(null)).toBe(true);
  });

  it('oculta el aviso sólo con el valor aceptado', () => {
    expect(resolveWelcomeVisible(DISMISSED)).toBe(false);
  });

  it('trata cualquier otro valor guardado como «mostrar»', () => {
    expect(resolveWelcomeVisible('')).toBe(true);
    expect(resolveWelcomeVisible('false')).toBe(true);
    expect(resolveWelcomeVisible('1')).toBe(true);
    expect(resolveWelcomeVisible('TRUE')).toBe(true);
  });
});

describe('WelcomePreferenceService', () => {
  const service = () => TestBed.inject(WelcomePreferenceService);

  beforeEach(() => {
    stubLocalStorage();
    TestBed.resetTestingModule();
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('expone la clave de almacenamiento que usa', () => {
    expect(service().storageKey).toBe(STORAGE_KEY);
  });

  it('muestra el aviso cuando no hay preferencia guardada', () => {
    expect(service().shouldShow()).toBe(true);
    expect(localStorage.getItem(STORAGE_KEY)).toBeNull();
  });

  it('no muestra el aviso cuando la preferencia está guardada', () => {
    localStorage.setItem(STORAGE_KEY, DISMISSED);

    expect(service().shouldShow()).toBe(false);
  });

  it('guarda la preferencia en su propia clave y la siguiente lectura ya no muestra el aviso', () => {
    service().dismiss();

    expect(localStorage.getItem(STORAGE_KEY)).toBe(DISMISSED);
    expect(service().shouldShow()).toBe(false);

    // Una sola clave escrita: las de idioma y tema siguen intactas y no se duplica nada.
    expect(localStorage.length).toBe(1);
    expect(localStorage.key(0)).toBe(STORAGE_KEY);
  });

  it('muestra el aviso cuando la lectura del almacenamiento lanza', () => {
    vi.stubGlobal('localStorage', {
      getItem: () => {
        throw new Error('almacenamiento no disponible');
      },
      setItem: () => {
        throw new Error('almacenamiento no disponible');
      }
    });

    expect(service().shouldShow()).toBe(true);
  });

  it('muestra el aviso cuando el almacenamiento no está disponible', () => {
    vi.stubGlobal('localStorage', undefined);

    expect(service().shouldShow()).toBe(true);
  });

  it('no propaga el error al guardar una preferencia que no se pudo escribir', () => {
    vi.stubGlobal('localStorage', {
      getItem: () => null,
      setItem: () => {
        throw new Error('almacenamiento lleno');
      }
    });

    expect(() => service().dismiss()).not.toThrow();
    expect(service().shouldShow()).toBe(true);
  });
});
