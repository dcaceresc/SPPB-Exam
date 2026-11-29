import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const workflowPath = join(dirname(fileURLToPath(import.meta.url)), '..', '.github', 'workflows', 'ci.yml');

test('S6: el workflow corre en cada push y cada pull request, con lint, pruebas y build', () => {
  const workflow = readFileSync(workflowPath, 'utf8');
  const triggerBlock = workflow.slice(workflow.indexOf('on:'), workflow.indexOf('jobs:'));

  assert.match(triggerBlock, /^on:\s*$/m, 'falta el bloque "on:"');
  assert.match(triggerBlock, /^ {2}push:\s*$/m, 'falta el disparador push');
  assert.match(triggerBlock, /^ {2}pull_request:\s*$/m, 'falta el disparador pull_request');
  assert.doesNotMatch(triggerBlock, /branches:/, 'S6 exige todos los pushes: no debe filtrarse por rama');

  for (const command of ['pnpm lint', 'pnpm test', 'pnpm build']) {
    assert.match(workflow, new RegExp(command.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')), `el workflow no ejecuta ${command}`);
  }
});
