import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import codeMonitoring from './index.js';

test('debug detector finds repeated console logs and debugger without duplicate matches', () => {
  const findings = codeMonitoring.findDebugCode('console.log(1);\nconsole.log(2);\ndebugger;\nalert("x");', 'debug.js');
  assert.equal(findings.filter(f => f.name === 'console.log').length, 2);
  assert.equal(findings.filter(f => f.name === 'debugger statement').length, 1);
  assert.equal(findings.filter(f => f.name === 'alert()').length, 1);
});

test('missing source directories are reported', async () => {
  const root = mkdtempSync(join(tmpdir(), 'guardian-code-monitoring-'));
  try {
    mkdirSync(join(root, 'apps', 'local'), { recursive: true });
    const findings = await codeMonitoring.checkMissingFiles(root, { repository: { source_dirs: ['apps/local', 'apps/cloud'] } });
    assert.equal(findings.length, 1);
    assert.equal(findings[0].type, 'missing_source_directory');
    assert.equal(findings[0].severity, 'high');
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test('broken reference scanner handles static imports and ignores existing paths', async () => {
  const root = mkdtempSync(join(tmpdir(), 'guardian-ref-check-'));
  try {
    writeFileSync(join(root, 'present.js'), 'export default 1;');
    const source = "import missing from './missing.js';\nimport present from './present.js';";
    const findings = await codeMonitoring.findBrokenReferences(source, join(root, 'source.js'), root);
    assert.equal(findings.length, 1);
    assert.match(findings[0].message, /missing\.js/);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});
