import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import buildIntegrity from './index.js';

test('static source directories do not require generated builds', async () => {
  const root = mkdtempSync(join(tmpdir(), 'guardian-build-check-'));
  try {
    mkdirSync(join(root, 'apps', 'local'), { recursive: true });
    mkdirSync(join(root, 'apps', 'cloud'), { recursive: true });
    writeFileSync(join(root, 'apps', 'local', 'index.html'), '<html/>');
    writeFileSync(join(root, 'apps', 'cloud', 'index.html'), '<html/>');
    const findings = await buildIntegrity.checkSourceBuildMismatch(root, {
      repository: { source_dirs: ['apps/local', 'apps/cloud'], build_dirs: ['dist', 'build'] }
    });
    assert.deepEqual(findings, []);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test('build output is required when package declares a build script', async () => {
  const root = mkdtempSync(join(tmpdir(), 'guardian-build-script-'));
  try {
    mkdirSync(join(root, 'apps', 'local'), { recursive: true });
    writeFileSync(join(root, 'apps', 'local', 'package.json'), JSON.stringify({ scripts: { build: 'vite build' } }));
    const findings = await buildIntegrity.checkSourceBuildMismatch(root, {
      repository: { source_dirs: ['apps/local'], build_dirs: ['dist', 'build'] }
    });
    assert.equal(findings.length, 1);
    assert.equal(findings[0].type, 'missing_build_for_source');
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test('build script scan ignores dependency package manifests', async () => {
  const root = mkdtempSync(join(tmpdir(), 'guardian-build-deps-'));
  try {
    mkdirSync(join(root, 'node_modules', 'dep'), { recursive: true });
    writeFileSync(join(root, 'node_modules', 'dep', 'package.json'), JSON.stringify({ scripts: { build: 'rm -rf /' } }));
    assert.deepEqual(await buildIntegrity.checkBuildFailures(root), []);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test('source/build mismatch checker tolerates omitted config', async () => {
  const root = mkdtempSync(join(tmpdir(), 'guardian-build-defaults-'));
  try {
    mkdirSync(join(root, 'apps', 'local'), { recursive: true });
    mkdirSync(join(root, 'apps', 'cloud'), { recursive: true });
    writeFileSync(join(root, 'apps', 'local', 'index.html'), '<html/>');
    writeFileSync(join(root, 'apps', 'cloud', 'index.html'), '<html/>');
    assert.deepEqual(await buildIntegrity.checkSourceBuildMismatch(root, undefined), []);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});
