import { Injectable } from '@angular/core';

/**
 * Clave en disco de la preferencia, junto a `language` y `theme`.
 *
 * Se fija aquí, en una sola constante, porque lo que ya quedó guardado en los dispositivos
 * es parte del contrato: renombrarla es una decisión de migración y no un detalle interno.
 */
export const WELCOME_STORAGE_KEY = 'welcome-dismissed';

/** Valor guardado cuando el usuario marcó «no volver a mostrar». */
const DISMISSED_VALUE = 'true';

/**
 * Visibilidad del aviso a partir de lo que había guardado.
 *
 * Función pura para poder fijar la regla sin depender de `localStorage`: sólo el valor
 * aceptado silencia el aviso, y cualquier otro —nada guardado, una lectura vieja, basura—
 * lo vuelve a mostrar. Fallar hacia mostrarlo es más honesto que fallar hacia silenciarlo.
 */
export function resolveWelcomeVisible(saved: string | null): boolean {
  return saved !== DISMISSED_VALUE;
}

/**
 * Preferencia «no volver a mostrar» del aviso de bienvenida.
 *
 * El almacenamiento puede no estar disponible o lanzar: en un WebView sin espacio, en un
 * modo privado o con el almacenamiento deshabilitado. Ninguno de esos casos puede impedir
 * que la aplicación arranque ni esconder el aviso, así que leer falla hacia mostrarlo y
 * guardar no propaga el error. Es la misma regla que sostiene la promesa del aviso: quien
 * no lo leyó no lo puede haber silenciado.
 */
@Injectable({ providedIn: 'root' })
export class WelcomePreferenceService {
  /** Clave que este servicio lee y escribe; se expone para no repetirla fuera. */
  readonly storageKey = WELCOME_STORAGE_KEY;

  /** `true` cuando el aviso tiene que mostrarse. */
  shouldShow(): boolean {
    try {
      return resolveWelcomeVisible(localStorage.getItem(this.storageKey));
    } catch {
      return true;
    }
  }

  /**
   * Guarda que el aviso no se vuelva a mostrar.
   *
   * Si la escritura falla, el aviso reaparecerá en el siguiente arranque; eso es preferible
   * a propagar un error en el gesto de cerrar, donde el usuario ya no puede hacer nada.
   */
  dismiss(): void {
    try {
      localStorage.setItem(this.storageKey, DISMISSED_VALUE);
    } catch {
      // La preferencia se pierde; la aplicación no.
    }
  }
}
