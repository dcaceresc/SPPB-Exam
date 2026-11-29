import { Component } from '@angular/core';
import { IonButton, IonItem, IonLabel, IonList, IonPopover } from '@ionic/angular/standalone';
import { LanguageCode, LanguageService } from '../language.service';

@Component({
  selector: 'app-language-selector',
  template: `
    <ion-button
      [id]="triggerId"
      fill="clear"
      class="language-button"
      [attr.aria-label]="language.strings().common.languageSelector"
    >
      <span class="flag">{{ language.selectedOption().flag }}</span>
    </ion-button>

    <ion-popover #popover [trigger]="triggerId" triggerAction="click" alignment="end">
      <ng-template>
        <ion-list lines="none" class="language-list">
          @for (option of language.options; track option.code) {
            <ion-item
              [button]="true"
              detail="false"
              class="language-option"
              [class.is-selected]="language.currentLanguage() === option.code"
              (click)="selectLanguage(option.code, popover)"
            >
              <ion-label>{{ option.flag }} {{ option.label }}</ion-label>
            </ion-item>
          }
        </ion-list>
      </ng-template>
    </ion-popover>
  `,
  styles: [`
    :host {
      display: inline-flex;
      align-items: center;
    }

    .language-button {
      min-width: 48px;
      min-height: 48px;
      font-size: 1.1rem;
    }

    .flag {
      line-height: 1;
    }

    .language-option.is-selected {
      --background: var(--ion-color-light);
      font-weight: 600;
    }
  `],
  imports: [IonButton, IonPopover, IonList, IonItem, IonLabel]
})
export class LanguageSelectorComponent {
  private static nextId = 0;

  readonly triggerId = `language-selector-${LanguageSelectorComponent.nextId++}`;

  constructor(public language: LanguageService) {}

  selectLanguage(language: LanguageCode, popover: { dismiss: () => Promise<boolean> }) {
    this.language.setLanguage(language);
    void popover.dismiss();
  }
}
