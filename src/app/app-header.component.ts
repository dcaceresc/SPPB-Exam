import { Component, computed, effect, input, output } from '@angular/core';
import { IonButton, IonButtons, IonHeader, IonIcon, IonTitle, IonToolbar } from '@ionic/angular/standalone';
import { addIcons } from 'ionicons';
import { moon, refresh, sunny } from 'ionicons/icons';
import { LanguageSelectorComponent } from './language-selector/language-selector.component';
import { LanguageCode, LanguageService } from './language.service';
import { ThemeService } from './theme.service';

/** Estado de una prueba en el indicador de progreso del examen. */
export type ExamStepState = 'done' | 'current' | 'pending';

/** Una prueba con su número, su nombre del diccionario y el estado que le toca. */
export interface ExamStep {
  number: number;
  name: string;
  state: ExamStepState;
  stateLabel: string;
  /** Marca del punto: la prueba hecha se tacha con un visto; si no, va su número. */
  mark: string;
}

/**
 * Estado de cada paso según la prueba en curso: las anteriores están hechas, la actual
 * corre y las siguientes faltan. Es una función pura para poder fijar la regla sin
 * montar la pantalla.
 */
export function examStepState(number: number, current: number | null): ExamStepState {
  if (current === null || number > current) {
    return 'pending';
  }

  return number === current ? 'current' : 'done';
}

/**
 * Encabezado único de las cuatro pantallas.
 *
 * Antes cada plantilla repetía el bloque `<ion-header>` y las copias ya habían divergido:
 * el reinicio se deshabilitaba mientras la prueba corría en velocidad y silla, pero no en
 * equilibrio, y los botones de icono no tenían nombre accesible. Aquí hay una sola copia:
 * el título y el estado del reinicio entran como entradas, y la pantalla decide qué hacer
 * con cada salida.
 *
 * Los nombres accesibles salen del diccionario y describen la acción, no el icono: el
 * botón de tema muestra un sol o una luna según el tema activo, así que su etiqueta dice
 * a qué tema se cambia y cambia con él.
 */
@Component({
  selector: 'app-header',
  template: `
    <ion-header [translucent]="true">
      <ion-toolbar>
        <ion-buttons slot="start"></ion-buttons>
        <ion-title>{{ title() }}</ion-title>
        <ion-buttons slot="end">
          <ion-button
            class="header-icon-button"
            [attr.aria-label]="themeLabel()"
            (click)="toggleTheme()"
          >
            <ion-icon slot="icon-only" [name]="theme.isDark() ? 'sunny' : 'moon'"></ion-icon>
          </ion-button>
          <app-language-selector></app-language-selector>
          <ion-button
            class="header-icon-button"
            [attr.aria-label]="language.strings().common.resetExam"
            [disabled]="!resetEnabled()"
            (click)="requestReset()"
          >
            <ion-icon slot="icon-only" name="refresh"></ion-icon>
          </ion-button>
        </ion-buttons>
      </ion-toolbar>

      @if (steps().length > 0) {
        <ion-toolbar class="exam-progress-toolbar">
          <nav class="exam-progress" [attr.aria-label]="language.strings().common.examProgress">
            <ol class="exam-progress-list">
              @for (step of steps(); track step.number) {
                <li
                  class="exam-progress-step"
                  [attr.data-state]="step.state"
                  [attr.aria-current]="step.state === 'current' ? 'step' : null"
                >
                  <span class="exam-progress-dot" aria-hidden="true">{{ step.mark }}</span>
                  <span class="exam-progress-name">{{ step.name }}</span>
                  <span class="exam-progress-state">{{ step.stateLabel }}</span>
                </li>
              }
            </ol>
          </nav>
        </ion-toolbar>
      }
    </ion-header>
  `,
  styleUrl: './app-header.component.scss',
  imports: [IonHeader, IonToolbar, IonTitle, IonButtons, IonButton, IonIcon, LanguageSelectorComponent]
})
export class AppHeaderComponent {
  /** Título de la pantalla; cada una pasa el suyo desde el diccionario. */
  readonly title = input.required<string>();

  /**
   * Prueba en curso: 1 equilibrio, 2 velocidad, 3 silla. Una pantalla que no es una
   * prueba —resultados finales— no declara paso y entonces no se muestra el indicador.
   */
  readonly step = input<number | null>(null);

  /**
   * Si el reinicio se puede pedir. Las pantallas lo deshabilitan mientras su prueba
   * está corriendo, porque reiniciar a mitad de una medición borraría la sesión en curso.
   */
  readonly resetEnabled = input(true);

  /** El usuario pidió reiniciar; la pantalla abre su confirmación. */
  readonly resetRequested = output<void>();

  /** El tema cambió y ya está aplicado; la pantalla puede reaccionar si lo necesita. */
  readonly themeToggle = output<void>();

  /** El idioma cambió y ya está aplicado; la pantalla puede reaccionar si lo necesita. */
  readonly languageChange = output<LanguageCode>();

  /** Nombre accesible del botón de tema: la acción que ejecuta, no el icono que muestra. */
  readonly themeLabel = computed(() =>
    this.theme.isDark()
      ? this.language.strings().common.switchToLightTheme
      : this.language.strings().common.switchToDarkTheme
  );

  /**
   * Las tres pruebas con el estado que les toca. Los nombres y los estados salen del
   * diccionario, así que el indicador cambia con el idioma como el resto de la pantalla;
   * el estado también se escribe, no sólo se colorea, para que no dependa del color.
   */
  readonly steps = computed<ExamStep[]>(() => {
    const current = this.step();

    if (current === null) {
      return [];
    }

    const strings = this.language.strings();
    const stateLabels: Record<ExamStepState, string> = {
      done: strings.common.progressDone,
      current: strings.common.progressCurrent,
      pending: strings.common.progressPending
    };
    const names = [strings.common.balance, strings.common.speed, strings.common.chair];

    return names.map((name, index) => {
      const number = index + 1;
      const state = examStepState(number, current);

      return {
        number,
        name,
        state,
        stateLabel: stateLabels[state],
        mark: state === 'done' ? '✓' : String(number)
      };
    });
  });

  /**
   * Último idioma visto. El encabezado aloja el selector, así que es el único lugar que
   * cambia el idioma, y avisa a la pantalla cuando eso pasa. La primera lectura sólo
   * registra el idioma de arranque: no es un cambio.
   */
  private lastLanguage: LanguageCode | null = null;

  constructor(public theme: ThemeService, public language: LanguageService) {
    addIcons({ moon, refresh, sunny });

    effect(() => {
      const current = this.language.currentLanguage();
      const changed = this.lastLanguage !== null && this.lastLanguage !== current;
      this.lastLanguage = current;

      if (changed) {
        this.languageChange.emit(current);
      }
    });
  }

  /** Aplica el tema y avisa; el tema lo guarda `ThemeService`. */
  toggleTheme(): void {
    this.theme.toggle();
    this.themeToggle.emit();
  }

  /** Pide el reinicio sólo si está habilitado: deshabilitado no hay nada que confirmar. */
  requestReset(): void {
    if (!this.resetEnabled()) {
      return;
    }

    this.resetRequested.emit();
  }
}
