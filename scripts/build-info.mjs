#!/usr/bin/env node
// Genera el sello de build de la aplicación a partir de la versión de package.json.
// Uso: node scripts/build-info.mjs
import { execFileSync } from 'node:child_process';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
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

function writeBuildInfo(version, versionCode, commit, buildDate) {
  const buildInfo = { version, versionCode, commit, buildDate };

  mkdirSync(dirname(BUILD_INFO_OUTPUT), { recursive: true });
  writeFileSync(BUILD_INFO_OUTPUT, `${JSON.stringify(buildInfo, null, 2)}\n`, 'utf8');

  mkdirSync(dirname(ANDROID_PROPERTIES_OUTPUT), { recursive: true });
  writeFileSync(
    ANDROID_PROPERTIES_OUTPUT,
    [`sppbVersionName=${version}`, `sppbVersionCode=${versionCode}`, ''].join('\n'),
    'utf8'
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

try {
  main();
} catch (error) {
  console.error(`build-info: ${error.message}`);
  process.exitCode = 1;
}
