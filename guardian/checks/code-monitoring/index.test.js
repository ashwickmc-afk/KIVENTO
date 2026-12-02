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

test('diff scanner flags unsafe additions and removed validation guards', () => {
  const diff = [
    'diff --git a/apps/local/app.js b/apps/local/app.js',
    '--- a/apps/local/app.js',
    '+++ b/apps/local/app.js',
    '@@ -1,2 +1,2 @@',
    '-if (Number.isFinite(amount)) { process(amount); }',
    '+console.log(amount);'
  ].join('\n');
  const result = codeMonitoring.analyzeDiff(diff, ['apps/local', 'apps/cloud']);
  assert.equal(result.changedSourceFiles, 1);
  assert.ok(result.suspiciousChanges.some(f => f.type === 'suspicious_added_code'));
  assert.ok(result.regressions.some(f => f.type === 'guard_or_test_removed'));
});

test('diff scanner ignores Guardian-only changes outside configured app sources', () => {
  const diff = [
    'diff --git a/guardian/core/runner.js b/guardian/core/runner.js',
    '--- a/guardian/core/runner.js',
    '+++ b/guardian/core/runner.js',
    '@@ -1 +1 @@',
    '-console.log(old);',
    '+eval(newCode);'
  ].join('\n');
  const result = codeMonitoring.analyzeDiff(diff, ['apps/local', 'apps/cloud']);
  assert.equal(result.changedSourceFiles, 0);
  assert.deepEqual(result.suspiciousChanges, []);
  assert.deepEqual(result.regressions, []);
});

test('root-relative and query-string references resolve from project root', async () => {
  const root = mkdtempSync(join(tmpdir(), 'guardian-root-ref-'));
  try {
    mkdirSync(join(root, 'apps', 'local'), { recursive: true });
    writeFileSync(join(root, 'apps', 'local', 'bundle.js'), 'export default 1;');
    writeFileSync(join(root, 'apps', 'local', 'style.css'), 'body{}');
    const html = '<script src="/apps/local/bundle.js?v=2"></script>\n<link href="/apps/local/style.css#icon">';
    const findings = await codeMonitoring.findBrokenReferences(html, join(root, 'apps', 'local', 'index.html'), root);
    assert.deepEqual(findings, []);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});
