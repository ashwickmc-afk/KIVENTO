import test from 'node:test';
import assert from 'node:assert/strict';
import { GitHubIntegration } from './github.js';

test('GitHub check conclusion fails for unverified or skipped checks', () => {
  const integration = new GitHubIntegration({ repo: 'owner/repo', token_env: 'UNSET_TEST_TOKEN' });
  for (const status of ['UNKNOWN', 'NOT_TESTED', 'SKIPPED']) {
    assert.equal(integration.getConclusion([{ name: 'test', status, severity: 'high' }]), 'failure', status);
  }
});

test('GitHub check conclusion succeeds only for all-pass nonempty results', () => {
  const integration = new GitHubIntegration({ repo: 'owner/repo', token_env: 'UNSET_TEST_TOKEN' });
  assert.equal(integration.getConclusion([{ status: 'PASS', severity: 'low' }]), 'success');
  assert.equal(integration.getConclusion([]), 'neutral');
});

test('medium findings are neutral while high severity findings block', () => {
  const integration = new GitHubIntegration({ repo: 'owner/repo', token_env: 'UNSET_TEST_TOKEN' });
  const config = { severity: {
    critical: { block_merge: true, exit_code: 2 },
    high: { block_merge: true, exit_code: 1 },
    medium: { block_merge: false, exit_code: 1 },
    low: { block_merge: false, exit_code: 0 }
  } };
  assert.equal(integration.getConclusion([{ status: 'FAIL', severity: 'medium' }], config), 'neutral');
  assert.equal(integration.getConclusion([{ status: 'FAIL', severity: 'high' }], config), 'failure');
});
