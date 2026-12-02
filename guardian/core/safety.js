/**
 * Guardian Safety Rules
 * 
 * Non-negotiable rules that prevent Guardian from lying about health.
 * These rules are enforced on EVERY check result.
 */

export class SafetyRules {
  constructor(config) {
    this.config = config || {};
    this.violations = [];
  }

  validate() {
    // Verify safety configuration is complete
    const required = [
      'never_modify_production',
      'never_auto_merge',
      'never_destructive_operations',
      'no_secrets_in_logs',
      'no_false_pass_on_error',
      'missing_check_is_unknown',
      'tests_not_executed_is_not_tested',
      'heuristic_findings_labeled',
      'protect_main_branch',
      'least_privilege_permissions'
    ];

    for (const rule of required) {
      if (this.config[rule] !== true) {
        throw new Error(`Safety rule violated: ${rule} must be true`);
      }
    }

    this.violations = [];
  }

  /**
   * Enforce safety rules on a check result.
   * Modifies the result to ensure it never lies.
   */
  enforceResult(result) {
    const allowedStatuses = ['PASS', 'FAIL', 'UNKNOWN', 'NOT_TESTED', 'ERROR', 'SKIPPED'];
    const allowedSeverities = ['critical', 'high', 'medium', 'low'];
    if (!allowedStatuses.includes(result.status)) {
      this.recordViolation(result, 'valid_result_status', `Invalid status ${result.status}; changing to ERROR`);
      result.status = 'ERROR';
      result.severity = 'critical';
    }
    if (!allowedSeverities.includes(result.severity)) {
      this.recordViolation(result, 'valid_result_severity', `Invalid severity ${result.severity}; changing to critical`);
      result.severity = 'critical';
      result.status = 'ERROR';
    }

    // Rule: No false PASS when check errors
    if (this.config.no_false_pass_on_error) {
      if (result.status === 'PASS' && result.error) {
        this.recordViolation(result, 'no_false_pass_on_error',
          'Check reported PASS but has error - downgrading to ERROR');
        result.status = 'ERROR';
        result.severity = 'critical';
      }
    }

    // Rule: Missing check = UNKNOWN, not PASS
    if (this.config.missing_check_is_unknown) {
      if (result.status === 'PASS' && !result.evidence?.length && !result.confirmed) {
        // No evidence and not confirmed = we didn't actually verify
        this.recordViolation(result, 'missing_check_is_unknown',
          'Check reported PASS with no evidence - downgrading to UNKNOWN');
        result.status = 'UNKNOWN';
      }
    }

    // Rule: Tests not executed = NOT TESTED
    if (this.config.tests_not_executed_is_not_tested) {
      if (result.name.includes('test') && result.status === 'PASS') {
        const hasTestEvidence = result.evidence?.some(e => 
          e.includes('test') && (e.includes('passed') || e.includes('failed') || e.includes('executed'))
        );
        if (!hasTestEvidence) {
          this.recordViolation(result, 'tests_not_executed_is_not_tested',
            'Test check reported PASS but no test execution evidence - changing to NOT_TESTED');
          result.status = 'NOT_TESTED';
        }
      }
    }

    // Rule: Heuristic findings clearly labeled
    if (this.config.heuristic_findings_labeled) {
      if (result.heuristic && !result.message?.includes('HEURISTIC')) {
        result.message = `[HEURISTIC] ${result.message}`;
      }
      if (!result.heuristic && result.message?.includes('HEURISTIC')) {
        result.heuristic = true;
      }
    }

    // Rule: No secrets in logs/reports
    if (this.config.no_secrets_in_logs) {
      result.evidence = result.evidence?.map(e => this.sanitizeSecrets(e)) || [];
      result.message = this.sanitizeSecrets(result.message || '');
      result.remediation = this.sanitizeSecrets(result.remediation || '');
      if (result.stack) result.stack = this.sanitizeSecrets(result.stack);
      if (result.error) result.error = this.sanitizeSecrets(result.error);
    }

    // Ensure required fields exist
    result.status = result.status || 'UNKNOWN';
    result.severity = result.severity || 'medium';
    result.evidence = result.evidence || [];
    result.confirmed = Boolean(result.confirmed);
    result.heuristic = Boolean(result.heuristic);
    result.timestamp = result.timestamp || new Date().toISOString();

    return result;
  }

  sanitizeSecrets(text) {
    if (!text || typeof text !== 'string') return text;
    
    // Patterns for common secrets
    const secretPatterns = [
      // API keys, tokens
      /(api[_-]?key|token|secret|password|passwd|pwd)[\s:=]+['"]?[a-zA-Z0-9_\-]{20,}['"]?/gi,
      // Supabase keys
      /(eyJ[a-zA-Z0-9_\-]+\.[a-zA-Z0-9_\-]+\.[a-zA-Z0-9_\-]+)/g,
      // Generic long strings that look like keys
      /(['"])[a-zA-Z0-9_\-]{32,}\1/g,
      // Provider-specific tokens and connection strings
      /(github_pat_[A-Za-z0-9_]{20,}|gh[pousr]_[A-Za-z0-9]{20,}|AKIA[A-Z0-9]{16}|xox[baprs]-[A-Za-z0-9-]{20,}|AIza[A-Za-z0-9_-]{30,})/g,
      /(mongodb|postgres|mysql|redis):\/\/[^\s'"]+/gi,
    ];

    let sanitized = text;
    for (const pattern of secretPatterns) {
      sanitized = sanitized.replace(pattern, (match) => {
        return '***REDACTED***';
      });
    }
    
    return sanitized;
  }

  recordViolation(result, rule, message) {
    this.violations.push({
      check: result.name,
      rule,
      message,
      timestamp: new Date().toISOString()
    });
  }

  getViolations() {
    return this.violations;
  }

  hasViolations() {
    return this.violations.length > 0;
  }

  printViolations() {
    if (this.violations.length === 0) return;
    
    console.log('\n⚠ SAFETY VIOLATIONS DETECTED:');
    for (const v of this.violations) {
      console.log(`  ${v.check}: ${v.rule} - ${v.message}`);
    }
  }
}

// Export validation function for external use
export function validateSafetyConfig(config) {
  const required = [
    'never_modify_production',
    'never_auto_merge',
    'never_destructive_operations',
    'no_secrets_in_logs',
    'no_false_pass_on_error',
    'missing_check_is_unknown',
    'tests_not_executed_is_not_tested',
    'heuristic_findings_labeled',
    'protect_main_branch',
    'least_privilege_permissions'
  ];

  const missing = required.filter(r => config[r] !== true);
  if (missing.length > 0) {
    throw new Error(`Missing safety rules: ${missing.join(', ')}`);
  }
  return true;
}