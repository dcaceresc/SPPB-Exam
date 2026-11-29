import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { cpSync, existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

const scriptDir = dirname(fileURLToPath(import.meta.url));

const PROPERTIES_PATH = ['android', 'version.properties'];
const BUILD_INFO_PATH = ['src', 'assets', 'build-info.json'];
const TEMPORARY_PROJECT_PREFIX = 'sppb-build-info-';
const ANDROID_BUILD_GRADLE_PATH = join(scriptDir, '..', 'android', 'app', 'build.gradle');

/**
 * Crea un proyecto temporal con los scripts copiados para poder ejecutar el
 * generador real contra un `package.json` controlado.
 *
 * La limpieza se registra en cuanto el directorio existe y antes de escribir nada: si la
 * preparación falla a mitad de camino, el directorio no queda huérfano en el temporal, y
 * ningún llamador tiene que acordarse de limpiarlo.
 *
 * @param {import('node:test').TestContext} t Contexto de la prueba que asume la limpieza.
 * @param {string} version Versión que declara el `package.json` temporal.
 * @param {{sourceDir?: string}} [options] `sourceDir` permite apuntar a un directorio de
 *   scripts inexistente para inyectar un fallo durante la preparación.
 * @returns {string} Ruta raíz del proyecto temporal.
 */
function createProject(t, version, options = {}) {
  const { sourceDir = scriptDir } = options;
  const root = mkdtempSync(join(tmpdir(), TEMPORARY_PROJECT_PREFIX));
  t.after(() => rmSync(root, { recursive: true, force: true }));

  mkdirSync(join(root, 'scripts'), { recursive: true });
  cpSync(join(sourceDir, 'build-info.mjs'), join(root, 'scripts', 'build-info.mjs'));
  cpSync(join(sourceDir, 'version.mjs'), join(root, 'scripts', 'version.mjs'));
  writeProjectVersion(root, version);

  return root;
}

/**
 * Lista los proyectos temporales que hay ahora mismo en el directorio temporal del sistema.
 *
 * @returns {string[]} Nombres de directorio ordenados.
 */
function listTemporaryProjects() {
  return readdirSync(tmpdir())
    .filter((entry) => entry.startsWith(TEMPORARY_PROJECT_PREFIX))
    .sort();
}

/**
 * Reescribe el `version` del `package.json` del proyecto temporal.
 *
 * @param {string} root Ruta raíz del proyecto temporal.
 * @param {string} version Versión a declarar.
 */
function writeProjectVersion(root, version) {
  writeFileSync(join(root, 'package.json'), `${JSON.stringify({ name: 'sppb-exam', version }, null, 2)}\n`, 'utf8');
}

/**
 * Recorre `root` recursivamente y devuelve las rutas, relativas a `root`, de los
 * archivos cuya extensión coincide con `extension`.
 *
 * @param {string} root Directorio desde el que empezar la búsqueda.
 * @param {string} extension Extensión buscada, incluido el punto.
 * @returns {string[]} Rutas relativas ordenadas; vacío si `root` no existe.
 */
function findFilesByExtension(root, extension) {
  if (!existsSync(root)) {
    return [];
  }

  const found = [];
  for (const entry of readdirSync(root, { withFileTypes: true })) {
    const entryPath = join(root, entry.name);

    if (entry.isDirectory()) {
      found.push(...findFilesByExtension(entryPath, extension));
    } else if (entry.name.endsWith(extension)) {
      found.push(relative(root, entryPath));
    }
  }

  return found.sort();
}

/**
 * Ejecuta el generador dentro del proyecto temporal.
 *
 * @param {string} root Ruta raíz del proyecto temporal.
 * @returns {{status: number | null, stdout: string, stderr: string}} Resultado del proceso.
 */
function runGenerator(root) {
  return spawnSync(process.execPath, [join(root, 'scripts', 'build-info.mjs')], { cwd: root, encoding: 'utf8' });
}

test('genera version.properties y build-info.json desde la versión de package.json', (t) => {
  const root = createProject(t, '0.1.0');

  const result = runGenerator(root);

  assert.equal(result.status, 0, result.stderr);
  assert.equal(
    readFileSync(join(root, ...PROPERTIES_PATH), 'utf8'),
    'sppbVersionName=0.1.0\nsppbVersionCode=100\n'
  );

  const buildInfo = JSON.parse(readFileSync(join(root, ...BUILD_INFO_PATH), 'utf8'));
  assert.deepEqual(Object.keys(buildInfo).sort(), ['buildDate', 'commit', 'version', 'versionCode']);
  assert.equal(buildInfo.version, '0.1.0');
  assert.equal(buildInfo.versionCode, 100);
  assert.equal(typeof buildInfo.commit, 'string');
  assert.ok(buildInfo.commit.length > 0);
  assert.match(buildInfo.buildDate, /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}Z$/);

  assert.match(
    result.stdout.trim(),
    /^build-info: 0\.1\.0 \(versionCode 100\) · commit \S+ · \d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}Z$/
  );
});

test('el generador no crea ningún archivo .ts bajo src/', (t) => {
  const root = createProject(t, '0.1.0');

  const result = runGenerator(root);

  assert.equal(result.status, 0, result.stderr);
  // Un archivo fuente generado volvería a meter el sello en la compilación de TypeScript
  // y tendría que limpiarse a mano; el sello sólo se publica como asset.
  assert.deepEqual(findFilesByExtension(join(root, 'src'), '.ts'), []);
});

