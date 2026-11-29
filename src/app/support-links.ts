/**
 * Enlaces de apoyo del proyecto.
 *
 * Ko-fi es la opción principal y PayPal la alternativa: quien atiende pacientes no tiene
 * por qué tener cuenta de GitHub, y una cuenta nueva para apoyar es una fricción que se
 * come el gesto.
 *
 * Viven en una sola constante para que reemplazarlos sea un cambio de dos líneas y no una
 * búsqueda por todo el código.
 */
export const SUPPORT_LINKS = {
  koFi: 'https://ko-fi.com/dcacerescdev',

  /**
   * Pendiente: el enlace de PayPal se obtiene creando un perfil en `paypal.me`.
   *
   * En paypal.com, con la sesión iniciada, la dirección de cobro se genera en
   * «PayPal.me» dentro de la configuración de la cuenta; el nombre de usuario que se
   * elija forma la dirección `https://paypal.me/<usuario>`. No existe un enlace
   * genérico que funcione sin cuenta: inventarlo llevaría a quien apoya a una página
   * de error, y un marcador como `paypal.me/TUUSUARIO` podría pertenecer a un
   * desconocido y enviarle el dinero. Mientras esté vacío, el botón no se muestra.
   */
  paypal: ''
} as const;

/**
 * Abre un enlace fuera de la aplicación.
 *
 * `'_system'` es el nombre que Capacitor interpreta como «navegador del sistema»; el
 * respaldo a `'_blank'` cubre el navegador normal, donde `'_system'` no es más que un
 * nombre de ventana que puede quedar bloqueado como ventana emergente. Nunca se abre una
 * vista embebida ni se navega dentro del WebView de la aplicación: los dos intentos piden
 * una ventana nueva, y si el navegador decide no abrirla, la pantalla sigue igual.
 */
export function openExternalLink(url: string): void {
  try {
    if (window.open(url, '_system') === null) {
      window.open(url, '_blank');
    }
  } catch {
    // Un enlace que el navegador rechaza no puede romper la pantalla que lo ofrece.
  }
}
