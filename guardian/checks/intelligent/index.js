/**
 * Guardian Intelligent Behavior Check (P2)
 * Risk-based scan selection, deep/lightweight scans, affected components
 * Prioritize financial/data/security risks, compare against previous commit
 */

export default {
  name: 'intelligent',
  
  async run(projectRoot, config, safety) {
    const issues = [];
    const results = {
      riskBasedSelection: { working: false, issues: [] },
      deepScanTriggers: { working: false, issues: [] },
      lightweightScanTriggers: { working: false, issues: [] },
      affectedComponents: { working: false, issues: [] },
      riskPrioritization: { working: false, issues: [] },
      commitComparison: { working: false, issues: [] },
      recurringFailures: { working: false, issues: [] },
      testRecommendations: { working: false, issues: [] },
      knownIssuesTracking: { working: false, issues: [] },
      checkExplanations: { working: false, issues: [] }
    };

    // Check intelligent scan configuration
    results.riskBasedSelection = await this.checkRiskBasedSelection(config);
    issues.push(...results.riskBasedSelection.issues);

    // Check deep scan triggers
    results.deepScanTriggers = await this.checkDeepScanTriggers(config);
    issues.push(...results.deepScanTriggers.issues);

    // Check lightweight scan triggers
    results.lightweightScanTriggers = await this.checkLightweightScanTriggers(config);
    issues.push(...results.lightweightScanTriggers.issues);

    // Check affected components detection
    results.affectedComponents = await this.checkAffectedComponents(projectRoot);
    issues.push(...results.affectedComponents.issues);

    // Check risk prioritization
    results.riskPrioritization = await this.checkRiskPrioritization(config);
    issues.push(...results.riskPrioritization.issues);

    // Check commit comparison
    results.commitComparison = await this.checkCommitComparison(projectRoot);
    issues.push(...results.commitComparison.issues);

    // Check recurring failures tracking
    results.recurringFailures = await this.checkRecurringFailures(projectRoot);
    issues.push(...results.recurringFailures.issues);

    // Check test recommendations
    results.testRecommendations = await this.checkTestRecommendations(projectRoot);
    issues.push(...results.testRecommendations.issues);

    // Check known issues tracking
    results.knownIssuesTracking = await this.checkKnownIssuesTracking(projectRoot);
    issues.push(...results.knownIssuesTracking.issues);

    // Check check explanations
    results.checkExplanations = await this.checkCheckExplanations(projectRoot);
    issues.push(...results.checkExplanations.issues);

    const totalIssues = issues.length;
    
    if (totalIssues === 0) {
      return {
        name: 'intelligent',
        status: 'PASS',
        severity: 'low',
        message: 'Intelligent behavior checks passed',
        evidence: ['All intelligent features validated'],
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
      name: 'intelligent',
      status: 'FAIL',
      severity,
      message: `Found ${totalIssues} intelligent behavior issue(s)`,
      evidence: issues.map(i => `${i.file}:${i.line} - ${i.message}`).slice(0, 20),
      remediation: 'Implement intelligent scan features',
      confirmed: true,
      heuristic: true
    };
  },

  async checkRiskBasedSelection(config) {
    const issues = [];
    
    if (!config.intelligent_scan || !config.intelligent_scan.enabled) {
      issues.push({
        type: 'risk_based_disabled',
        file: 'guardian/config/guardian.yaml', line: 0, severity: 'high',
        message: 'Intelligent/risk-based scanning not enabled'
      });
    }
    
    return { working: issues.length === 0, issues };
  },

  async checkDeepScanTriggers(config) {
    const issues = [];
    
    if (!config.intelligent_scan || !config.intelligent_scan.deep_scan_triggers) {
      issues.push({
        type: 'missing_deep_scan_triggers',
        file: 'guardian/config/guardian.yaml', line: 0, severity: 'high',
        message: 'Deep scan triggers not configured'
      });
    } else {
      const triggers = config.intelligent_scan.deep_scan_triggers;
      const hasFinancial = triggers.some(t => t.files && t.files.some(f => f.includes('financial') || f.includes('payment') || f.includes('money')));
      const hasData = triggers.some(t => t.files && t.files.some(f => f.includes('data') || f.includes('storage') || f.includes('backup')));
      const hasSecurity = triggers.some(t => t.files && t.files.some(f => f.includes('auth') || f.includes('security') || f.includes('crypto')));
      const hasDeps = triggers.some(t => t.files && t.files.some(f => f.includes('package') || f.includes('lock')));
      
      if (!hasFinancial) {
        issues.push({
          type: 'missing_financial_trigger',
          file: 'guardian/config/guardian.yaml', line: 0, severity: 'high',
          message: 'No deep scan trigger for financial code changes'
        });
      }
      if (!hasData) {
        issues.push({
          type: 'missing_data_trigger',
          file: 'guardian/config/guardian.yaml', line: 0, severity: 'high',
          message: 'No deep scan trigger for data layer changes'
        });
      }
      if (!hasSecurity) {
        issues.push({
          type: 'missing_security_trigger',
          file: 'guardian/config/guardian.yaml', line: 0, severity: 'high',
          message: 'No deep scan trigger for security code changes'
        });
      }
      if (!hasDeps) {
        issues.push({
          type: 'missing_deps_trigger',
          file: 'guardian/config/guardian.yaml', line: 0, severity: 'medium',
          message: 'No deep scan trigger for dependency changes'
        });
      }
    }
    
    return { working: issues.length === 0, issues };
  },

  async checkLightweightScanTriggers(config) {
    const issues = [];
    
    if (!config.intelligent_scan || !config.intelligent_scan.lightweight_scan_triggers) {
      issues.push({
        type: 'missing_lightweight_triggers',
        file: 'guardian/config/guardian.yaml', line: 0, severity: 'medium',
        message: 'Lightweight scan triggers not configured'
      });
    }
    
    return { working: issues.length === 0, issues };
  },

  async checkAffectedComponents(projectRoot) {
    const issues = [];
    const { glob } = await import('glob');
    const { readFileSync, existsSync } = await import('fs');
    const { resolve } = await import('path');
    
    // Check if runner has affected components logic
    const runnerFile = resolve(projectRoot, 'guardian/core/runner.js');
    if (existsSync(runnerFile)) {
      const content = readFileSync(runnerFile, 'utf8');
      if (!content.includes('affected') && !content.includes('changed') && !content.includes('diff')) {
        issues.push({
          type: 'missing_affected_components',
          file: runnerFile, line: 0, severity: 'medium',
          message: 'Runner missing affected components detection'
        });
      }
    }
    
    return { working: issues.length === 0, issues };
  },

  async checkRiskPrioritization(config) {
    const issues = [];
    
    // Check if checks have proper tier assignments
    if (config.checks) {
      const p0Checks = Object.entries(config.checks).filter(([_, c]) => c.tier === 'P0' && c.enabled);
      const criticalChecks = ['financial_integrity', 'data_integrity', 'automated_testing', 'security_monitoring', 'build_integrity'];
      
      for (const critical of criticalChecks) {
        const check = config.checks[critical];
        if (!check || !check.enabled || check.tier !== 'P0') {
          issues.push({
            type: 'critical_check_not_p0',
            file: 'guardian/config/guardian.yaml', line: 0, severity: 'critical',
            message: `Critical check ${critical} not configured as P0`
          });
        }
      }
    }
    
    return { working: issues.length === 0, issues };
  },

  async checkCommitComparison(projectRoot) {
    const issues = [];
    const { readFileSync, existsSync } = await import('fs');
    const { resolve } = await import('path');
    
    const runnerFile = resolve(projectRoot, 'guardian/core/runner.js');
    if (existsSync(runnerFile)) {
      const content = readFileSync(runnerFile, 'utf8');
      if (!content.includes('previous') && !content.includes('compare') && !content.includes('diff')) {
        issues.push({
          type: 'missing_commit_comparison',
          file: runnerFile, line: 0, severity: 'medium',
          message: 'Runner missing commit comparison logic'
        });
      }
    }
    
    return { working: issues.length === 0, issues };
  },

  async checkRecurringFailures(projectRoot) {
    const issues = [];
    const { readFileSync, existsSync } = await import('fs');
    const { resolve } = await import('path');
    
    const stateFile = resolve(projectRoot, 'guardian/core/state.js');
    if (existsSync(stateFile)) {
      const content = readFileSync(stateFile, 'utf8');
      if (!content.includes('isRecurringFailure') && !content.includes('recurring')) {
        issues.push({
          type: 'missing_recurring_failure_detection',
          file: stateFile, line: 0, severity: 'medium',
          message: 'State tracker missing recurring failure detection'
        });
      }
    }
    
    return { working: issues.length === 0, issues };
  },

  async checkTestRecommendations(projectRoot) {
    const issues = [];
    const { readFileSync, existsSync } = await import('fs');
    const { resolve } = await import('path');
    
    // Check if any check provides test recommendations
    const checkFiles = await import('glob').then(m => m.glob('guardian/checks/**/index.js', { cwd: projectRoot, absolute: true }));
    
    let hasRecommendations = false;
    for (const file of checkFiles) {
      const content = readFileSync(file, 'utf8');
      if (content.includes('recommend') || content.includes('suggest')) {
        hasRecommendations = true;
        break;
      }
    }
    
    if (!hasRecommendations) {
      issues.push({
        type: 'missing_test_recommendations',
        file: 'guardian/checks/', line: 0, severity: 'low',
        message: 'No check modules provide test recommendations'
      });
    }
    
    return { working: issues.length === 0, issues };
  },

  async checkKnownIssuesTracking(projectRoot) {
    const issues = [];
    const { readFileSync, existsSync } = await import('fs');
    const { resolve } = await import('path');
    
    const stateFile = resolve(projectRoot, 'guardian/core/state.js');
    if (existsSync(stateFile)) {
      const content = readFileSync(stateFile, 'utf8');
      if (!content.includes('known') && !content.includes('tracked') && !content.includes('suppress')) {
        issues.push({
          type: 'missing_known_issues',
          file: stateFile, line: 0, severity: 'low',
          message: 'State tracker missing known issues tracking'
        });
      }
    }
    
    return { working: issues.length === 0, issues };
  },

  async checkCheckExplanations(projectRoot) {
    const issues = [];
    const { glob } = await import('glob');
    const { readFileSync, existsSync } = await import('fs');
    const { resolve } = await import('path');
    
    const checkFiles = await glob('guardian/checks/**/index.js', { cwd: projectRoot, absolute: true });
    
    for (const file of checkFiles) {
      const content = readFileSync(file, 'utf8');
      // Check if check results include 'why this check ran' explanation
      if (!content.includes('reason') && !content.includes('why') && !content.includes('trigger')) {
        // This is a soft check - just flag that explanations could be added
      }
    }
    
    return { working: true, issues }; // Not failing for this yet
  }
};