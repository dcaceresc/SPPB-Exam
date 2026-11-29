import { AlertController } from '@ionic/angular/standalone';

/** Textos del diálogo de confirmación; salen del diccionario de `language.service.ts`. */
export interface ResetConfirmationStrings {
  title: string;
  message: string;
  cancel: string;
  confirm: string;
}

/** Rol de la acción que confirma el reinicio (también la pinta como destructiva en iOS). */
const CONFIRM_ROLE = 'destructive';

/**
 * Pide confirmación explícita antes de borrar los resultados del examen.
 *
 * Devuelve `true` sólo cuando el usuario elige la acción destructiva; cerrar el diálogo
 * con la acción de cancelar, con el botón atrás o tocando fuera resuelve `false`, así que
 * el reinicio nunca ocurre por accidente.
 *
 * El color se aplica además con un atributo en línea porque Ionic sólo colorea el botón
 * destructivo en el modo iOS; así el botón se ve destructivo también en modo Material.
 */
export async function confirmReset(
  alertController: AlertController,
  strings: ResetConfirmationStrings
): Promise<boolean> {
  const alert = await alertController.create({
    header: strings.title,
    message: strings.message,
    buttons: [
      { text: strings.cancel, role: 'cancel' },
      {
        text: strings.confirm,
        role: CONFIRM_ROLE,
        htmlAttributes: { style: 'color: var(--ion-color-danger, #c5000f)' }
      }
    ]
  });

  await alert.present();

  const { role } = await alert.onDidDismiss();

  return role === CONFIRM_ROLE;
}
