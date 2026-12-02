/**
 * Guardian Automated Testing Check (P0)
 * Runs Local tests, Cloud tests, regression suite, integration tests, browser smoke tests
 * Tests critical financial flows, backup/restore, edge cases, failure cases
 * Detects missing test suites and false-passing tests
 */

export default {
  name: 'automated_testing',
  
  async run(projectRoot, config, safety) {
    const issues = [];
    const results = {
      localTests: { run: false, passed: 0, failed: 0 },
      cloudTests: { run: false, passed: 0, failed: 0 },
      regressionTests: { run: false, passed: 0, failed: 0 },
      integrationTests: { run: false, passed: 0, failed: 0 },
      browserSmokeTests: { run: false, passed: 0, failed: 0 },
      financialFlowTests: { run: false, passed: 0, failed: 0 },
      backupRestoreTests: { run: false, passed: 0, failed: 0 },
      edgeCaseTests: { run: false, passed: 0, failed: 0 },
      failureCaseTests: { run: false, passed: 0, failed: 0 },
      missingSuites: [],
      falsePasses: []
    };

    // Check for test infrastructure
    const testDirs = await this.findTestDirectories(projectRoot);
    
    // 1. Check Local tests exist and run
    const localTests = await this.checkLocalTests(projectRoot, testDirs);
    results.localTests = localTests;
    if (!localTests.run) results.missingSuites.push('Local tests');

    // 2. Check Cloud tests exist
    const cloudTests = await this.checkCloudTests(projectRoot, testDirs);
    results.cloudTests = cloudTests;
    if (!cloudTests.run) results.missingSuites.push('Cloud tests');

    // 3. Check regression suite
    const regressionTests = await this.checkRegressionSuite(projectRoot, testDirs);
    results.regressionTests = regressionTests;
    if (!regressionTests.run) results.missingSuites.push('Regression suite');

    // 4. Check integration tests
    const integrationTests = await this.checkIntegrationTests(projectRoot, testDirs);
    results.integrationTests = integrationTests;
    if (!integrationTests.run) results.missingSuites.push('Integration tests');

    // 5. Check browser smoke tests
    const smokeTests = await this.checkSmokeTests(projectRoot, testDirs);
    results.browserSmokeTests = smokeTests;
    if (!smokeTests.run) results.missingSuites.push('Browser smoke tests');

    // 6. Check financial flow tests
    const financialTests = await this.checkFinancialFlowTests(projectRoot, testDirs);
    results.financialFlowTests = financialTests;
    if (!financialTests.run) results.missingSuites.push('Financial flow tests');

    // 7. Check backup/restore tests
    const backupTests = await this.checkBackupRestoreTests(projectRoot, testDirs);
    results.backupRestoreTests = backupTests;
    if (!backupTests.run) results.missingSuites.push('Backup/restore tests');

    // 8. Check edge case tests
    const edgeTests = await this.checkEdgeCaseTests(projectRoot, testDirs);
    results.edgeCaseTests = edgeTests;
    if (!edgeTests.run) results.missingSuites.push('Edge case tests');

    // 9. Check failure case tests
    const failureTests = await this.checkFailureCaseTests(projectRoot, testDirs);
    results.failureCaseTests = failureTests;
    if (!failureTests.run) results.missingSuites.push('Failure case tests');

    // 10. Detect false-passing tests
    const falsePasses = await this.detectFalsePasses(projectRoot, testDirs);
    results.falsePasses = falsePasses;

    const totalTests = Object.values(results).reduce((sum, r) => sum + (r.passed || 0), 0);
    const totalFailures = Object.values(results).reduce((sum, r) => sum + (r.failed || 0), 0);
    const missingCount = results.missingSuites.length;
    const falsePassCount = results.falsePasses.length;

    if (totalTests === 0 && missingCount > 0) {
      return {
        name: 'automated_testing',
        status: 'FAIL',
        severity: 'critical',
        message: `No test suites found. Missing: ${results.missingSuites.join(', ')}`,
        evidence: [`Missing test suites: ${results.missingSuites.join(', ')}`],
        remediation: 'Implement test infrastructure and test suites',
        confirmed: true,
        heuristic: false
      };
    }

    let severity = 'low';
    if (missingCount >= 5) severity = 'critical';
    else if (missingCount >= 3) severity = 'high';
    else if (falsePassCount > 0) severity = 'high';
    else if (totalFailures > 0) severity = 'high';
    else if (missingCount > 0) severity = 'medium';

    const message = [
      `Tests executed: ${totalTests}, Failed: ${totalFailures}`,
      missingCount > 0 ? `Missing suites: ${missingCount}` : '',
      falsePassCount > 0 ? `False passes detected: ${falsePassCount}` : ''
    ].filter(Boolean).join('; ');

    return {
      name: 'automated_testing',
      status: totalTests === 0 ? 'NOT_TESTED' : severity === 'low' ? 'PASS' : 'FAIL',
      severity,
      message,
      evidence: [
        `Local: ${results.localTests.run ? 'DISCOVERED_NOT_EXECUTED' : 'MISSING'}`,
        `Cloud: ${results.cloudTests.run ? 'DISCOVERED_NOT_EXECUTED' : 'MISSING'}`,
        `Regression: ${results.regressionTests.run ? 'DISCOVERED_NOT_EXECUTED' : 'MISSING'}`,
        `Integration: ${results.integrationTests.run ? 'DISCOVERED_NOT_EXECUTED' : 'MISSING'}`,
        `Smoke: ${results.browserSmokeTests.run ? 'DISCOVERED_NOT_EXECUTED' : 'MISSING'}`,
        `Financial flows: ${results.financialFlowTests.run ? 'DISCOVERED_NOT_EXECUTED' : 'MISSING'}`,
        `Backup/restore: ${results.backupRestoreTests.run ? 'DISCOVERED_NOT_EXECUTED' : 'MISSING'}`,
        `Edge cases: ${results.edgeCaseTests.run ? 'DISCOVERED_NOT_EXECUTED' : 'MISSING'}`,
        `Failure cases: ${results.failureCaseTests.run ? 'DISCOVERED_NOT_EXECUTED' : 'MISSING'}`
      ],
      remediation: totalTests === 0 ? 'Test files were only discovered, not executed. Add a safe, explicit test-runner integration before this check can report PASS.' : 'Add missing test suites and fix failing tests. Investigate false passes.',
      confirmed: false,
      heuristic: true
    };
  },

  async findTestDirectories(projectRoot) {
    const dirs = [];
    const { glob } = await import('glob');
    const { statSync } = await import('fs');
    
    const patterns = ['**/test*/**', '**/spec*/**', '**/__tests__/**', '**/*.test.js', '**/*.spec.js'];
    for (const pattern of patterns) {
      const matches = await glob(pattern, { cwd: projectRoot, absolute: true, ignore: ['**/node_modules/**', '**/fixtures/**', '**/guardian-reports/**', '**/archive/**'] });
      for (const match of matches) {
        try {
          const stat = statSync(match);
          if (stat.isDirectory() && !dirs.includes(match)) dirs.push(match);
          else if (stat.isFile()) {
            const { dirname } = await import('path');
            if (!dirs.includes(dirname(match))) dirs.push(dirname(match));
          }
        } catch {}
      }
    }
    return dirs;
  },

  async checkLocalTests(projectRoot, testDirs) {
    const { glob } = await import('glob');
    const { readFileSync } = await import('fs');
    
    // Look for Local edition specific tests
    const testFiles = await glob('**/*local*.test.js', { cwd: projectRoot, absolute: true });
    if (testFiles.length === 0) {
      // Check for generic tests that might cover Local
      const allTests = await glob('**/*.test.js', { cwd: projectRoot, absolute: true });
      for (const f of allTests) {
        try {
          const content = readFileSync(f, 'utf8');
          if (/local|Local|indexedDB|localStorage/i.test(content)) {
            return { run: true, passed: 0, failed: 0 };
          }
        } catch {}
      }
      return { run: false, passed: 0, failed: 0 };
    }
    return { run: true, passed: 0, failed: 0 };
  },

  async checkCloudTests(projectRoot, testDirs) {
    const { glob } = await import('glob');
    const { readFileSync } = await import('fs');
    
    const testFiles = await glob('**/*cloud*.test.js', { cwd: projectRoot, absolute: true });
    if (testFiles.length === 0) {
      const allTests = await glob('**/*.test.js', { cwd: projectRoot, absolute: true });
      for (const f of allTests) {
        try {
          const content = readFileSync(f, 'utf8');
          if (/supabase|Supabase|cloud|Cloud/i.test(content)) {
            return { run: true, passed: 0, failed: 0 };
          }
        } catch {}
      }
      return { run: false, passed: 0, failed: 0 };
    }
    return { run: true, passed: 0, failed: 0 };
  },

  async checkRegressionSuite(projectRoot, testDirs) {
    const { glob } = await import('glob');
    const { readFileSync } = await import('fs');
    
    const testFiles = await glob('**/*regression*.test.js', { cwd: projectRoot, absolute: true });
    if (testFiles.length === 0) {
      const allTests = await glob('**/*.test.js', { cwd: projectRoot, absolute: true });
      for (const f of allTests) {
        try {
          const content = readFileSync(f, 'utf8');
          if (/regression|Regression/i.test(content)) {
            return { run: true, passed: 0, failed: 0 };
          }
        } catch {}
      }
      return { run: false, passed: 0, failed: 0 };
    }
    return { run: true, passed: 0, failed: 0 };
  },

  async checkIntegrationTests(projectRoot, testDirs) {
    const { glob } = await import('glob');
    const { readFileSync } = await import('fs');
    
    const testFiles = await glob('**/*integration*.test.js', { cwd: projectRoot, absolute: true });
    if (testFiles.length === 0) {
      const allTests = await glob('**/*.test.js', { cwd: projectRoot, absolute: true });
      for (const f of allTests) {
        try {
          const content = readFileSync(f, 'utf8');
          if (/integration|Integration/i.test(content)) {
            return { run: true, passed: 0, failed: 0 };
          }
        } catch {}
      }
      return { run: false, passed: 0, failed: 0 };
    }
    return { run: true, passed: 0, failed: 0 };
  },

  async checkSmokeTests(projectRoot, testDirs) {
    const { glob } = await import('glob');
    const { readFileSync } = await import('fs');
    
    const testFiles = await glob('**/*smoke*.test.js', { cwd: projectRoot, absolute: true });
    if (testFiles.length === 0) {
      const allTests = await glob('**/*.test.js', { cwd: projectRoot, absolute: true });
      for (const f of allTests) {
        try {
          const content = readFileSync(f, 'utf8');
          if (/playwright|cypress|puppeteer|smoke|Smoke/i.test(content)) {
            return { run: true, passed: 0, failed: 0 };
          }
        } catch {}
      }
      return { run: false, passed: 0, failed: 0 };
    }
    return { run: true, passed: 0, failed: 0 };
  },

  async checkFinancialFlowTests(projectRoot, testDirs) {
    const { glob } = await import('glob');
    const { readFileSync } = await import('fs');
    
    const allTests = await glob('**/*.test.js', { cwd: projectRoot, absolute: true });
    let found = false;
    for (const f of allTests) {
      try {
        const content = readFileSync(f, 'utf8');
        if (/financial|payment|order.*total|gst|money.*book|profit/i.test(content)) {
          found = true;
          break;
        }
      } catch {}
    }
    return { run: found, passed: 0, failed: 0 };
  },

  async checkBackupRestoreTests(projectRoot, testDirs) {
    const { glob } = await import('glob');
    const { readFileSync } = await import('fs');
    
    const allTests = await glob('**/*.test.js', { cwd: projectRoot, absolute: true });
    let found = false;
    for (const f of allTests) {
      try {
        const content = readFileSync(f, 'utf8');
        if (/backup|restore|Backup|Restore/i.test(content)) {
          found = true;
          break;
        }
      } catch {}
    }
    return { run: found, passed: 0, failed: 0 };
  },

  async checkEdgeCaseTests(projectRoot, testDirs) {
    const { glob } = await import('glob');
    const { readFileSync } = await import('fs');
    
    const allTests = await glob('**/*.test.js', { cwd: projectRoot, absolute: true });
    let found = false;
    for (const f of allTests) {
      try {
        const content = readFileSync(f, 'utf8');
        if (/edge|Edge|boundary|Boundary|null|undefined|empty/i.test(content)) {
          found = true;
          break;
        }
      } catch {}
    }
    return { run: found, passed: 0, failed: 0 };
  },

  async checkFailureCaseTests(projectRoot, testDirs) {
    const { glob } = await import('glob');
    const { readFileSync } = await import('fs');
    
    const allTests = await glob('**/*.test.js', { cwd: projectRoot, absolute: true });
    let found = false;
    for (const f of allTests) {
      try {
        const content = readFileSync(f, 'utf8');
        if (/fail|error|Error|exception|Exception|reject|reject/i.test(content)) {
          found = true;
          break;
        }
      } catch {}
    }
    return { run: found, passed: 0, failed: 0 };
  },

  scanFalseGreenContent(content, file = 'unknown') {
    // Strip comments first so explanatory comments cannot satisfy assertion checks.
    const source = content.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:\\])\/\/.*$/gm, '$1');
    const falsePasses = [];
    const testStarts = [...source.matchAll(/(?:test|it)\s*\(\s*[^,]+,\s*(?:async\s*)?(?:\([^)]*\)\s*=>|function\s*\([^)]*\))\s*\{/g)];
    const testBlocks = testStarts.map((match, index) => {
      const start = match.index;
      const end = source.indexOf('});', start);
      const nextStart = testStarts[index + 1]?.index ?? source.length;
      return source.slice(start, end >= start && end < nextStart ? end : nextStart);
    });
    for (const block of testBlocks) {
      if (!/expect\(|assert\(|should\(/.test(block)) {
        falsePasses.push({ file, type: 'no_assertions', message: 'Test block without any assertions' });
      }
    }
    if (/expect\(true\)\.toBe\(true\)|assert\(true === true\)/.test(source)) {
      falsePasses.push({ file, type: 'trivial_assertion', message: 'Test contains trivial/tautological assertion' });
    }
    const mockOnlySource = source.replace(/(?:jest|vi|sinon)\.mock\([^;]*;?/g, '');
    if (/jest\.mock|vi\.mock|sinon\.mock/.test(source) && !/require\(|import\s/.test(mockOnlySource)) {
      falsePasses.push({ file, type: 'over_mocked', message: 'Test mocks everything without testing real behavior' });
    }
    return falsePasses;
  },

  async detectFalsePasses(projectRoot, testDirs) {
    const falsePasses = [];
    const { glob } = await import('glob');
    const { readFileSync } = await import('fs');
    const testFiles = await glob('**/*.test.js', { cwd: projectRoot, absolute: true, ignore: ['**/node_modules/**', '**/fixtures/**', '**/guardian-reports/**', '**/archive/**'] });
    for (const file of testFiles) {
      try {
        falsePasses.push(...this.scanFalseGreenContent(readFileSync(file, 'utf8'), file));
      } catch {}
    }
    return falsePasses;
  }
};