import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import alerting from './index.js';

test('alerting integration validation checks Guardian workflow only', async () => {
  const root = mkdtempSync(join(tmpdir(), 'guardian-alerting-'));
  try {
    mkdirSync(join(root, '.github', 'workflows'), { recursive: true });
    writeFileSync(join(root, '.github', 'workflows', 'tests.yml'), 'name: Tests\n');
    writeFileSync(join(root, '.github', 'workflows', 'guardian.yml'), 'name: Guardian\nGUARDIAN_GITHUB_TOKEN: token\n');
    const result = await alerting.checkGitHubIntegration(root, {});
    assert.equal(result.configured, true);
    assert.deepEqual(result.issues, []);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test('PR comment capability checker recognizes update helpers', async () => {
  const root = mkdtempSync(join(tmpdir(), 'guardian-alerting-comments-'));
  try {
    mkdirSync(join(root, 'guardian', 'core'), { recursive: true });
    writeFileSync(join(root, 'guardian', 'core', 'github.js'), 'postPRComment(){}; findExistingComment(){};');
    const result = await alerting.checkPRComments(root);
    assert.deepEqual(result.issues, []);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});
