import { Component, computed, signal, viewChild } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import {
  IonContent
} from '@ionic/angular/standalone';
import { AppHeaderComponent } from '../app-header.component';
import { interpolate, LanguageService } from '../language.service';
import { ResetConfirmationComponent } from '../reset-confirmation.component';
import { ResetFlow } from '../reset-flow';
import { ResultsService } from '../results.service';
import { SppbScoring } from '../sppb-scoring';
import { SideBySideComponent } from './side-by-side/side-by-side.component';
import { SemiTandemComponent } from './semi-tandem/semi-tandem.component';
import { TandemComponent } from './tandem/tandem.component';

/** Identidad del build que la app muestra en pantalla. */
export interface BuildInfo {
  version: string;
  versionCode: number;
  commit: string;
  buildDate: string;
}

/**
 * Sello por defecto: la pantalla nunca depende de que el archivo generado exista,
 * así que un clon sin build-info sigue mostrando la pantalla completa.
 */
const DEFAULT_BUILD_INFO: BuildInfo = {
  version: 'dev',
  versionCode: 0,
  commit: 'dev',
  buildDate: 'dev'
};

/** Asset generado por `scripts/build-info.mjs` y leído en tiempo de ejecución. */
const BUILD_INFO_URL = 'assets/build-info.json';

function textOr(value: unknown, fallback: string): string {
  return typeof value === 'string' && value.length > 0 ? value : fallback;
}

function normalizeBuildInfo(raw: unknown): BuildInfo {
  if (typeof raw !== 'object' || raw === null) {
    return DEFAULT_BUILD_INFO;
  }

  const data = raw as Record<string, unknown>;

  return {
    version: textOr(data['version'], DEFAULT_BUILD_INFO.version),
    versionCode: typeof data['versionCode'] === 'number' ? data['versionCode'] : DEFAULT_BUILD_INFO.versionCode,
    commit: textOr(data['commit'], DEFAULT_BUILD_INFO.commit),
    buildDate: textOr(data['buildDate'], DEFAULT_BUILD_INFO.buildDate)
  };
}

/** Orden de las tres posturas del balance, que es el que muestra la guía. */
const STANCE_NUMBERS: Record<'side-by-side' | 'semi-tandem' | 'tandem', number> = {
  'side-by-side': 1,
  'semi-tandem': 2,
  tandem: 3
};

const STANCE_TOTAL = 3;

@Component({
  selector: 'app-balance-test',
  templateUrl: './balance-test.page.html',
  styleUrls: ['./balance-test.page.scss'],
  imports: [
    IonContent,
    AppHeaderComponent,
    ResetConfirmationComponent,
    SideBySideComponent, SemiTandemComponent, TandemComponent
  ]
})
export class BalanceTestPage {

  private readonly stanceImageSources = [
    'assets/balance/side-by-side.svg',
    'assets/balance/semi-tandem.svg',
    'assets/balance/tandem.svg'
  ];

  private preloadedStanceImages: HTMLImageElement[] = [];

  readonly buildInfo = signal<BuildInfo>(DEFAULT_BUILD_INFO);
  readonly version = computed(() => this.buildInfo().version);
  readonly commit = computed(() => this.buildInfo().commit.slice(0, 7));
  readonly buildDate = computed(() => this.buildInfo().buildDate.slice(0, 10));

  currentStep = signal<'side-by-side' | 'semi-tandem' | 'tandem' | ''>('side-by-side');
  sideBySideScore = signal<number | null>(null);
  semiTandemScore = signal<number | null>(null);
  tandemScore = signal<number | null>(null);
  sectionScore = computed(() =>
    SppbScoring.balanceSectionScore(this.sideBySideScore() ?? 0, this.semiTandemScore() ?? 0, this.tandemScore() ?? 0)
  );

  /**
   * Estado de la confirmación del reinicio. Cada paso del balance lleva su propio
   * cronómetro, así que el «está corriendo» del encabezado sale del paso que está
   * montado: reiniciar a mitad de una medición borraría la sesión en curso.
   */
  readonly resetFlow = new ResetFlow(() => this.reset());

  private readonly sideBySideStep = viewChild(SideBySideComponent);
  private readonly semiTandemStep = viewChild(SemiTandemComponent);
  private readonly tandemStep = viewChild(TandemComponent);

  /** `true` mientras el paso montado tiene su cronómetro en marcha. */
  readonly testRunning = computed(() =>
    [this.sideBySideStep(), this.semiTandemStep(), this.tandemStep()].some(step => step?.running() === true)
  );

  /**
   * En qué postura va la prueba, en una sola línea: la guía dice qué toca ahora en lugar de
   * mostrar la tabla de puntajes que competía con el cronómetro.
   */
  readonly stanceProgress = computed(() => {
    const step = this.currentStep();

    if (step === '') {
      return '';
    }

    return interpolate(this.language.strings().balanceTest.stanceProgress, {
      current: STANCE_NUMBERS[step],
      total: STANCE_TOTAL
    });
  });

  constructor(
    private router: Router,
    private route: ActivatedRoute,
    private sessionResults: ResultsService,
    public language: LanguageService
  ) {
    this.preloadStanceImages();
    void this.loadBuildInfo();

    this.route.queryParamMap.subscribe(params => {
      if (params.get('restart') === '1') {
        this.reset();
      }
    });
  }

  goToSemiTandem(score: number) {
    this.sideBySideScore.set(score);
    this.currentStep.set('semi-tandem');
  }

  goToTandem(score: number) {
    this.semiTandemScore.set(score);
    this.currentStep.set('tandem');
  }

  saveTandemResult(score: number) {
    this.tandemScore.set(score);
    this.goToSpeedTest();
  }

  goToSpeedTest() {
    this.sessionResults.setBalance({
      sideBySide: this.sideBySideScore() ?? 0,
      semiTandem: this.semiTandemScore() ?? 0,
      tandem: this.tandemScore() ?? 0
    });

    this.router.navigate(['/speed-test'], {
      queryParams: {
        sideBySideScore: this.sideBySideScore() ?? 0,
        semiTandemScore: this.semiTandemScore() ?? 0,
        tandemScore: this.tandemScore() ?? 0,
        balanceScore: this.sectionScore()
      }
    });
  }

  /**
   * Borra la sesión y vuelve al primer paso. Lo llama la confirmación del reinicio
   * (ver `ResetFlow`), nunca un botón por sí mismo.
   */
  reset() {
    this.currentStep.set('');
    this.sideBySideScore.set(null);
    this.semiTandemScore.set(null);
    this.tandemScore.set(null);
    this.sessionResults.clear();

    setTimeout(() => {
      this.currentStep.set('side-by-side');
    }, 0);
  }

  private preloadStanceImages() {
    this.preloadedStanceImages = this.stanceImageSources.map((source) => {
      const image = new Image();
      image.src = source;
      return image;
    });
  }

  private async loadBuildInfo(): Promise<void> {
    try {
      const response = await fetch(BUILD_INFO_URL);

      if (!response.ok) {
        return;
      }

      this.buildInfo.set(normalizeBuildInfo(await response.json()));
    } catch {
      // El sello es informativo: si el asset falta o no se puede leer, se mantiene el valor por defecto.
    }
  }
}
