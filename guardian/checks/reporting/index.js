/**
 * Guardian Reporting Check (P1)
 * Validates report completeness, severity levels, evidence, remediation, trends
 */

export default {
  name: 'reporting',
  
  async run(projectRoot, config, safety) {
    const issues = [];
    const results = {
      passFailPerCheck: { verified: false, issues: [] },
      severityLevels: { verified: false, issues: [] },
      exactFileLine: { verified: false, issues: [] },
      explanation: { verified: false, issues: [] },
      evidence: { verified: false, issues: [] },
      remediation: { verified: false, issues: [] },
      confirmedVsSuspicious: { verified: false, issues: [] },
      skippedChecks: { verified: false, issues: [] },
      testCounts: { verified: false, issues: [] },
      executionDuration: { verified: false, issues: [] },
      healthSummary: { verified: false, issues: [] },
      trendTracking: { verified: false, issues: [] }
    };

    // Check latest report
    const latestReport = await this.getLatestReport(projectRoot);
    if (!latestReport) {
      issues.push({
        type: 'no_reports_found',
        file: 'guardian-reports/', line: 0, severity: 'high',
        message: 'No Guardian reports found'
      });
      
      return {
        name: 'reporting',
        status: 'FAIL',
        severity: 'high',
        message: 'No reports to validate',
        evidence: ['No reports found in guardian-reports/'],
        remediation: 'Run Guardian to generate reports',
        confirmed: true,
        heuristic: false
      };
    }

    // Validate each reporting requirement
    results.passFailPerCheck = this.checkPassFailPerCheck(latestReport);
    results.severityLevels = this.checkSeverityLevels(latestReport);
    results.exactFileLine = this.checkExactFileLine(latestReport);
    results.explanation = this.checkExplanation(latestReport);
    results.evidence = this.checkEvidence(latestReport);
    results.remediation = this.checkRemediation(latestReport);
    results.confirmedVsSuspicious = this.checkConfirmedVsSuspicious(latestReport);
    results.skippedChecks = this.checkSkippedChecks(latestReport);
    results.testCounts = this.checkTestCounts(latestReport);
    results.executionDuration = this.checkExecutionDuration(latestReport);
    results.healthSummary = this.checkHealthSummary(latestReport);
    results.trendTracking = await this.checkTrendTracking(projectRoot, latestReport);

    // Collect all issues
    for (const [key, value] of Object.entries(results)) {
      issues.push(...value.issues);
    }

    const totalIssues = issues.length;
    
    if (totalIssues === 0) {
      return {
        name: 'reporting',
        status: 'PASS',
        severity: 'low',
        message: 'Reporting checks passed',
        evidence: ['All reporting requirements validated'],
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
      name: 'reporting',
      status: 'FAIL',
      severity,
      message: `Found ${totalIssues} reporting issue(s)`,
      evidence: issues.map(i => `${i.file}:${i.line} - ${i.message}`).slice(0, 20),
      remediation: 'Fix reporting completeness and accuracy',
      confirmed: true,
      heuristic: true
    };
  },

  async getLatestReport(projectRoot) {
    const { glob } = await import('glob');
    const { readFileSync, existsSync } = await import('fs');
    const { resolve } = await import('path');
    
    const reportDir = resolve(projectRoot, 'guardian-reports');
    if (!existsSync(reportDir)) return null;
    
    const jsonFiles = await glob('*.json', { cwd: reportDir, absolute: true });
    if (jsonFiles.length === 0) return null;
    
    // Get most recent
    const { statSync } = await import('fs');
    let latest = jsonFiles[0];
    let latestTime = 0;
    
    for (const file of jsonFiles) {
      try {
        const mtime = statSync(file).mtimeMs;
        if (mtime > latestTime) {
          latestTime = mtime;
          latest = file;
        }
      } catch {}
    }
    
    try {
      const content = readFileSync(latest, 'utf8');
      return JSON.parse(content);
    } catch {
      return null;
    }
  },

  checkPassFailPerCheck(report) {
    const issues = [];
    if (!report.results) {
      issues.push({ type: 'missing_results', file: 'report', line: 0, severity: 'critical', message: 'Report missing results array' });
      return { verified: false, issues };
    }
    
    for (const result of report.results) {
      if (!result.status || !['PASS', 'FAIL', 'UNKNOWN', 'NOT_TESTED', 'ERROR', 'SKIPPED'].includes(result.status)) {
        issues.push({ type: 'invalid_status', file: result.name, line: 0, severity: 'high', message: `Invalid status: ${result.status}` });
      }
    }
    
    return { verified: issues.length === 0, issues };
  },

  checkSeverityLevels(report) {
    const issues = [];
    const validSeverities = ['critical', 'high', 'medium', 'low'];
    
    if (!report.results) return { verified: false, issues: [{ type: 'missing_results', file: 'report', line: 0, severity: 'critical', message: 'Report missing results' }] };
    
    for (const result of report.results) {
      if (!result.severity || !validSeverities.includes(result.severity)) {
        issues.push({ type: 'invalid_severity', file: result.name, line: 0, severity: 'high', message: `Invalid severity: ${result.severity}` });
      }
    }
    
    return { verified: issues.length === 0, issues };
  },

  checkExactFileLine(report) {
    const issues = [];
    
    if (!report.results) return { verified: false, issues: [] };
    
    for (const result of report.results) {
      if (result.status === 'FAIL' || result.status === 'ERROR') {
        if (!result.file) {
          issues.push({ type: 'missing_file', file: result.name, line: 0, severity: 'medium', message: 'Failed check missing file reference' });
        }
        if (!result.line) {
          issues.push({ type: 'missing_line', file: result.name, line: 0, severity: 'medium', message: 'Failed check missing line number' });
        }
      }
    }
    
    return { verified: issues.length === 0, issues };
  },

  checkExplanation(report) {
    const issues = [];
    
    if (!report.results) return { verified: false, issues: [] };
    
    for (const result of report.results) {
      if (!result.message || result.message.length < 10) {
        issues.push({ type: 'missing_explanation', file: result.name, line: 0, severity: 'medium', message: 'Check missing adequate explanation' });
      }
    }
    
    return { verified: issues.length === 0, issues };
  },

  checkEvidence(report) {
    const issues = [];
    
    if (!report.results) return { verified: false, issues: [] };
    
    for (const result of report.results) {
      if ((result.status === 'FAIL' || result.status === 'ERROR') && (!result.evidence || result.evidence.length === 0)) {
        issues.push({ type: 'missing_evidence', file: result.name, line: 0, severity: 'high', message: 'Failed check missing evidence' });
      }
    }
    
    return { verified: issues.length === 0, issues };
  },

  checkRemediation(report) {
    const issues = [];
    
    if (!report.results) return { verified: false, issues: [] };
    
    for (const result of report.results) {
      if (!result.remediation || result.remediation.length < 5) {
        issues.push({ type: 'missing_remediation', file: result.name, line: 0, severity: 'medium', message: 'Check missing remediation guidance' });
      }
    }
    
    return { verified: issues.length === 0, issues };
  },

  checkConfirmedVsSuspicious(report) {
    const issues = [];
    
    if (!report.results) return { verified: false, issues: [] };
    
    for (const result of report.results) {
      if (result.confirmed === undefined) {
        issues.push({ type: 'missing_confirmed_flag', file: result.name, line: 0, severity: 'medium', message: 'Check missing confirmed/suspicious flag' });
      }
      if (result.heuristic === undefined) {
        issues.push({ type: 'missing_heuristic_flag', file: result.name, line: 0, severity: 'medium', message: 'Check missing heuristic flag' });
      }
    }
    
    return { verified: issues.length === 0, issues };
  },

  checkSkippedChecks(report) {
    const issues = [];
    
    if (!report.results) return { verified: false, issues: [] };
    
    const skipped = report.results.filter(r => r.status === 'SKIPPED');
    if (skipped.length > 0) {
      // This is info, not an error - but we want to make sure they're visible
      issues.push({ type: 'skipped_checks_found', file: 'report', line: 0, severity: 'low', message: `${skipped.length} checks were skipped` });
    }
    
    return { verified: true, issues };
  },

  checkTestCounts(report) {
    const issues = [];
    
    if (!report.summary) {
      issues.push({ type: 'missing_summary', file: 'report', line: 0, severity: 'high', message: 'Report missing summary' });
      return { verified: false, issues };
    }
    
    if (report.summary.total_checks === undefined) {
      issues.push({ type: 'missing_test_counts', file: 'report', line: 0, severity: 'medium', message: 'Report missing test counts' });
    }
    
    return { verified: issues.length === 0, issues };
  },

  checkExecutionDuration(report) {
    const issues = [];
    
    if (!report.metadata || !report.metadata.duration_seconds) {
      issues.push({ type: 'missing_duration', file: 'report', line: 0, severity: 'low', message: 'Report missing execution duration' });
    }
    
    return { verified: issues.length === 0, issues };
  },

  checkHealthSummary(report) {
    const issues = [];
    
    if (!report.summary || !report.summary.overall_health) {
      issues.push({ type: 'missing_health_summary', file: 'report', line: 0, severity: 'high', message: 'Report missing overall health summary' });
    }
    
    return { verified: issues.length === 0, issues };
  },

  async checkTrendTracking(projectRoot, report) {
    const issues = [];
    const { glob } = await import('glob');
    const { readFileSync, existsSync } = await import('fs');
    const { resolve } = await import('path');
    
    const reportDir = resolve(projectRoot, 'guardian-reports');
    if (!existsSync(reportDir)) return { verified: false, issues: [] };
    
    const jsonFiles = await glob('*.json', { cwd: reportDir, absolute: true });
    if (jsonFiles.length < 2) {
      issues.push({ type: 'insufficient_history', file: 'guardian-reports/', line: 0, severity: 'low', message: 'Need at least 2 runs for trend tracking' });
    }
    
    return { verified: issues.length === 0, issues };
  }
};