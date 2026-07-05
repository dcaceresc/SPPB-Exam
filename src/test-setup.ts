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

vi.mock('@ionic/angular/standalone', () => ({
  IonApp: IonAppStubComponent,
  IonRouterOutlet: IonRouterOutletStubComponent,
}));
