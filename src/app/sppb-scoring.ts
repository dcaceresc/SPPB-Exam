const BALANCE_FULL_MS = 10000;

/** Qué hacer al detener el cronómetro de pies juntos. */
export type SideBySideStopOutcome = 'ignore' | 'unable' | 'advance';

/** Un toque por debajo de este tiempo es accidental y no debe tener efecto. */
export const SIDE_BY_SIDE_ACCIDENTAL_MS = 1000;

/** Tiempo que la prueba mantiene la postura; al alcanzarlo avanza a semi-tándem. */
export const SIDE_BY_SIDE_FULL_MS = BALANCE_FULL_MS;

/** Distingue un toque accidental, una parada temprana y una postura completa. */
export function sideBySideStopOutcome(elapsedMs: number): SideBySideStopOutcome {
  if (elapsedMs < SIDE_BY_SIDE_ACCIDENTAL_MS) {
    return 'ignore';
  }

  return elapsedMs < SIDE_BY_SIDE_FULL_MS ? 'unable' : 'advance';
}

/** Reglas de puntuación; el estado del intento queda en cada prueba. */
export const SppbScoring = {
  sideBySideStopOutcome,

  balanceSectionScore(sideBySide: number, semiTandem: number, tandem: number): number {
    return sideBySide + semiTandem + tandem;
  },

  speedSectionScore(trail1: number, trail2: number): number {
    return Math.max(trail1, trail2);
  },

  totalScore(...sectionScores: number[]): number {
    return sectionScores.reduce((total, score) => total + score, 0);
  },

  semiTandemScore(elapsedMs: number): number {
    return elapsedMs >= BALANCE_FULL_MS ? 1 : 0;
  },

  // No se deduce del puntaje: NaN da 0 puntos pero no satisface la condición de salto.
  semiTandemShouldSkip(elapsedMs: number): boolean {
    return elapsedMs < BALANCE_FULL_MS;
  },

  tandemScore(elapsedMs: number): 0 | 1 | 2 {
    if (elapsedMs >= BALANCE_FULL_MS) return 2;
    if (elapsedMs >= 3000) return 1;
    return 0;
  },

  speedScore(elapsedMs: number): number {
    if (elapsedMs < 4820) return 4;
    if (elapsedMs <= 6200) return 3;
    if (elapsedMs <= 8700) return 2;
    return 1;
  },

  chairStandScore(elapsedMs: number): number {
    if (elapsedMs >= 60000) return 0;

    // Conservar los límites originales sin aplicar el redondeo de la pantalla.
    const seconds = elapsedMs / 1000;
    if (seconds < 11.19) return 4;
    if (seconds <= 13.69) return 3;
    if (seconds <= 16.69) return 2;
    if (seconds <= 59.99) return 1;
    return 0;
  }
};
