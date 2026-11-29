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
   * Dirección de cobro tomada del perfil de PayPal de la cuenta.
   *
   * La forma corta `paypal.me/<usuario>` lleva al mismo sitio, pero se conserva la que
   * entregó el titular para no cambiar una dirección que ya funciona por una supuesta
   * equivalencia.
   */
  paypal: 'https://www.paypal.com/paypalme/dcacerescdev'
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
