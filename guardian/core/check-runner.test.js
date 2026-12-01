import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { CheckRunner } from './check-runner.js';

test('parseJS returns an AST for valid JavaScript', async () => {
  const root = mkdtempSync(join(tmpdir(), 'guardian-parser-'));
  try {
    const file = join(root, 'valid.js');
    writeFileSync(file, 'const answer = 42;');
    const runner = new CheckRunner({}, root, {});
    await runner.moduleLoadPromise;
    assert.equal(runner.parseJS(file)?.type, 'Program');
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test('parseJS rejects malformed JavaScript instead of returning a tolerant AST', async () => {
  const root = mkdtempSync(join(tmpdir(), 'guardian-parser-'));
  try {
    const file = join(root, 'invalid.js');
    writeFileSync(file, 'const answer = ;');
    const runner = new CheckRunner({}, root, {});
    await runner.moduleLoadPromise;
    assert.equal(runner.parseJS(file), null);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});
