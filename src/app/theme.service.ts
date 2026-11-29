import { Injectable, signal } from '@angular/core';
import { Capacitor } from '@capacitor/core';
import { StatusBar, Style } from '@capacitor/status-bar';

@Injectable({ providedIn: 'root' })
export class ThemeService {
  private readonly STORAGE_KEY = 'theme';
  isDark = signal(false);

  constructor() {
    const saved = localStorage.getItem(this.STORAGE_KEY);
    const prefersDark = saved !== null ? saved === 'dark' : window.matchMedia('(prefers-color-scheme: dark)').matches;
    this.setDark(prefersDark);
  }

  toggle() {
    this.setDark(!this.isDark());
  }

  private setDark(dark: boolean) {
    this.isDark.set(dark);
    document.documentElement.classList.toggle('ion-palette-dark', dark);
    localStorage.setItem(this.STORAGE_KEY, dark ? 'dark' : 'light');
    this.syncStatusBar(dark);
  }

  /**
   * Sincroniza la barra de estado nativa con el tema.
   *
   * En la web, y en cualquier plataforma donde `@capacitor/status-bar` no esté
   * registrado, la llamada se omite antes de tocar el plugin; además el error se
   * captura, así que un navegador o una plataforma sin la implementación nativa
   * sigue funcionando igual que antes.
   */
  private syncStatusBar(dark: boolean) {
    if (!Capacitor.isPluginAvailable('StatusBar')) {
      return;
    }

    try {
      // En tema oscuro el fondo es oscuro, así que el texto de la barra va claro.
      void StatusBar.setStyle({ style: dark ? Style.Dark : Style.Light }).catch(() => undefined);
    } catch {
      // La barra es un detalle visual: si el plugin falla, el tema sigue funcionando.
    }
  }
}
