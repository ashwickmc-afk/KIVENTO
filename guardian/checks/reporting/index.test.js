import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import reporting from './index.js';

test('file-line validation ignores summary results but checks structured findings', () => {
  assert.deepEqual(reporting.checkExactFileLine({ results: [{ name: 'check', status: 'FAIL', severity: 'high' }] }), { verified: true, issues: [] });
  const bad = reporting.checkExactFileLine({ results: [{ name: 'check', findings: [{ file: 'a.js', line: 0 }] }] });
  assert.equal(bad.issues.length, 1);
  assert.equal(bad.issues[0].type, 'missing_line');
});

test('first report is accepted without trend history', async () => {
  const root = mkdtempSync(join(tmpdir(), 'guardian-report-trend-'));
  try {
    mkdirSync(join(root, 'guardian-reports'), { recursive: true });
    writeFileSync(join(root, 'guardian-reports', 'first.json'), '{}');
    const result = await reporting.checkTrendTracking(root, {});
    assert.equal(result.verified, true);
    assert.equal(result.historyAvailable, false);
    assert.deepEqual(result.issues, []);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});
