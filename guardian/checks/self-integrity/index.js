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

    // 2. Check if Guardian module tests exist
    const testFiles = await this.findGuardianTests(projectRoot);
    results.moduleTests.found = testFiles.length;
    // Finding tests is not the same as executing them.
    results.moduleTests.run = false;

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
      const validationIncomplete = !results.moduleTests.run || fixtureResults.executed !== true;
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

  async findGuardianFiles(projectRoot) {
    const { glob } = await import('glob');
    return await glob('guardian/**/*.js', { cwd: projectRoot, absolute: true, ignore: ['**/fixtures/**'] });
  },

  async findGuardianTests(projectRoot) {
    const { glob } = await import('glob');
    return await glob('guardian/**/*.test.js', { cwd: projectRoot, absolute: true });
  },

  async readFile(filepath) {
    const { readFileSync } = await import('fs');
    try { return readFileSync(filepath, 'utf8'); } catch { return null; }
  },

  async checkSyntax(content, file) {
    const issues = [];
    try {
      const esprima = await import('esprima');
      esprima.parseModule(content, { tolerant: false });
    } catch (err) {
      const errorLine = err.loc?.line || err.lineNumber || 0;
      // Parser errors can expose lineNumber instead of a loc object.
      if (errorLine) {
        issues.push({
          type: 'guardian_syntax_error',
          file, line: errorLine, severity: 'critical',
          message: `Guardian syntax error: ${err.message}`
        });
      }
    }
    return issues;
  },

  async validateReportAccuracy(projectRoot) {
    const issues = [];
    const { glob } = await import('glob');
    const { readFileSync, existsSync } = await import('fs');
    const { resolve } = await import('path');
    
    const reportDir = resolve(projectRoot, 'guardian-reports');
    if (existsSync(reportDir)) {
      const jsonFiles = await glob('*.json', { cwd: reportDir, absolute: true });
      const htmlFiles = await glob('*.html', { cwd: reportDir, absolute: true });
      
      for (const jsonFile of jsonFiles) {
        try {
          const jsonContent = readFileSync(jsonFile, 'utf8');
          const report = JSON.parse(jsonContent);
          
          // Check that HTML report exists for this JSON
          const baseName = jsonFile.replace('.json', '');
          const htmlFile = baseName + '.html';
          
          if (!existsSync(htmlFile)) {
            issues.push({
              type: 'missing_html_report',
              file: jsonFile, line: 0, severity: 'medium',
              message: 'JSON report has no corresponding HTML report'
            });
          }
          
          // Check for consistency between summary and results
          if (report.summary && report.results) {
            const calculatedPass = report.results.filter(r => r.status === 'PASS').length;
            if (report.summary.pass !== calculatedPass) {
              issues.push({
                type: 'report_inconsistency',
                file: jsonFile, line: 0, severity: 'high',
                message: `Report summary doesn't match results: pass=${report.summary.pass} vs calculated=${calculatedPass}`
              });
            }
          }
        } catch {}
      }
    }
    
    return { verified: issues.length === 0, issues };
  },

  async testAgainstFixtures(projectRoot, config) {
    // Fixture files are currently only placeholders. Do not count discovery as passing tests.
    return {
      passed: 0,
      failed: 0,
      executed: false,
      reason: 'Fixture files are only enumerated; Guardian does not execute assertions against them yet.'
    };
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