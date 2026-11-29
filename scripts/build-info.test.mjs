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
const ANDROID_BUILD_GRADLE_PATH = join(scriptDir, '..', 'android', 'app', 'build.gradle');

/**
 * Crea un proyecto temporal con los scripts copiados para poder ejecutar el
 * generador real contra un `package.json` controlado.
 *
 * @param {string} version Versión que declara el `package.json` temporal.
 * @returns {string} Ruta raíz del proyecto temporal.
 */
function createProject(version) {
  const root = mkdtempSync(join(tmpdir(), 'sppb-build-info-'));

  mkdirSync(join(root, 'scripts'), { recursive: true });
  cpSync(join(scriptDir, 'build-info.mjs'), join(root, 'scripts', 'build-info.mjs'));
  cpSync(join(scriptDir, 'version.mjs'), join(root, 'scripts', 'version.mjs'));
  writeProjectVersion(root, version);

  return root;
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
  const root = createProject('0.1.0');
  t.after(() => rmSync(root, { recursive: true, force: true }));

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
  const root = createProject('0.1.0');
  t.after(() => rmSync(root, { recursive: true, force: true }));

  const result = runGenerator(root);

  assert.equal(result.status, 0, result.stderr);
  // Un archivo fuente generado volvería a meter el sello en la compilación de TypeScript
  // y tendría que limpiarse a mano; el sello sólo se publica como asset.
  assert.deepEqual(findFilesByExtension(join(root, 'src'), '.ts'), []);
});

test('build.gradle consume los nombres de propiedad que escribe el generador', (t) => {
  const root = createProject('1.2.3');
  t.after(() => rmSync(root, { recursive: true, force: true }));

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
  const root = createProject('0.1.0');
  t.after(() => rmSync(root, { recursive: true, force: true }));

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
