/**
 * Guardian GitHub Integration
 * Handles PR comments, issue creation, and check runs
 */

import { Octokit } from 'octokit';
import chalk from 'chalk';

export class GitHubIntegration {
  constructor(config) {
    this.config = config;
    this.token = process.env[config.token_env];
    this.octokit = this.token ? new Octokit({ auth: this.token }) : null;
    this.repo = config.repo;
    this.issueCache = new Map(); // Prevent duplicate issues
  }

  async process(results, config) {
    if (!this.octokit) {
      console.log(chalk.yellow('GitHub token not found, skipping GitHub integration'));
      return;
    }

    const [owner, repo] = this.repo.split('/');
    const prNumber = this.getPRNumber();
    const commitSha = this.getCommitSha();

    // Post PR comment if in PR context
    if (prNumber) {
      await this.postPRComment(owner, repo, prNumber, results);
    }

    // Create/update issues for failures
    await this.syncIssues(owner, repo, results, commitSha);

    // Create check run
    if (commitSha) {
      await this.createCheckRun(owner, repo, commitSha, results, config);
    }
  }

  getPRNumber() {
    // From GitHub Actions environment
    return process.env.GITHUB_PR_NUMBER || 
           process.env.GITHUB_EVENT_NUMBER ||
           (process.env.GITHUB_REF?.match(/refs\/pull\/(\d+)\/merge/) || [])[1];
  }

  getCommitSha() {
    return process.env.GITHUB_SHA || process.env.GITHUB_EVENT_PULL_REQUEST_HEAD_SHA;
  }

  async postPRComment(owner, repo, prNumber, results) {
    const failures = results.filter(r => r.status === 'FAIL' || r.status === 'ERROR');
    const unknowns = results.filter(r => r.status === 'UNKNOWN');
    const notTested = results.filter(r => r.status === 'NOT_TESTED');

    let body = '## 🛡️ Guardian Report\n\n';
    body += `**Overall:** ${this.getOverallStatus(results)}\n\n`;

    if (failures.length > 0) {
      body += '### ❌ Failures\n\n';
      body += this.formatResultsTable(failures);
      body += '\n';
    }

    if (unknowns.length > 0) {
      body += '### ⚠️ Unknown (Could Not Verify)\n\n';
      body += '*These checks could not complete verification. UNKNOWN ≠ PASS.*\n\n';
      body += this.formatResultsTable(unknowns);
      body += '\n';
    }

    if (notTested.length > 0) {
      body += '### 🔵 Not Tested\n\n';
      body += '*These areas lack test coverage. NOT TESTED ≠ PASS.*\n\n';
      body += this.formatResultsTable(notTested);
      body += '\n';
    }

    const passes = results.filter(r => r.status === 'PASS');
    body += `### ✅ Passed (${passes.length})\n\n`;
    body += '<details><summary>Show passed checks</summary>\n\n';
    body += this.formatResultsTable(passes);
    body += '\n</details>\n';

    body += '\n---\n';
    body += '*Guardian: Never lies about the health of OrderDesk.*\n';
    body += `*Report generated at ${new Date().toISOString()}*`;

    // Check for existing comment to update
    const existingComment = await this.findExistingComment(owner, repo, prNumber);
    
    if (existingComment) {
      await this.octokit.rest.issues.updateComment({
        owner, repo, comment_id: existingComment.id, body
      });
      console.log(chalk.green('Updated existing PR comment'));
    } else {
      await this.octokit.rest.issues.createComment({
        owner, repo, issue_number: prNumber, body
      });
      console.log(chalk.green('Created new PR comment'));
    }
  }

  async findExistingComment(owner, repo, prNumber) {
    const { data: comments } = await this.octokit.rest.issues.listComments({
      owner, repo, issue_number: prNumber
    });
    return comments.find(c => c.body?.includes('Guardian Report') && c.user?.login?.includes('bot'));
  }

  formatResultsTable(results) {
    if (results.length === 0) return 'None\n';
    
    let table = '| Check | Status | Severity | Message |\n';
    table += '|-------|--------|----------|---------|\n';
    
    for (const r of results) {
      const msg = (r.message || '—').replace(/\|/g, '\\|').slice(0, 80);
      table += `| \`${r.name}\` | ${r.status} | ${r.severity} | ${msg} |\n`;
    }
    return table;
  }

