import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import securityMonitoring from './index.js';

test('security package scan ignores node_modules manifests', async () => {
  const root = mkdtempSync(join(tmpdir(), 'guardian-security-deps-'));
  try {
    mkdirSync(join(root, 'node_modules', 'dep'), { recursive: true });
    writeFileSync(join(root, 'package.json'), JSON.stringify({ scripts: { safe: 'node test.js' } }));
    writeFileSync(join(root, 'node_modules', 'dep', 'package.json'), JSON.stringify({ scripts: { bad: 'rm -rf /' } }));
    assert.deepEqual(await securityMonitoring.checkDependencies(root), []);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});
