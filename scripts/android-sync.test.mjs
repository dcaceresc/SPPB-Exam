import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

const pkg = JSON.parse(
  readFileSync(new URL('../package.json', import.meta.url), 'utf8')
);

/**
 * Capacitor no lee el código fuente: copia `www/` dentro del proyecto nativo. `pnpm build`
 * regenera `www/` pero no toca esa copia, así que compilar en Android Studio sin
 * sincronizar empaqueta la versión anterior. Pasó dos veces: el APK instalado en el
 * teléfono seguía mostrando el commit de una fase anterior y la prueba en el dispositivo
 * no decía nada sobre el cambio que se quería verificar.
 *
 * El script existe para que los dos pasos sean uno solo y no se puedan olvidar por
 * separado.
 */
test('android:sync reconstruye el paquete web y después lo copia al proyecto nativo', () => {
  const script = pkg.scripts['android:sync'];

  assert.ok(script, 'falta el script android:sync');

  assert.match(
    script,
    /(^|&&\s*)pnpm\s+build\b/,
    'tiene que reconstruir www antes de copiarlo: build-info se genera ahí'
  );

  assert.match(
    script,
    /cap\s+sync\s+android/,
    'tiene que copiar www al proyecto nativo con cap sync android'
  );

  assert.ok(
    script.indexOf('build') < script.indexOf('cap sync'),
    'el orden importa: primero se construye, después se copia'
  );
});
