import test from 'node:test';
import assert from 'node:assert/strict';
import { SafetyRules } from './safety.js';

test('invalid result severity becomes a critical ERROR', () => {
  const safety = new SafetyRules({ no_false_pass_on_error: true, missing_check_is_unknown: true, tests_not_executed_is_not_tested: true, heuristic_findings_labeled: true, no_secrets_in_logs: true });
  const result = { name: 'test-check', status: 'PASS', severity: 'invalid', message: 'bad severity', evidence: ['evidence'], remediation: 'fix', confirmed: true, heuristic: false };
  safety.enforceResult(result);
  assert.equal(result.status, 'ERROR');
  assert.equal(result.severity, 'critical');
  assert.ok(safety.hasViolations());
});

test('PASS with an error is downgraded', () => {
  const safety = new SafetyRules({ no_false_pass_on_error: true, missing_check_is_unknown: true, tests_not_executed_is_not_tested: true, heuristic_findings_labeled: true, no_secrets_in_logs: true });
  const result = { name: 'check', status: 'PASS', severity: 'low', error: 'failure', message: 'claimed pass', evidence: ['evidence'], remediation: 'fix', confirmed: true, heuristic: false };
  safety.enforceResult(result);
  assert.equal(result.status, 'ERROR');
  assert.equal(result.severity, 'critical');
});