  getOverallStatus(results) {
    const hasCritical = results.some(r => ['FAIL', 'ERROR'].includes(r.status) && r.severity === 'critical');
    const hasHigh = results.some(r => ['FAIL', 'ERROR'].includes(r.status) && r.severity === 'high');
    const hasFail = results.some(r => r.status === 'FAIL' || r.status === 'ERROR');
    const hasUnknown = results.some(r => r.status === 'UNKNOWN');
    const hasNotTested = results.some(r => ['NOT_TESTED', 'SKIPPED'].includes(r.status));
    if (results.length === 0) return '🔵 **INCOMPLETE**';

    if (hasCritical) return '🔴 **CRITICAL**';
    if (hasHigh) return '🔴 **UNHEALTHY**';
    if (hasFail) return '🟠 **DEGRADED**';
    if (hasUnknown) return '🟡 **UNCERTAIN**';
    if (hasNotTested) return '🔵 **INCOMPLETE**';
    return '🟢 **HEALTHY**';
  }

  async syncIssues(owner, repo, results, commitSha) {
    const failures = results.filter(r => 
      (r.status === 'FAIL' || r.status === 'ERROR') && 
      ['critical', 'high'].includes(r.severity)
    );

    for (const failure of failures) {
      await this.ensureIssue(owner, repo, failure, commitSha);
    }

    // Close resolved issues
    if (this.config.close_on_recovery) {
      await this.closeResolvedIssues(owner, repo, results);
    }
  }

  async ensureIssue(owner, repo, failure, commitSha) {
    const key = `${failure.name}-${failure.severity}`;
    
    // Check cache first
    if (this.issueCache.has(key)) {
      return this.issueCache.get(key);
    }

    // Search for existing issue
    const { data: issues } = await this.octokit.rest.issues.listForRepo({
      owner, repo,
      labels: this.config.issue_labels[failure.severity],
      state: 'open',
      per_page: 100
    });

    const existing = issues.find(issue => 
      issue.title.includes(failure.name) && 
      issue.labels?.some(l => l.name === this.config.issue_labels[failure.severity])
    );

    const title = `[Guardian] ${failure.severity.toUpperCase()}: ${failure.name}`;
    const body = this.formatIssueBody(failure, commitSha);

    if (existing) {
      // Update existing issue
      await this.octokit.rest.issues.update({
        owner, repo, issue_number: existing.number,
        body: body + '\n\n---\n*Updated by Guardian*'
      });
      this.issueCache.set(key, existing.number);
      console.log(chalk.green(`Updated issue #${existing.number} for ${failure.name}`));
    } else {
      // Create new issue
      const { data: issue } = await this.octokit.rest.issues.create({
        owner, repo,
        title,
        body,
        labels: [this.config.issue_labels[failure.severity], 'guardian']
      });
      this.issueCache.set(key, issue.number);
      console.log(chalk.green(`Created issue #${issue.number} for ${failure.name}`));
    }
  }

  formatIssueBody(failure, commitSha) {
    let body = `## Guardian Detection\n\n`;
    body += `**Check:** \`${failure.name}\`\n`;
    body += `**Severity:** ${failure.severity.toUpperCase()}\n`;
    body += `**Status:** ${failure.status}\n`;
    body += `**Confirmed:** ${failure.confirmed ? 'Yes' : 'No (heuristic/suspicious)'}\n\n`;
    
    body += `### Problem\n${failure.message || 'No details provided'}\n\n`;
    
    if (failure.evidence?.length) {
      body += `### Evidence\n`;
      for (const e of failure.evidence) {
        body += `- ${e}\n`;
      }
      body += '\n';
    }

    body += `### Remediation\n${failure.remediation || 'No remediation provided'}\n\n`;

    if (commitSha) {
      body += `### Commit\n\`${commitSha.slice(0, 7)}\`\n\n`;
    }

    body += `---\n`;
    body += `*This issue was created automatically by Guardian. `;
    body += `It will be closed when the failure is resolved on main.*\n`;
    body += `*Guardian: Never lies about the health of OrderDesk.*`;

    return body;
  }

  async closeResolvedIssues(owner, repo, currentResults) {
    const currentFailures = new Set(
      currentResults
        .filter(r => r.status === 'FAIL' || r.status === 'ERROR')
        .map(r => `${r.name}-${r.severity}`)
    );

    // Get all open Guardian issues
    const { data: issues } = await this.octokit.rest.issues.listForRepo({
      owner, repo,
      labels: 'guardian',
      state: 'open',
      per_page: 100
    });

    for (const issue of issues) {
      // Extract check name from issue title
      const match = issue.title.match(/\[Guardian\] \w+: (.+)/);
      if (!match) continue;
      
      const checkName = match[1];
      const severityLabel = issue.labels.find(l => 
        ['critical', 'high', 'medium', 'low'].includes(l.name.replace('guardian:', ''))
      );
      const severity = severityLabel?.name.replace('guardian:', '') || 'medium';
      const key = `${checkName}-${severity}`;

      if (!currentFailures.has(key)) {
        // Check if resolved on main branch
        if (await this.isResolvedOnMain(owner, repo, checkName, severity)) {
          await this.octokit.rest.issues.update({
            owner, repo, issue_number: issue.number,
            state: 'closed',
            state_reason: 'completed'
          });
          console.log(chalk.green(`Closed resolved issue #${issue.number}`));
        }
      }
    }
  }

