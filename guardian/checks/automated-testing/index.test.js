import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, mkdtempSync, mkdirSync, writeFileSync, rmSync, existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import automatedTesting from './index.js';

test('false-green scanner detects missing assertions, trivial assertions, and over-mocking', () => {
  const fixtureRoot = existsSync(join(process.cwd(), 'guardian', 'fixtures')) ? join(process.cwd(), 'guardian', 'fixtures') : join(process.cwd(), 'fixtures');
  const fixturePath = join(fixtureRoot, 'broken', 'false_green_test.js');
  const content = readFileSync(fixturePath, 'utf8');
  const findings = automatedTesting.scanFalseGreenContent(content, fixturePath);
  const types = new Set(findings.map(f => f.type));
  assert.ok(types.has('no_assertions'));
  assert.ok(types.has('trivial_assertion'));
  assert.ok(types.has('over_mocked'));
});

test('false-green discovery ignores node_modules and fixture tests', async () => {
  const root = mkdtempSync(join(tmpdir(), 'guardian-test-discovery-'));
  try {
    mkdirSync(join(root, 'node_modules', 'dep'), { recursive: true });
    mkdirSync(join(root, 'fixtures', 'broken'), { recursive: true });
    writeFileSync(join(root, 'app.test.js'), "test('empty', () => {});");
    writeFileSync(join(root, 'node_modules', 'dep', 'dep.test.js'), "test('empty', () => {});");
    writeFileSync(join(root, 'fixtures', 'broken', 'fixture.test.js'), "test('empty', () => {});");
    const findings = await automatedTesting.detectFalsePasses(root, []);
    assert.equal(findings.length, 1);
    assert.ok(findings[0].file.endsWith('app.test.js'));
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});


test('test-file discovery never reports unexecuted tests as passing', async () => {
  const root = mkdtempSync(join(tmpdir(), 'guardian-no-false-pass-'));
  try {
    mkdirSync(join(root, 'tests'), { recursive: true });
    writeFileSync(join(root, 'tests', 'local.test.js'), "test('local', () => { assert.equal(1, 1); });");
    writeFileSync(join(root, 'tests', 'cloud.test.js'), "test('cloud', () => { assert.equal(1, 1); });");
    writeFileSync(join(root, 'tests', 'regression.test.js'), "test('regression', () => { assert.equal(1, 1); });");
    const result = await automatedTesting.run(root, {}, {});
    assert.equal(result.status, 'NOT_TESTED');
    assert.equal(result.confirmed, false);
    assert.match(result.message, /Tests executed: 0/);
    assert.ok(result.evidence.some(line => line.includes('DISCOVERED_NOT_EXECUTED')));
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});
