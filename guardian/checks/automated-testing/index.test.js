import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import automatedTesting from './index.js';

test('false-green scanner detects missing assertions, trivial assertions, and over-mocking', () => {
  const fixturePath = join(process.cwd(), 'fixtures', 'broken', 'false_green_test.js');
  const content = readFileSync(fixturePath, 'utf8');
  const findings = automatedTesting.scanFalseGreenContent(content, fixturePath);
  const types = new Set(findings.map(f => f.type));
  assert.ok(types.has('no_assertions'));
  assert.ok(types.has('trivial_assertion'));
  assert.ok(types.has('over_mocked'));
});