test('build.gradle consume los nombres de propiedad que escribe el generador', (t) => {
  const root = createProject(t, '1.2.3');

  const result = runGenerator(root);
  assert.equal(result.status, 0, result.stderr);

  const generatedKeys = readFileSync(join(root, ...PROPERTIES_PATH), 'utf8')
    .split('\n')
    .filter((line) => line.trim().length > 0)
    .map((line) => line.slice(0, line.indexOf('=')));

  assert.deepEqual(generatedKeys, ['sppbVersionName', 'sppbVersionCode']);

  // Los dos lados no pueden cambiar de nombre por separado: si el generador renombra una
  // propiedad, la build de Android dejaría de leer la versión real sin avisar.
  const gradle = readFileSync(ANDROID_BUILD_GRADLE_PATH, 'utf8');
  for (const key of generatedKeys) {
    assert.match(gradle, new RegExp(`\\b${key}\\b`), `android/app/build.gradle no usa la propiedad ${key}`);
  }
  assert.match(gradle, /versionName\s+sppbVersionName\b/);
  assert.match(gradle, /versionCode\s+sppbVersionCode\b/);
});

test('una versión inválida falla y deja intactos los archivos ya generados', (t) => {
  const root = createProject(t, '0.1.0');

  const firstRun = runGenerator(root);
  assert.equal(firstRun.status, 0, firstRun.stderr);
  const propertiesBefore = readFileSync(join(root, ...PROPERTIES_PATH), 'utf8');
  const buildInfoBefore = readFileSync(join(root, ...BUILD_INFO_PATH), 'utf8');

  writeProjectVersion(root, '1.0');
  const secondRun = runGenerator(root);

  assert.notEqual(secondRun.status, 0);
  assert.match(secondRun.stderr, /1\.0/);
  assert.equal(readFileSync(join(root, ...PROPERTIES_PATH), 'utf8'), propertiesBefore);
  assert.equal(readFileSync(join(root, ...BUILD_INFO_PATH), 'utf8'), buildInfoBefore);
});

test('el generador deja sólo el archivo final en cada directorio de destino', (t) => {
  const root = createProject(t, '0.1.0');

  const result = runGenerator(root);

  assert.equal(result.status, 0, result.stderr);
  // Un archivo temporal suelto en el destino no rompe esta ejecución, pero queda a la vista
  // de Gradle y del empaquetado de assets, así que no puede sobrevivir a la generación.
  assert.deepEqual(readdirSync(join(root, 'android')).sort(), ['version.properties']);
  assert.deepEqual(readdirSync(join(root, 'src', 'assets')).sort(), ['build-info.json']);
  assert.equal(readFileSync(join(root, ...PROPERTIES_PATH), 'utf8'), 'sppbVersionName=0.1.0\nsppbVersionCode=100\n');
  assert.equal(JSON.parse(readFileSync(join(root, ...BUILD_INFO_PATH), 'utf8')).version, '0.1.0');
});

test('la escritura del sello es atómica y no deja archivos temporales', async (t) => {
  const root = mkdtempSync(join(tmpdir(), 'sppb-atomic-write-'));
  t.after(() => rmSync(root, { recursive: true, force: true }));

  // Importación dinámica: sin escritura atómica esta prueba falla sola y no arrastra al
  // resto del archivo, que sólo necesita el generador ejecutable.
  const { writeFileAtomic } = await import('./build-info.mjs');
  const target = join(root, 'version.properties');

  writeFileAtomic(target, 'primero\n');
  writeFileAtomic(target, 'segundo\n');

  assert.equal(readFileSync(target, 'utf8'), 'segundo\n');
  assert.deepEqual(readdirSync(root), ['version.properties']);
});

test('una escritura que no se puede renombrar no toca el destino ni deja temporales', async (t) => {
  const root = mkdtempSync(join(tmpdir(), 'sppb-atomic-write-'));
  t.after(() => rmSync(root, { recursive: true, force: true }));

  const { writeFileAtomic } = await import('./build-info.mjs');
  // Un directorio en la ruta de destino hace fallar el renombrado después de que el contenido
  // temporal ya se escribió: el momento exacto en que una escritura no atómica ya destruyó el
  // archivo anterior.
  const target = join(root, 'version.properties');
  mkdirSync(target);
  writeFileSync(join(target, 'previo.txt'), 'previo\n', 'utf8');

  let failure;
  try {
    writeFileAtomic(target, 'nuevo\n');
  } catch (error) {
    failure = error;
  }

  assert.ok(failure, 'la escritura tenía que fallar porque el renombrado no puede completarse');
  assert.equal(failure.code, 'EISDIR');
  assert.deepEqual(readdirSync(root), ['version.properties']);
  assert.deepEqual(readdirSync(target), ['previo.txt']);
  assert.equal(readFileSync(join(target, 'previo.txt'), 'utf8'), 'previo\n');
});

test('un fallo al preparar el proyecto temporal no deja directorios huérfanos', async (t) => {
  const before = listTemporaryProjects();
  const missingSourceDir = join(tmpdir(), 'sppb-build-info-origen-inexistente');

  // El fallo ocurre después de crear el directorio temporal: `cpSync` no encuentra los scripts.
  await t.test('preparación con el directorio de scripts inexistente', (subtest) => {
    assert.throws(() => createProject(subtest, '0.1.0', { sourceDir: missingSourceDir }), { code: 'ENOENT' });
  });

  // La limpieza que registra `createProject` corre al terminar el subtest. Si la registrara el
  // llamador, el directorio creado antes del fallo seguiría existiendo en este punto.
  const leaked = listTemporaryProjects().filter((entry) => !before.includes(entry));
  assert.deepEqual(leaked, [], `quedaron directorios temporales huérfanos: ${leaked.join(', ')}`);
});
