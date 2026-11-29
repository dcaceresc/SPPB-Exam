import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const gradlePath = join(dirname(fileURLToPath(import.meta.url)), '..', 'android', 'app', 'build.gradle');

test('S2: android/app/build.gradle no repite el número de versión', () => {
  const gradle = readFileSync(gradlePath, 'utf8');

  assert.doesNotMatch(gradle, /versionName\s+["']/, 'versionName debe venir de android/version.properties');
  assert.doesNotMatch(gradle, /^\s*versionCode\s+\d+\s*$/m, 'versionCode debe derivarse de android/version.properties');
  assert.match(gradle, /versionName\s+sppbVersionName\b/);
  assert.match(gradle, /versionCode\s+sppbVersionCode\.toInteger\(\)/);
});

test('S3: el release exige que el sello identifique versión, commit y fecha', () => {
  const gradle = readFileSync(gradlePath, 'utf8');

  assert.match(gradle, /get\('version'\)/, 'la verificación del release debe leer la versión del sello');
  assert.match(gradle, /get\('versionCode'\)/, 'la verificación del release debe leer el versionCode del sello');
  assert.match(gradle, /get\('commit'\)/, 'la verificación del release debe leer el commit del sello');
  assert.match(gradle, /get\('buildDate'\)/, 'la verificación del release debe leer la fecha de build del sello');
  assert.match(gradle, /verifyBuildInfoAsset/, 'el build de release debe depender de la verificación del sello');
});
