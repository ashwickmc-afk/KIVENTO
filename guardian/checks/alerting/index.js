/**
 * Guardian Alerting Check (P1)
 * Auto-open GitHub Issues, update instead of duplicate, close on recovery
 * PR comments, notify on Critical/High, avoid spam
 */

export default {
  name: 'alerting',
  
  async run(projectRoot, config, safety) {
    const issues = [];
    const results = {
      githubIntegration: { configured: false, issues: [] },
      deduplication: { working: false, issues: [] },
      recoveryClosure: { working: false, issues: [] },
      prComments: { working: false, issues: [] },
      notifications: { configured: false, issues: [] },
      spamPrevention: { working: false, issues: [] },
      failureHistory: { working: false, issues: [] }
    };

    // Check GitHub integration configuration
    results.githubIntegration = await this.checkGitHubIntegration(projectRoot, config);
    issues.push(...results.githubIntegration.issues);

    // Check deduplication logic
    results.deduplication = await this.checkDeduplication(projectRoot);
    issues.push(...results.deduplication.issues);

    // Check recovery closure
    results.recoveryClosure = await this.checkRecoveryClosure(projectRoot);
    issues.push(...results.recoveryClosure.issues);

    // Check PR comments
    results.prComments = await this.checkPRComments(projectRoot);
    issues.push(...results.prComments.issues);

    // Check notifications
    results.notifications = await this.checkNotifications(projectRoot, config);
    issues.push(...results.notifications.issues);

    // Check spam prevention
    results.spamPrevention = await this.checkSpamPrevention(projectRoot, config);
    issues.push(...results.spamPrevention.issues);

    // Check failure history
    results.failureHistory = await this.checkFailureHistory(projectRoot, config);
    issues.push(...results.failureHistory.issues);

    const totalIssues = issues.length;
    
    if (totalIssues === 0) {
      return {
        name: 'alerting',
        status: 'PASS',
        severity: 'low',
        message: 'Alerting checks passed',
        evidence: ['All alerting mechanisms validated'],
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
      name: 'alerting',
      status: 'FAIL',
      severity,
      message: `Found ${totalIssues} alerting issue(s)`,
      evidence: issues.map(i => `${i.file}:${i.line} - ${i.message}`).slice(0, 20),
      remediation: 'Fix alerting configuration and automation',
      confirmed: true,
      heuristic: true
    };
  },

  async checkGitHubIntegration(projectRoot, config) {
    const issues = [];
    const { existsSync, readFileSync } = await import('fs');
    const { resolve } = await import('path');
    
    // Check for GitHub workflow
    const workflowDir = resolve(projectRoot, '.github/workflows');
    if (!existsSync(workflowDir)) {
      issues.push({
        type: 'missing_github_workflows',
        file: '.github/workflows', line: 0, severity: 'high',
        message: 'No GitHub workflows directory found'
      });
    } else {
      const { glob } = await import('glob');
      const workflows = await glob('*.yml', { cwd: workflowDir, absolute: true });
      if (workflows.length === 0) {
        issues.push({
          type: 'no_workflow_files',
          file: '.github/workflows', line: 0, severity: 'high',
          message: 'No workflow YAML files found'
        });
      } else {
        // Check if any workflow runs Guardian
        let hasGuardian = false;
        for (const wf of workflows) {
          const content = readFileSync(wf, 'utf8');
          if (/guardian/i.test(content)) {
            hasGuardian = true;
            break;
          }
        }
        if (!hasGuardian) {
          issues.push({
            type: 'guardian_not_in_workflow',
            file: '.github/workflows', line: 0, severity: 'high',
            message: 'No workflow runs Guardian'
          });
        }
      }
    }

    // Check for GUARDIAN_GITHUB_TOKEN secret reference
    const workflowFiles = await import('glob').then(m => m.glob('*.yml', { cwd: workflowDir, absolute: true }));
    for (const wf of workflowFiles) {
      const content = readFileSync(wf, 'utf8');
      if (!content.includes('GUARDIAN_GITHUB_TOKEN') && !content.includes('GITHUB_TOKEN')) {
        issues.push({
          type: 'missing_github_token',
          file: wf, line: 0, severity: 'medium',
          message: 'Workflow missing GitHub token reference'
        });
      }
    }

    return { configured: issues.length === 0, issues };
  },

  async checkDeduplication(projectRoot) {
    const issues = [];
    const { glob } = await import('glob');
    const { readFileSync, existsSync } = await import('fs');
    const { resolve } = await import('path');
    
    // Check GitHub integration code for deduplication logic
    const githubFile = resolve(projectRoot, 'guardian/core/github.js');
    if (existsSync(githubFile)) {
      const content = readFileSync(githubFile, 'utf8');
      if (!content.includes('issueCache') && !content.includes('existingComment') && !content.includes('findExisting')) {
        issues.push({
          type: 'missing_deduplication',
          file: githubFile, line: 0, severity: 'high',
          message: 'GitHub integration missing deduplication logic'
        });
      }
    }
    
    return { working: issues.length === 0, issues };
  },

  async checkRecoveryClosure(projectRoot) {
    const issues = [];
    const { readFileSync, existsSync } = await import('fs');
    const { resolve } = await import('path');
    
    const githubFile = resolve(projectRoot, 'guardian/core/github.js');
    if (existsSync(githubFile)) {
      const content = readFileSync(githubFile, 'utf8');
      if (!content.includes('closeResolvedIssues') && !content.includes('close.*resolved')) {
        issues.push({
          type: 'missing_recovery_closure',
          file: githubFile, line: 0, severity: 'medium',
          message: 'GitHub integration missing issue closure on recovery'
        });
      }
      if (!content.includes('main') && !content.includes('base.*branch')) {
        issues.push({
          type: 'missing_main_branch_check',
          file: githubFile, line: 0, severity: 'medium',
          message: 'Issue closure should verify fix on main branch'
        });
      }
    }
    
    return { working: issues.length === 0, issues };
  },

  async checkPRComments(projectRoot) {
    const issues = [];
    const { readFileSync, existsSync } = await import('fs');
    const { resolve } = await import('path');
    
    const githubFile = resolve(projectRoot, 'guardian/core/github.js');
    if (existsSync(githubFile)) {
      const content = readFileSync(githubFile, 'utf8');
      if (!content.includes('postPRComment') && !content.includes('createComment')) {
        issues.push({
          type: 'missing_pr_comments',
          file: githubFile, line: 0, severity: 'medium',
          message: 'GitHub integration missing PR comment functionality'
        });
      }
      if (!content.includes('updateComment') && !content.includes('update.*comment')) {
        issues.push({
          type: 'missing_comment_update',
          file: githubFile, line: 0, severity: 'medium',
          message: 'PR comments should update instead of creating duplicates'
        });
      }
    }
    
    return { working: issues.length === 0, issues };
  },

  async checkNotifications(projectRoot, config) {
    const issues = [];
    const { readFileSync, existsSync } = await import('fs');
    const { resolve } = await import('path');
    
    // Check config for notification settings
    if (!config.alerting.notify_on || !config.alerting.notify_on.includes('critical')) {
      issues.push({
        type: 'missing_critical_notify',
        file: 'guardian/config/guardian.yaml', line: 0, severity: 'high',
        message: 'Critical notifications not configured'
      });
    }
    
    if (!config.alerting.notify_on || !config.alerting.notify_on.includes('high')) {
      issues.push({
        type: 'missing_high_notify',
        file: 'guardian/config/guardian.yaml', line: 0, severity: 'medium',
        message: 'High severity notifications not configured'
      });
    }
    
    return { configured: issues.length === 0, issues };
  },

  async checkSpamPrevention(projectRoot, config) {
    const issues = [];
    
    if (!config.alerting.avoid_spam) {
      issues.push({
        type: 'missing_spam_prevention',
        file: 'guardian/config/guardian.yaml', line: 0, severity: 'medium',
        message: 'Spam prevention not enabled in config'
      });
    }
    
    // Check for rate limiting in GitHub integration
    const { readFileSync, existsSync } = await import('fs');
    const { resolve } = await import('path');
    const githubFile = resolve(projectRoot, 'guardian/core/github.js');
    if (existsSync(githubFile)) {
      const content = readFileSync(githubFile, 'utf8');
      if (!content.includes('issueCache')) {
        issues.push({
          type: 'missing_rate_limit',
          file: githubFile, line: 0, severity: 'medium',
          message: 'No rate limiting/cache for issue creation'
        });
      }
    }
    
    return { working: issues.length === 0, issues };
  },

  async checkFailureHistory(projectRoot, config) {
    const issues = [];
    
    if (!config.alerting.failure_history_days || config.alerting.failure_history_days < 30) {
      issues.push({
        type: 'insufficient_failure_history',
        file: 'guardian/config/guardian.yaml', line: 0, severity: 'low',
        message: 'Failure history retention less than 30 days'
      });
    }
    
    return { working: issues.length === 0, issues };
  }
};