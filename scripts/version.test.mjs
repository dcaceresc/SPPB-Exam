import { test } from 'node:test';
import assert from 'node:assert/strict';

import { parseVersion, versionCodeFor } from './version.mjs';

test('parseVersion descompone un semver en sus tres números', () => {
  assert.deepEqual(parseVersion('0.1.0'), { major: 0, minor: 1, patch: 0 });
  assert.deepEqual(parseVersion('1.0.1'), { major: 1, minor: 0, patch: 1 });
});

test('parseVersion tolera espacios alrededor de la versión', () => {
  assert.deepEqual(parseVersion('  0.1.0\n'), { major: 0, minor: 1, patch: 0 });
  assert.deepEqual(parseVersion('\t3.2.1 '), { major: 3, minor: 2, patch: 1 });
});

test('parseVersion rechaza valores que no son semver', () => {
  assert.throws(() => parseVersion('nope'));
  assert.throws(() => parseVersion('1.0'));
  assert.throws(() => parseVersion(''));
});

test('versionCodeFor deriva el versionCode de Android', () => {
  assert.equal(versionCodeFor('0.1.0'), 100);
  assert.equal(versionCodeFor('0.2.0'), 200);
  assert.equal(versionCodeFor('1.0.0'), 10000);
  assert.equal(versionCodeFor('1.0.1'), 10001);
  assert.equal(versionCodeFor('0.0.1'), 1);
  assert.equal(versionCodeFor('3.2.1'), 30201);
  assert.equal(versionCodeFor('10.0.0'), 100000);
});

test('versionCodeFor rechaza valores que no son semver', () => {
  assert.throws(() => versionCodeFor('nope'));
});
