import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import bugDetection from './index.js';

test('syntax scanner accepts valid JS and flags malformed JS', async () => {
  assert.deepEqual(await bugDetection.checkSyntaxErrors('const good = true;', 'good.js'), []);
  const issues = await bugDetection.checkSyntaxErrors('const broken = ;', 'broken.js');
  assert.equal(issues.length, 1);
  assert.equal(issues[0].severity, 'critical');
  assert.ok(issues[0].line > 0);
});

test('broken-import scanner detects missing relative import and accepts existing import', async () => {
  const root = mkdtempSync(join(tmpdir(), 'guardian-import-test-'));
  try {
    const source = join(root, 'source.js');
    writeFileSync(join(root, 'present.js'), 'export default 1;');
    const missing = await bugDetection.checkBrokenImports("import x from './missing.js';", source);
    const present = await bugDetection.checkBrokenImports("import x from './present.js';", source);
    assert.equal(missing.length, 1);
    assert.equal(missing[0].type, 'broken_import');
    assert.equal(present.length, 0);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test('syntax scanner accepts modern ECMAScript syntax', async () => {
  const issues = await bugDetection.checkSyntaxErrors('const value = input?.name ?? "default";', 'modern.js');
  assert.deepEqual(issues, []);
});
