import test from 'node:test';
import assert from 'node:assert/strict';
import selfIntegrity from './index.js';

test('self-integrity syntax checker accepts valid JavaScript', async () => {
  const issues = await selfIntegrity.checkSyntax('const valid = true;', 'valid.js');
  assert.deepEqual(issues, []);
});

test('self-integrity syntax checker reports parse errors with line numbers', async () => {
  const issues = await selfIntegrity.checkSyntax('const broken = ;', 'broken.js');
  assert.equal(issues.length, 1);
  assert.equal(issues[0].type, 'guardian_syntax_error');
  assert.equal(issues[0].file, 'broken.js');
  assert.ok(issues[0].line > 0);
  assert.equal(issues[0].severity, 'critical');
});

test('fixture discovery is not counted as executed validation', async () => {
  const result = await selfIntegrity.testAgainstFixtures('/unused', { self_validation: { fixtures_dir: 'guardian/fixtures' } });
  assert.equal(result.passed, 0);
  assert.equal(result.failed, 1);
  assert.equal(result.executed, false);
  assert.ok(result.reason);
});

test('self-validation executes fixture detection and verifies good fixture', async () => {
  const { resolve } = await import('path');
  const root = resolve(process.cwd(), '..');
  const result = await selfIntegrity.testAgainstFixtures(root, {
    self_validation: {
      fixtures_dir: 'guardian/fixtures',
      must_detect: ['financial_calculation_error', 'data_corruption', 'xss_vulnerability', 'broken_import', 'false_green_test']
    }
  });
  assert.equal(result.executed, true);
  assert.equal(result.failed, 0, result.details.join('\n'));
  assert.equal(result.passed, 6);
});
