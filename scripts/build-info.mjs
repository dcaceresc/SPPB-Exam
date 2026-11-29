#!/usr/bin/env node
// Genera el sello de build de la aplicación a partir de la versión de package.json.
// Uso: node scripts/build-info.mjs
import { execFileSync } from 'node:child_process';
import { mkdirSync, readFileSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import { basename, dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

import { versionCodeFor } from './version.mjs';

const scriptDir = dirname(fileURLToPath(import.meta.url));
const projectRoot = join(scriptDir, '..');

// El sello se publica como asset y se lee en tiempo de ejecución: ningún archivo
// fuente generado entra en la compilación de TypeScript.
const BUILD_INFO_OUTPUT = join(projectRoot, 'src', 'assets', 'build-info.json');
const ANDROID_PROPERTIES_OUTPUT = join(projectRoot, 'android', 'version.properties');

function readVersion() {
  const packageJson = JSON.parse(readFileSync(join(projectRoot, 'package.json'), 'utf8'));

  if (typeof packageJson.version !== 'string' || packageJson.version.length === 0) {
    throw new Error('package.json no define un campo "version" utilizable.');
  }

  return packageJson.version;
}

function readCommit() {
  try {
    const commit = execFileSync('git', ['rev-parse', '--short', 'HEAD'], {
      cwd: projectRoot,
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'ignore']
    }).trim();

    return commit.length > 0 ? commit : 'dev';
  } catch {
    return 'dev';
  }
}

function utcBuildDate() {
  return new Date().toISOString().replace(/\.\d{3}Z$/, 'Z');
}

let temporaryFileCount = 0;

/**
 * Escribe `contents` en `target` de forma atómica: primero en un archivo temporal del
 * mismo directorio y después con un renombrado, que dentro del mismo sistema de archivos
 * es atómico. Un lector concurrente ve el contenido anterior completo o el nuevo completo,
 * nunca un archivo truncado o a medio escribir.
 *
 * @param {string} target Ruta del archivo destino.
 * @param {string} contents Contenido a escribir.
 * @returns {void}
 * @throws {Error} Cuando falla la escritura o el renombrado; en ese caso el archivo anterior
 *   queda intacto y el temporal se retira.
 */
export function writeFileAtomic(target, contents) {
  const directory = dirname(target);
  mkdirSync(directory, { recursive: true });

  // El temporal vive en el mismo directorio que el destino: un renombrado entre sistemas de
  // archivos distintos no es atómico (y en algunos casos ni siquiera es un renombrado).
  temporaryFileCount += 1;
  const temporary = join(directory, `.${basename(target)}.${process.pid}.${temporaryFileCount}.tmp`);

  try {
    writeFileSync(temporary, contents, 'utf8');
    renameSync(temporary, target);
  } catch (error) {
    // El renombrado fallido no deja el destino a medias, así que sólo hay que retirar el temporal.
    rmSync(temporary, { force: true });
    throw error;
  }
}

function writeBuildInfo(version, versionCode, commit, buildDate) {
  const buildInfo = { version, versionCode, commit, buildDate };

  writeFileAtomic(BUILD_INFO_OUTPUT, `${JSON.stringify(buildInfo, null, 2)}\n`);
  writeFileAtomic(
    ANDROID_PROPERTIES_OUTPUT,
    [`sppbVersionName=${version}`, `sppbVersionCode=${versionCode}`, ''].join('\n')
  );
}

function main() {
  const version = readVersion();
  // Se deriva y valida el versionCode antes de tocar cualquier archivo: una versión
  // inválida deja intactos los archivos generados en la ejecución anterior.
  const versionCode = versionCodeFor(version);
  const commit = readCommit();
  const buildDate = utcBuildDate();

  writeBuildInfo(version, versionCode, commit, buildDate);

  console.log(`build-info: ${version} (versionCode ${versionCode}) · commit ${commit} · ${buildDate}`);
}

// `writeFileAtomic` se exporta para poder probarlo; el generador sigue ejecutándose sólo cuando
// el archivo se invoca como script y no cuando se importa desde las pruebas.
const invokedAsScript =
  process.argv[1] !== undefined && fileURLToPath(import.meta.url) === resolve(process.argv[1]);

if (invokedAsScript) {
  try {
    main();
  } catch (error) {
    console.error(`build-info: ${error.message}`);
    process.exitCode = 1;
  }
}
