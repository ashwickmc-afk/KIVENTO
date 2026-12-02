import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, writeFileSync, rmSync } from 'node:fs';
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

test('check module directory names normalize hyphens to config underscores', async () => {
  const root = mkdtempSync(join(tmpdir(), 'guardian-module-map-'));
  try {
    writeFileSync(join(root, 'package.json'), JSON.stringify({ type: 'module' }));
    const checkDir = join(root, 'guardian', 'checks', 'financial-integrity');
    const config = { checks: { financial_integrity: { enabled: true } } };
    const safety = { enforceResult(result) { return result; } };
    mkdirSync(checkDir, { recursive: true });
    writeFileSync(join(checkDir, 'index.js'), `export default { async run() { return { name: 'financial_integrity', status: 'PASS', severity: 'low', message: 'test module ran', evidence: ['executed'], remediation: 'none', confirmed: true, heuristic: false }; } };`);
    const runner = new CheckRunner(config, root, safety);
    const result = await runner.runCheck('financial_integrity');
    assert.equal(result.status, 'PASS');
    assert.equal(result.message, 'test module ran');
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test('missing critical check modules are not downgraded to medium severity', async () => {
  const root = mkdtempSync(join(tmpdir(), 'guardian-missing-module-'));
  try {
    const config = { checks: { critical_check: { enabled: true, critical: true, tier: 'P0' } } };
    const safety = { enforceResult(result) { return result; } };
    const runner = new CheckRunner(config, root, safety);
    const result = await runner.runCheck('critical_check');
    assert.equal(result.status, 'SKIPPED');
    assert.equal(result.severity, 'critical');
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});
