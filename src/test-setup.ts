import { Component } from '@angular/core';
import { vi } from 'vitest';

@Component({
  selector: 'app-ion-app-stub',
  template: '<ng-content></ng-content>',
  standalone: true,
})
class IonAppStubComponent {}

@Component({
  selector: 'app-ion-router-outlet-stub',
  template: '',
  standalone: true,
})
class IonRouterOutletStubComponent {}

vi.mock('@ionic/angular/standalone', () => {
  // La raíz monta IonApp e IonRouterOutlet; las otras suites eliminan los imports de Ionic.
  const stub = () => class {};

  return {
    IonApp: IonAppStubComponent,
    IonRouterOutlet: IonRouterOutletStubComponent,
    IonHeader: stub(),
    IonToolbar: stub(),
    IonTitle: stub(),
    IonContent: stub(),
    IonButtons: stub(),
    IonButton: stub(),
    IonIcon: stub(),
    IonBadge: stub(),
    IonCard: stub(),
    IonCardContent: stub(),
    IonCardHeader: stub(),
    IonCardTitle: stub(),
    IonList: stub(),
    IonItem: stub(),
    IonLabel: stub(),
    IonPopover: stub(),
    IonProgressBar: stub()
  };
});
