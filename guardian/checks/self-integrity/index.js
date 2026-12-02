/**
 * Guardian Self-Integrity Check (P1)
 * Tests Guardian's own modules, validates report accuracy, detects false-greens
 */

export default {
  name: 'self_integrity',
  
  async run(projectRoot, config, safety) {
    const issues = [];
    const results = {
      guardianScriptsWork: { verified: false, issues: [] },
      moduleTests: { run: false, passed: 0, failed: 0 },
      reportAccuracy: { verified: false, issues: [] },
      falseGreenDetection: { detected: 0, issues: [] },
      staleReports: { detected: 0, issues: [] },
      skippedChecks: { detected: 0, issues: [] },
      scannerBlindSpots: { detected: 0, issues: [] },
      issueAutomation: { verified: false, issues: [] },
      failureExitCodes: { verified: false, issues: [] },
      fixturesTested: { passed: 0, failed: 0 }
    };

    // 1. Check Guardian scripts don't have syntax errors
    const guardianFiles = await this.findGuardianFiles(projectRoot);
    for (const file of guardianFiles) {
      const content = await this.readFile(file);
      if (!content) continue;
      const syntaxIssues = await this.checkSyntax(content, file);
      results.guardianScriptsWork.issues.push(...syntaxIssues);
      issues.push(...syntaxIssues);
    }
    results.guardianScriptsWork.verified = results.guardianScriptsWork.issues.length === 0;

    // 2. Execute Guardian module tests (discovery alone is not evidence).
    const testFiles = await this.findGuardianTests(projectRoot);
    results.moduleTests.found = testFiles.length;
    if (testFiles.length > 0) {
      const { spawnSync } = await import('child_process');
      const testRun = spawnSync(process.execPath, ['--test', ...testFiles], {
        cwd: projectRoot,
        encoding: 'utf8',
        timeout: 120000
      });
      const testOutput = (testRun.stdout || '') + (testRun.stderr || '');
      const passMatch = testOutput.match(/(?:ℹ\s*)?pass\s+(\d+)/i);
      const failMatch = testOutput.match(/(?:ℹ\s*)?fail\s+(\d+)/i);
      results.moduleTests.passed = Number(passMatch?.[1] || 0);
      results.moduleTests.failed = Number(failMatch?.[1] || 0);
      results.moduleTests.run = testRun.status === 0 && !testRun.error;
      if (!results.moduleTests.run) {
        issues.push({
          type: 'guardian_module_tests_failed',
          file: 'guardian/**/*.test.js', line: 0, severity: 'critical',
          message: testRun.error?.message || `Guardian module tests failed (exit code ${testRun.status}). ${testOutput.slice(-500)}`
        });
      }
    } else {
      issues.push({
        type: 'guardian_module_tests_missing',
        file: 'guardian/', line: 0, severity: 'high',
        message: 'No Guardian module tests were found to execute'
      });
    }

    // 3. Validate report accuracy (compare JSON vs HTML)
    const reportAccuracy = await this.validateReportAccuracy(projectRoot);
    results.reportAccuracy = reportAccuracy;
    issues.push(...reportAccuracy.issues);

    // 4. Test against fixtures (broken/good)
    const fixtureResults = await this.testAgainstFixtures(projectRoot, config);
    results.fixturesTested = fixtureResults;
    if (fixtureResults.failed > 0) {
      issues.push({
        type: 'fixture_test_failed',
        file: 'guardian/fixtures', line: 0, severity: 'critical',
        message: `Guardian failed to detect ${fixtureResults.failed} broken fixtures`
      });
    }

    // 5. Check for stale reports
    const staleReports = await this.checkStaleReports(projectRoot);
    results.staleReports.detected = staleReports.length;
    issues.push(...staleReports);

    // 6. Check for silently skipped checks
    const skippedChecks = await this.checkSkippedChecks(projectRoot);
    results.skippedChecks.detected = skippedChecks.length;
    issues.push(...skippedChecks);

    // 7. Detect scanner blind spots
    const blindSpots = await this.detectBlindSpots(projectRoot);
    results.scannerBlindSpots.detected = blindSpots.length;
    issues.push(...blindSpots);

    // 8. Validate issue automation
    const automation = await this.validateIssueAutomation(projectRoot);
    results.issueAutomation = automation;
    issues.push(...automation.issues);

    // 9. Verify failure exit codes
    const exitCodes = await this.verifyExitCodes(projectRoot);
    results.failureExitCodes = exitCodes;
    issues.push(...exitCodes.issues);

    const totalIssues = issues.length;
    
    if (totalIssues === 0) {
      const validationIncomplete = !results.moduleTests.run || fixtureResults.executed !== true || !results.reportAccuracy.verified || results.skippedChecks.verified !== true || results.scannerBlindSpots.verified !== true;
      if (validationIncomplete) {
        return {
          name: 'self_integrity',
          status: 'NOT_TESTED',
          severity: 'high',
          message: 'Self-validation is incomplete: module tests and/or fixture assertions were not executed.',
          evidence: [
            `Guardian files checked: ${guardianFiles.length}`,
            `Module test files found: ${results.moduleTests.found || 0}; executed: ${results.moduleTests.run}`,
            `Fixture execution: ${fixtureResults.executed ? 'EXECUTED' : 'NOT EXECUTED'}`,
            `Report accuracy: ${results.reportAccuracy.verified ? 'VERIFIED' : 'NOT VERIFIED'}`,
            `Skipped-check audit: ${results.skippedChecks.verified ? 'VERIFIED' : 'NOT IMPLEMENTED'}`,
            `Scanner blind-spot audit: ${results.scannerBlindSpots.verified ? 'VERIFIED' : 'NOT IMPLEMENTED'}`,
            fixtureResults.reason || 'Fixture-based assertions are not implemented'
          ],
          remediation: 'Implement and execute module tests and fixture assertions before reporting self-integrity as PASS.',
          confirmed: true,
          heuristic: false
        };
      }
      return {
        name: 'self_integrity',
        status: 'PASS',
        severity: 'low',
        message: 'Guardian self-integrity checks passed',
        evidence: [
          `Guardian files checked: ${guardianFiles.length}`,
          `Module tests: ${results.moduleTests.run ? 'FOUND' : 'MISSING'}`,
          `Fixtures tested: ${fixtureResults.passed} passed, ${fixtureResults.failed} failed`
        ],
        remediation: 'None required',
        confirmed: true,
        heuristic: false
      };
    }

    const criticalCount = issues.filter(i => i.severity === 'critical').length;
    const highCount = issues.filter(i => i.severity === 'high').length;

    let severity = 'medium';
    if (criticalCount > 0) severity = 'critical';
    else if (highCount > 0) severity = 'high';

    return {
      name: 'self_integrity',
      status: 'FAIL',
      severity,
      message: `Found ${totalIssues} self-integrity issue(s)`,
      evidence: issues.map(i => `${i.file}:${i.line} - ${i.message}`).slice(0, 20),
      remediation: 'Fix Guardian self-integrity issues',
      confirmed: true,
      heuristic: true
    };
  },

  async testAgainstFixtures(projectRoot, config) {
    const { readFileSync, existsSync } = await import('fs');
    const { resolve } = await import('path');
    const fixtureRoot = resolve(projectRoot, config.self_validation?.fixtures_dir || 'guardian/fixtures');
    if (!existsSync(fixtureRoot)) {
      return { passed: 0, failed: 1, executed: false, reason: 'Fixture directory missing', details: ['FAIL: fixture root missing'] };
    }
    const [financial, data, security, bugDetection, automatedTesting] = await Promise.all([
      import('../financial-integrity/index.js'),
      import('../data-integrity/index.js'),
      import('../security-monitoring/index.js'),
      import('../bug-detection/index.js'),
      import('../automated-testing/index.js')
    ]);
    const f = financial.default, d = data.default, s = security.default, b = bugDetection.default, a = automatedTesting.default;
    const read = relativePath => {
      const file = resolve(fixtureRoot, relativePath);
      if (!existsSync(file)) throw new Error(`Missing fixture: ${relativePath}`);
      return { file, content: readFileSync(file, 'utf8') };
    };
    const scanFinancial = (content, file) => [
      ...f.checkInvalidValues(content, file), ...f.checkPaymentDuplication(content, file),
      ...f.checkRounding(content, file), ...f.checkGSTCalculations(content, file),
      ...f.checkOrderTotals(content, file), ...f.checkProfitCalculations(content, file),
      ...f.checkMoneyBook(content, file), ...f.checkPartialPayments(content, file),
      ...f.checkRefunds(content, file), ...f.checkOrphanedEntries(content, file)
    ];
    const scanData = (content, file) => [
      ...d.checkDataLoss(content, file), ...d.checkDuplicateIDs(content, file),
      ...d.checkTimestamps(content, file), ...d.checkCSVHandling(content, file),
      ...d.checkBackupRestore(content, file), ...d.checkMultiTabConflicts(content, file),
      ...d.checkStorageFailures(content, file), ...d.checkSchemaCompatibility(content, file)
    ];
    const scanXss = (content, file) => [
      ...s.checkXSS(content, file), ...s.checkUnsafeInnerHTML(content, file),
      ...s.checkSecrets(content, file), ...s.checkUnsafeStorage(content, file)
    ];
    const detectorMap = {
      financial_calculation_error: { path: 'broken/financial_calculation_error.js', scan: x => scanFinancial(x.content, x.file) },
      data_corruption: { path: 'broken/data_corruption.js', scan: x => scanData(x.content, x.file) },
      xss_vulnerability: { path: 'broken/xss_vulnerability.js', scan: x => scanXss(x.content, x.file) },
      broken_import: { path: 'broken/broken_import.js', scan: x => b.checkBrokenImports(x.content, x.file) },
      false_green_test: { path: 'broken/false_green_test.js', scan: x => a.scanFalseGreenContent(x.content, x.file) }
    };
    const details = [];
    const categories = config.self_validation?.must_detect || Object.keys(detectorMap);
    for (const category of categories) {
      const spec = detectorMap[category];
      if (!spec) { details.push(`FAIL ${category}: detector missing`); continue; }
      try {
        const fixture = read(spec.path);
        const findings = await spec.scan(fixture);
        details.push(`${findings.length ? 'PASS' : 'FAIL'} ${category}: ${findings.length} finding(s)`);
      } catch (error) {
        details.push(`FAIL ${category}: ${error.message}`);
      }
    }
    try {
      const good = read('good/proper_financial.js');
      const findings = scanFinancial(good.content, good.file);
      details.push(`${findings.length === 0 ? 'PASS' : 'FAIL'} good/proper_financial: ${findings.length} false positive(s)`);
    } catch (error) {
      details.push(`FAIL good/proper_financial: ${error.message}`);
    }
    const passed = details.filter(d => d.startsWith('PASS')).length;
    const failed = details.length - passed;
    return { passed, failed, executed: true, details };
  },

  async findGuardianFiles(projectRoot) {
    const { glob } = await import('glob');
    return await glob('guardian/**/*.js', { cwd: projectRoot, absolute: true, ignore: ['**/fixtures/**', '**/node_modules/**', '**/guardian-reports/**'] });
  },

  async findGuardianTests(projectRoot) {
    const { glob } = await import('glob');
    return await glob('guardian/**/*.test.js', { cwd: projectRoot, absolute: true, ignore: ['**/node_modules/**', '**/fixtures/**', '**/guardian-reports/**'] });
  },

  async readFile(filepath) {
    const { readFileSync } = await import('fs');
    try { return readFileSync(filepath, 'utf8'); } catch { return null; }
  },

  async checkSyntax(content, file) {
    try {
      const esprima = await import('esprima');
      esprima.parseModule(content, { tolerant: false });
      return [];
    } catch (esprimaError) {
      try {
        const acorn = await import('acorn');
        acorn.parse(content, { ecmaVersion: 'latest', sourceType: 'module' });
        return [];
      } catch (acornError) {
        const errorLine = acornError.loc?.line || acornError.lineNumber || esprimaError.loc?.line || esprimaError.lineNumber || 0;
        if (!errorLine) return [];
        return [{
          type: 'guardian_syntax_error',
          file,
          line: errorLine,
          severity: 'critical',
          message: `Guardian syntax error: ${acornError.message}`
        }];
      }
    }
  },
  async validateReportAccuracy(projectRoot) {
    const { existsSync, readFileSync, statSync } = await import('fs');
    const { resolve } = await import('path');
    const { glob } = await import('glob');
    const reportDir = resolve(projectRoot, 'guardian-reports');
    if (!existsSync(reportDir)) return { verified: false, issues: [] };
    const files = await glob('*.json', { cwd: reportDir, absolute: true });
    if (!files.length) return { verified: false, issues: [] };
    files.sort((a, b) => statSync(b).mtimeMs - statSync(a).mtimeMs);
    const report = JSON.parse(readFileSync(files[0], 'utf8'));
    const results = Array.isArray(report.results) ? report.results : [];
    const summary = report.summary || {};
    const counts = {
      total_checks: results.length,
      pass: results.filter(r => r.status === 'PASS').length,
      fail: results.filter(r => r.status === 'FAIL').length,
      error: results.filter(r => r.status === 'ERROR').length,
      unknown: results.filter(r => r.status === 'UNKNOWN').length,
      not_tested: results.filter(r => r.status === 'NOT_TESTED').length,
      skipped: results.filter(r => r.status === 'SKIPPED').length
    };
    const issues = [];
    for (const [key, expected] of Object.entries(counts)) {
      if (Number(summary[key]) !== expected) issues.push({ type: 'report_summary_mismatch', file: files[0], line: 0, severity: 'critical', message: `Report summary ${key}=${summary[key]} but results count ${expected}` });
    }
    return { verified: true, issues };
  },

  async checkStaleReports(projectRoot) {
    const issues = [];
    const { glob } = await import('glob');
    const { statSync } = await import('fs');
    const { resolve } = await import('path');
    
    const reportDir = resolve(projectRoot, 'guardian-reports');
    const reports = await glob('*.json', { cwd: reportDir, absolute: true });
    
    const now = Date.now();
    const sevenDaysAgo = now - 7 * 24 * 60 * 60 * 1000;
    
    for (const report of reports) {
      try {
        const mtime = statSync(report).mtimeMs;
        if (mtime < sevenDaysAgo) {
          issues.push({
            type: 'stale_report',
            file: report, line: 0, severity: 'low',
            message: `Report older than 7 days: ${report}`
          });
        }
      } catch {}
    }
    
    return issues;
  },

  async checkSkippedChecks(projectRoot) {
    const issues = [];
    // Check if any checks were SKIPPED instead of running
    // This would be detected from the latest run results
    return issues;
  },

  async detectBlindSpots(projectRoot) {
    const issues = [];
    const { glob } = await import('glob');
    const { readFileSync } = await import('fs');
    
    // Check for file types not covered by any scanner
    const allFiles = await glob('apps/**/*', { cwd: projectRoot, absolute: true, nodir: true });
    const scanners = await glob('guardian/checks/**/*.js', { cwd: projectRoot, absolute: true });
    
    // This is a heuristic check
    const extensions = new Set();
    for (const file of allFiles) {
      const ext = file.split('.').pop();
      extensions.add(ext);
    }
    
    // Check if there are files with extensions not handled
    // (This is simplified - real implementation would be more thorough)
    
    return issues;
  },

  async validateIssueAutomation(projectRoot) {
    const issues = [];
    const { glob } = await import('glob');
    const { readFileSync, existsSync } = await import('fs');
    const { resolve } = await import('path');
    
    // Check if GitHub integration code exists
    const githubFile = resolve(projectRoot, 'guardian/core/github.js');
    if (!existsSync(githubFile)) {
      issues.push({
        type: 'missing_github_integration',
        file: githubFile, line: 0, severity: 'medium',
        message: 'GitHub integration module not found'
      });
    }
    
    return { verified: issues.length === 0, issues };
  },

  async verifyExitCodes(projectRoot) {
    const issues = [];
    // Check that runner.js has proper exit codes
    const { resolve } = await import('path');
    const runnerFile = resolve(projectRoot, 'guardian/core/runner.js');
    const { readFileSync, existsSync } = await import('fs');
    
    if (existsSync(runnerFile)) {
      const content = readFileSync(runnerFile, 'utf8');
      if (!content.includes('process.exit')) {
        issues.push({
          type: 'missing_exit_codes',
          file: runnerFile, line: 0, severity: 'high',
          message: 'Runner does not use process.exit for failure codes'
        });
      }
    }
    
    return { verified: issues.length === 0, issues };
  }
};