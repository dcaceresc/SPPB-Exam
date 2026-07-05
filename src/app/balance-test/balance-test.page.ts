import { Component, computed, signal } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import {
  IonHeader, IonToolbar, IonTitle, IonContent, IonButtons, IonButton, IonIcon,
  IonCard, IonCardContent, IonCardHeader, IonCardTitle,
  IonList, IonItem, IonLabel
} from '@ionic/angular/standalone';
import { addIcons } from 'ionicons';
import { refresh, moon, sunny } from 'ionicons/icons';
import { LanguageSelectorComponent } from '../language-selector/language-selector.component';
import { LanguageService } from '../language.service';
import { SideBySideComponent } from './side-by-side/side-by-side.component';
import { SemiTandemComponent } from './semi-tandem/semi-tandem.component';
import { TandemComponent } from './tandem/tandem.component';
import { ThemeService } from '../theme.service';

@Component({
  selector: 'app-balance-test',
  templateUrl: './balance-test.page.html',
  styleUrls: ['./balance-test.page.scss'],
  imports: [
    IonHeader, IonToolbar, IonTitle, IonContent, IonButtons, IonButton, IonIcon,
    IonCard, IonCardContent, IonCardHeader, IonCardTitle,
    IonList, IonItem, IonLabel,
    LanguageSelectorComponent,
    SideBySideComponent, SemiTandemComponent, TandemComponent
  ]
})
export class BalanceTestPage {

  private readonly stanceImageSources = [
    'assets/balance/side-by-side.png',
    'assets/balance/semi-tandem.png',
    'assets/balance/tandem.png'
  ];

  private preloadedStanceImages: HTMLImageElement[] = [];

  currentStep = signal<'side-by-side' | 'semi-tandem' | 'tandem' | ''>('side-by-side');
  sideBySideScore = signal<number | null>(null);
  semiTandemScore = signal<number | null>(null);
  tandemScore = signal<number | null>(null);
  sectionScore = computed(() => (this.sideBySideScore() ?? 0) + (this.semiTandemScore() ?? 0) + (this.tandemScore() ?? 0));

  constructor(
    private router: Router,
    private route: ActivatedRoute,
    public theme: ThemeService,
    public language: LanguageService
  ) {
    addIcons({ refresh, moon, sunny });
    this.preloadStanceImages();

    this.route.queryParamMap.subscribe(params => {
      if (params.get('restart') === '1') {
        this.restart();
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
    this.router.navigate(['/speed-test'], {
      queryParams: {
        sideBySideScore: this.sideBySideScore() ?? 0,
        semiTandemScore: this.semiTandemScore() ?? 0,
        tandemScore: this.tandemScore() ?? 0,
        balanceScore: this.sectionScore()
      }
    });
  }

  restart() {
    this.currentStep.set('');
    this.sideBySideScore.set(null);
    this.semiTandemScore.set(null);
    this.tandemScore.set(null);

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
}
