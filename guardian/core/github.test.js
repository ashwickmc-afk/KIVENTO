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
