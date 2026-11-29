import { Injectable, computed, signal } from '@angular/core';
import { SppbScoring } from './sppb-scoring';

/** Puntajes de las tres posturas de la prueba de balance. */
export interface BalanceResults {
  sideBySide: number;
  semiTandem: number;
  tandem: number;
}

/** Resultados de la prueba de velocidad: mejor valor y los dos recorridos. */
export interface SpeedResults {
  bestMetersPerSecond: number;
  trail1TimeMs: number;
  trail2TimeMs: number;
  trail1Score: number;
  trail2Score: number;
}

/** Resultado de levantarse de la silla, incluido si el usuario no pudo realizarlo. */
export interface ChairStandResults {
  timeMs: number;
  score: number;
  unableToPerform: boolean;
}

/**
 * Resultados de la sesión en curso, guardados fuera de la URL.
 *
 * Es la fuente de la pantalla de resultados finales: un enlace directo, una recarga o
 * el cierre del proceso dejan la sesión sin datos, y la pantalla lo dice en lugar de
 * mostrar `0 / 12`. Las secciones empiezan en `null` y cada prueba escribe la suya
 * cuando avanza, así que una sección nunca aparece con un cero inventado.
 */
@Injectable({ providedIn: 'root' })
export class ResultsService {
  private readonly balanceResults = signal<BalanceResults | null>(null);
  private readonly speedResults = signal<SpeedResults | null>(null);
  private readonly chairStandResults = signal<ChairStandResults | null>(null);

  readonly balance = this.balanceResults.asReadonly();
  readonly speed = this.speedResults.asReadonly();
  readonly chairStand = this.chairStandResults.asReadonly();

  /** Hay datos en cuanto una prueba escribió su sección. */
  readonly hasData = computed(
    () => this.balanceResults() !== null || this.speedResults() !== null || this.chairStandResults() !== null
  );

  readonly balanceScore = computed(() => {
    const balance = this.balanceResults();
    return balance ? SppbScoring.balanceSectionScore(balance.sideBySide, balance.semiTandem, balance.tandem) : null;
  });

  readonly speedScore = computed(() => {
    const speed = this.speedResults();
    return speed ? SppbScoring.speedSectionScore(speed.trail1Score, speed.trail2Score) : null;
  });

  readonly chairStandScore = computed(() => this.chairStandResults()?.score ?? null);

  /** El usuario no pudo realizar la prueba de levantarse de la silla. */
  readonly unableToPerform = computed(() => this.chairStandResults()?.unableToPerform ?? false);

  /** Las tres pruebas escribieron su sección: sólo entonces existe un resultado SPPB. */
  readonly isComplete = computed(
    () =>
      this.balanceResults() !== null && this.speedResults() !== null && this.chairStandResults() !== null
  );

  /**
   * Total SPPB de la sesión; `null` mientras falte alguna de las tres pruebas.
   *
   * Un total parcial se leería como el resultado del examen, así que una sesión
   * incompleta, por ejemplo tras morir el proceso a mitad del flujo, nunca produce
   * un puntaje: la pantalla final muestra el estado sin resultados.
   */
  readonly totalScore = computed(() => {
    const balance = this.balanceScore();
    const speed = this.speedScore();
    const chairStand = this.chairStandScore();
    return balance === null || speed === null || chairStand === null
      ? null
      : SppbScoring.totalScore(balance, speed, chairStand);
  });

  setBalance(results: BalanceResults): void {
    this.balanceResults.set({ ...results });
  }

  setSpeed(results: SpeedResults): void {
    this.speedResults.set({ ...results });
  }

  setChairStand(results: ChairStandResults): void {
    this.chairStandResults.set({ ...results });
  }

  /** Devuelve la sesión a «todavía no hay resultados». */
  clear(): void {
    this.balanceResults.set(null);
    this.speedResults.set(null);
    this.chairStandResults.set(null);
  }
}
