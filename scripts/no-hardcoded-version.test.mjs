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
