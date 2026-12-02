import test from 'node:test';
import assert from 'node:assert/strict';
import { getGuardianExitCode } from './exit-code.js';

const policy = { severity: {
  critical: { block_merge: true, exit_code: 2 },
  high: { block_merge: true, exit_code: 1 },
  medium: { block_merge: false, exit_code: 1 },
  low: { block_merge: false, exit_code: 0 }
} };

test('exit code follows configured merge-blocking severity', () => {
  assert.equal(getGuardianExitCode([{ status: 'FAIL', severity: 'medium' }], policy), 0);
  assert.equal(getGuardianExitCode([{ status: 'FAIL', severity: 'low' }], policy), 0);
  assert.equal(getGuardianExitCode([{ status: 'FAIL', severity: 'high' }], policy), 1);
  assert.equal(getGuardianExitCode([{ status: 'ERROR', severity: 'critical' }], policy), 2);
});

test('empty runs and unverified results always fail closed', () => {
  assert.equal(getGuardianExitCode([], policy), 1);
  for (const status of ['UNKNOWN', 'NOT_TESTED', 'SKIPPED']) {
    assert.equal(getGuardianExitCode([{ status, severity: 'low' }], policy), 1);
  }
  assert.equal(getGuardianExitCode([], policy, true), 1);
});
