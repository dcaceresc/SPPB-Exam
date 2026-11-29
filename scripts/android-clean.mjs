import { spawnSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

/**
 * Borra los artefactos de compilación del proyecto Android.
 *
 * Existe porque `pnpm build` + `npx cap sync` no bastan cuando cambia la configuración
 * nativa: Gradle puede reusar intermedios de la compilación anterior y empaquetar
 * archivos que ya no existen en el código. Pasó con `capacitor.plugins.json`, que seguía
 * nombrando plugins retirados y habría hecho crashear la aplicación al arrancar.
 *
 * No se encadena a `android:sync` porque un clean en cada compilación multiplica el
 * tiempo de build sin necesidad: solo hace falta cuando cambia la parte nativa.
 *
 * Gradle necesita un JDK, y esta máquina no lo tiene en el PATH. Se busca, en orden, el
 * que declare el entorno y el que trae Android Studio, que es el habitual en un equipo
 * donde el APK se compila desde la interfaz.
 */
const CANDIDATOS = [
  process.env.JAVA_HOME,
  '/opt/android-studio/jbr',
  join(process.env.HOME ?? '', 'android-studio/jbr'),
  join(process.env.HOME ?? '', 'opt/android-studio/jbr'),
  '/usr/lib/jvm/default'
].filter(Boolean);

const javaHome = CANDIDATOS.find((dir) => existsSync(join(dir, 'bin', 'java')));

if (!javaHome) {
  console.error(
    'No se encontró un JDK. Gradle lo necesita para limpiar el proyecto Android.\n' +
      'Instalá uno, definí JAVA_HOME o abrí Android Studio, que trae el suyo.\n' +
      'Rutas buscadas:\n  ' +
      CANDIDATOS.join('\n  ')
  );
  process.exit(1);
}

const androidDir = fileURLToPath(new URL('../android/', import.meta.url));

const resultado = spawnSync('./gradlew', ['clean'], {
  cwd: androidDir,
  stdio: 'inherit',
  env: { ...process.env, JAVA_HOME: javaHome }
});

if (resultado.error) {
  console.error(`No se pudo ejecutar Gradle: ${resultado.error.message}`);
  process.exit(1);
}

process.exit(resultado.status ?? 1);