  async isResolvedOnMain(owner, repo, checkName, severity) {
    // Recovery verification on main is not implemented. Fail closed: never close
    // Guardian issues based on an unverified assumption.
    return false;
  }

  async createCheckRun(owner, repo, commitSha, results, config) {
    const conclusion = this.getConclusion(results, config);
    const output = this.formatCheckRunOutput(results);

    try {
      await this.octokit.rest.checks.create({
        owner, repo,
        name: 'Guardian',
        head_sha: commitSha,
        status: 'completed',
        conclusion,
        output: {
          title: 'Guardian CI/CD Pipeline',
          summary: output.summary,
          text: output.text,
          annotations: output.annotations.slice(0, 50) // GitHub limits to 50
        },
        actions: [{
          label: 'View Full Report',
          description: 'Open full Guardian report',
          identifier: 'view_report'
        }]
      });
      console.log(chalk.green('Created GitHub check run'));
    } catch (err) {
      console.warn(chalk.yellow(`Could not create check run: ${err.message}`));
    }
  }

  getConclusion(results, config) {
    // Unverified outcomes always block; confirmed findings use severity policy.
    if (results.some(r => ['UNKNOWN', 'NOT_TESTED', 'SKIPPED'].includes(r.status))) return 'failure';
    const blocking = results.some(r => {
      if (!['FAIL', 'ERROR'].includes(r.status)) return false;
      const policy = config?.severity?.[r.severity];
      return policy?.block_merge ?? ['critical', 'high'].includes(r.severity);
    });
    if (blocking) return 'failure';
    if (results.length === 0) return 'neutral';
    if (results.some(r => ['FAIL', 'ERROR'].includes(r.status))) return 'neutral';
    return 'success';
  }

  formatCheckRunOutput(results) {
    const failures = results.filter(r => r.status === 'FAIL' || r.status === 'ERROR');
    const unknowns = results.filter(r => r.status === 'UNKNOWN');
    const notTested = results.filter(r => r.status === 'NOT_TESTED' || r.status === 'SKIPPED');
    const passes = results.filter(r => r.status === 'PASS');
    let summary = `**${passes.length} passed**, **${failures.length} failed**, **${unknowns.length} unknown**, **${notTested.length} not tested**`;
    let text = '';
    if (failures.length) {
      text += `## Failures (${failures.length})\n`;
      for (const f of failures) text += `- **${f.name}** (${f.severity}): ${f.message}\n`;
      text += '\n';
    }
    if (unknowns.length) {
      text += `## Unknown - Could Not Verify (${unknowns.length})\n`;
      text += '*UNKNOWN ≠ PASS. These checks could not complete verification.*\n';
      for (const u of unknowns) text += `- **${u.name}**: ${u.message}\n`;
      text += '\n';
    }
    const workspace = process.env.GITHUB_WORKSPACE || process.cwd();
    const { relative, isAbsolute } = require('path');
    const annotations = [];
    const findings = failures.flatMap(result => result.findings?.length ? result.findings : [result]);
    for (const finding of findings) {
      if (!finding.file || !Number.isInteger(finding.line) || finding.line < 1) continue;
      const filePath = isAbsolute(finding.file) ? relative(workspace, finding.file) : finding.file;
      const normalized = filePath.replace(/\\/g, '/');
      if (normalized.startsWith('../') || normalized === '..') continue;
      const severity = finding.severity || 'medium';
      const annotation_level = severity === 'critical' || severity === 'high' ? 'failure' : severity === 'medium' ? 'warning' : 'notice';
      const endLine = Number.isInteger(finding.endLine) && finding.endLine >= finding.line ? finding.endLine : finding.line;
      annotations.push({
        path: normalized,
        start_line: finding.line,
        end_line: endLine,
        annotation_level,
        message: String(finding.message || finding.name || 'Guardian finding').slice(0, 255),
        title: String(finding.name || finding.type || 'Guardian finding').slice(0, 255)
      });
    }
    return { summary, text, annotations };
  }
}