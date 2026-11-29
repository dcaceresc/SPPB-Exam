/**
 * El servicio de sesión es la única fuente de los resultados que muestra la pantalla
 * final. Estas pruebas fijan las dos respuestas que la pantalla necesita distinguir:
 * «todavía no hay datos» y «ya hay datos de una sección».
 *
 * `ResultsService` sólo depende de `@angular/core`, así que se instancia directamente,
 * sin `TestBed` y sin el mock de Ionic del setup global.
 */
import { describe, expect, it } from 'vitest';

import { ResultsService } from './results.service';

describe('ResultsService', () => {
  it('informa que no hay datos mientras ninguna sección escribió en la sesión', () => {
    const results = new ResultsService();

    expect(results.hasData()).toBe(false);
  });

  it('informa que hay datos y calcula el puntaje de la sección en cuanto el balance escribe', () => {
    const results = new ResultsService();

    results.setBalance({ sideBySide: 1, semiTandem: 1, tandem: 2 });

    expect(results.hasData()).toBe(true);
    expect(results.balance()).toEqual({ sideBySide: 1, semiTandem: 1, tandem: 2 });
    expect(results.balanceScore()).toBe(4);
    expect(results.speed()).toBeNull();
    expect(results.chairStand()).toBeNull();
  });

  it('informa que hay datos y conserva lo escrito por la prueba de velocidad', () => {
    const results = new ResultsService();

    results.setSpeed({
      bestMetersPerSecond: 1.25,
      trail1TimeMs: 3200,
      trail2TimeMs: 3150,
      trail1Score: 4,
      trail2Score: 4
    });

    expect(results.hasData()).toBe(true);
    expect(results.speed()?.bestMetersPerSecond).toBe(1.25);
    expect(results.speed()?.trail1TimeMs).toBe(3200);
    expect(results.speed()?.trail2TimeMs).toBe(3150);
    expect(results.speedScore()).toBe(4);
  });

  it('informa que hay datos y conserva el intento y el puntaje de levantarse de la silla', () => {
    const results = new ResultsService();

    results.setChairStand({ timeMs: 12400, score: 3, unableToPerform: false });

    expect(results.hasData()).toBe(true);
    expect(results.chairStand()?.timeMs).toBe(12400);
    expect(results.chairStandScore()).toBe(3);
    expect(results.unableToPerform()).toBe(false);
  });

  it('expone que el usuario no pudo realizar la prueba cuando la sección lo registra', () => {
    const results = new ResultsService();

    results.setChairStand({ timeMs: 0, score: 0, unableToPerform: true });

    expect(results.unableToPerform()).toBe(true);
    expect(results.chairStandScore()).toBe(0);
  });

  it('suma el total SPPB con las tres secciones escritas', () => {
    const results = new ResultsService();

    results.setBalance({ sideBySide: 1, semiTandem: 1, tandem: 2 });
    results.setSpeed({
      bestMetersPerSecond: 1.25,
      trail1TimeMs: 3200,
      trail2TimeMs: 3150,
      trail1Score: 4,
      trail2Score: 3
    });
    results.setChairStand({ timeMs: 12400, score: 3, unableToPerform: false });

    expect(results.totalScore()).toBe(11);
  });

  it('vuelve a «sin datos» después de limpiar la sesión', () => {
    const results = new ResultsService();

    results.setBalance({ sideBySide: 1, semiTandem: 1, tandem: 2 });
    results.clear();

    expect(results.hasData()).toBe(false);
    expect(results.balance()).toBeNull();
    expect(results.totalScore()).toBeNull();
  });

  it('una sesión incompleta no produce un total SPPB', () => {
    const chairOnly = new ResultsService();
    chairOnly.setChairStand({ timeMs: 12400, score: 3, unableToPerform: false });

    expect(chairOnly.hasData()).toBe(true);
    expect(chairOnly.isComplete()).toBe(false);
    expect(chairOnly.totalScore()).toBeNull();

    const twoOfThree = new ResultsService();
    twoOfThree.setBalance({ sideBySide: 1, semiTandem: 1, tandem: 2 });
    twoOfThree.setSpeed({
      bestMetersPerSecond: 1.25,
      trail1TimeMs: 3200,
      trail2TimeMs: 3150,
      trail1Score: 4,
      trail2Score: 4
    });

    expect(twoOfThree.isComplete()).toBe(false);
    expect(twoOfThree.totalScore()).toBeNull();
  });

  it('con las tres pruebas el total es la suma de las secciones', () => {
    const results = new ResultsService();

    results.setBalance({ sideBySide: 1, semiTandem: 1, tandem: 2 });
    results.setSpeed({
      bestMetersPerSecond: 1.25,
      trail1TimeMs: 3200,
      trail2TimeMs: 3150,
      trail1Score: 4,
      trail2Score: 3
    });
    results.setChairStand({ timeMs: 12400, score: 3, unableToPerform: false });

    expect(results.isComplete()).toBe(true);
    expect(results.totalScore()).toBe(11);
  });
});
