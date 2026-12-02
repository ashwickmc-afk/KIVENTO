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

test('Check Run annotations use repo-relative paths and valid severity levels', () => {
  const integration = new GitHubIntegration({ repo: 'owner/repo', token_env: 'UNSET_TEST_TOKEN' });
  const prior = process.env.GITHUB_WORKSPACE;
  process.env.GITHUB_WORKSPACE = '/workspace/repo';
  try {
    const output = integration.formatCheckRunOutput([
      { name: 'critical', status: 'FAIL', severity: 'critical', file: '/workspace/repo/apps/local/a.js', line: 7, message: 'bad' },
      { name: 'medium', status: 'FAIL', severity: 'medium', file: '/workspace/repo/apps/local/b.js', line: 2, message: 'warn' },
      { name: 'low', status: 'FAIL', severity: 'low', file: '/workspace/repo/apps/local/c.js', line: 1, message: 'note' }
    ]);
    assert.equal(output.annotations.length, 3);
    assert.equal(output.annotations[0].path, 'apps/local/a.js');
    assert.equal(output.annotations[0].annotation_level, 'failure');
    assert.equal(output.annotations[1].annotation_level, 'warning');
    assert.equal(output.annotations[2].annotation_level, 'notice');
  } finally {
    if (prior === undefined) delete process.env.GITHUB_WORKSPACE;
    else process.env.GITHUB_WORKSPACE = prior;
  }
});
