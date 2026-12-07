import { checkFinancialIntegrity } from './financial-integrity.js';
import { checkDataIntegrity } from './data-integrity.js';
import { checkSecurityMonitoring } from './security-monitoring.js';
import { checkBuildIntegrity } from './build-integrity.js';
import { checkAutomatedTesting } from './automated-testing.js';
import { checkCodeMonitoring } from './code-monitoring.js';
import { checkBugDetection } from './bug-detection.js';

export async function runChecks(config) {
  const results = [];
  const checks = [
    { name: 'financial_integrity', fn: checkFinancialIntegrity, enabled: config.checks.financialIntegrity },
    { name: 'data_integrity', fn: checkDataIntegrity, enabled: config.checks.dataIntegrity },
    { name: 'security_monitoring', fn: checkSecurityMonitoring, enabled: config.checks.securityMonitoring },
    { name: 'build_integrity', fn: checkBuildIntegrity, enabled: config.checks.buildIntegrity },
    { name: 'automated_testing', fn: checkAutomatedTesting, enabled: config.checks.automatedTesting },
    { name: 'code_monitoring', fn: checkCodeMonitoring, enabled: config.checks.codeMonitoring },
    { name: 'bug_detection', fn: checkBugDetection, enabled: config.checks.bugDetection }
  ];

  for (const check of checks) {
    if (!check.enabled) continue;
    
    const startTime = Date.now();
    try {
      const result = await check.fn(config);
      results.push({
        name: check.name,
        status: result.pass ? 'PASS' : 'FAIL',
        severity: result.severity || 'medium',
        message: result.message,
        evidence: result.evidence || [],
        remediation: result.remediation || '',
        confirmed: result.confirmed !== false,
        heuristic: result.heuristic || false,
        duration_ms: Date.now() - startTime,
        timestamp: new Date().toISOString()
      });
    } catch (error) {
      results.push({
        name: check.name,
        status: 'ERROR',
        severity: 'critical',
        message: `Check failed with error: ${error.message}`,
        evidence: [error.stack],
        remediation: 'Fix the check implementation',
        confirmed: true,
        heuristic: false,
        duration_ms: Date.now() - startTime,
        timestamp: new Date().toISOString()
      });
    }
  }

  return results;
}