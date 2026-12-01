#!/usr/bin/env node
/**
 * Guardian Bot - Main Runner
 * OrderDesk CI/CD Pipeline
 * 
 * Core principle: Never lie about the health of OrderDesk.
 * A check that didn't run, crashed, or couldn't verify something
 * must never be reported as PASS.
 */

import { fileURLToPath } from 'url';
import { dirname, resolve, join } from 'path';
import { readFileSync, writeFileSync, existsSync, mkdirSync } from 'fs';
import { program } from 'commander';
import yaml from 'yaml';
import chalk from 'chalk';
import ora from 'ora';
import tablePackage from 'cli-table3';
const { Table } = tablePackage;

import { CheckRunner } from './check-runner.js';
import { Reporter } from './reporter.js';
import { GitHubIntegration } from './github.js';
import { StateTracker } from './state.js';
import { SafetyRules } from './safety.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);
const PROJECT_ROOT = resolve(__dirname, '..', '..');

class Guardian {
  constructor(options = {}) {
    this.options = options;
    this.config = this.loadConfig();
    this.results = [];
    this.selfValidationIncomplete = false;
    this.startTime = Date.now();
    this.safety = new SafetyRules(this.config.safety);
    this.state = new StateTracker(this.config.reporting, PROJECT_ROOT);
    this.reporter = new Reporter(this.config.reporting);
    this.github = this.config.github.enabled ? new GitHubIntegration(this.config.github) : null;
  }

  loadConfig() {
    const configPath = resolve(PROJECT_ROOT, 'guardian/config/guardian.yaml');
    if (!existsSync(configPath)) {
      throw new Error(`Config not found: ${configPath}`);
    }
    return yaml.parse(readFileSync(configPath, 'utf8'));
  }

  async run() {
    console.log(chalk.bold.cyan('\n╔══════════════════════════════════════════════════════════╗'));
    console.log(chalk.bold.cyan('║           GUARDIAN BOT — OrderDesk CI/CD                ║'));
    console.log(chalk.bold.cyan('║         "Never lies about the health of OrderDesk"      ║'));
    console.log(chalk.bold.cyan('╚══════════════════════════════════════════════════════════╝\n'));

    // Validate safety rules first
    this.safety.validate();
    console.log(chalk.green('✓ Safety rules validated\n'));

    // Determine which checks to run
    const checksToRun = this.selectChecks();
    console.log(chalk.bold(`Running ${checksToRun.length} checks in tier(s): ${this.getTiers().join(', ')}\n`));

    // Run checks
    const runner = new CheckRunner(this.config, PROJECT_ROOT, this.safety);
    
    for (const checkName of checksToRun) {
      const spinner = ora(`Running ${checkName}...`).start();
      try {
        const result = await runner.runCheck(checkName);
        this.results.push(result);
        this.updateSpinner(spinner, result);
      } catch (error) {
        spinner.fail(chalk.red(`${checkName} crashed: ${error.message}`));
        this.results.push({
          name: checkName,
          status: 'ERROR',
          severity: 'critical',
          error: error.message,
          stack: error.stack,
          duration: 0,
          evidence: [],
          remediation: 'Fix the check implementation',
          confirmed: false,
          heuristic: false
        });
      }
    }

    // Run self-integrity checks if validate mode
    if (this.options.validate) {
      await this.runSelfValidation(runner);
    }

    // Generate reports
    await this.generateReports();

    // GitHub integration
    if (this.github && (this.options.ci || this.options.all)) {
      await this.github.process(this.results, this.config);
    }

    // Print summary
    this.printSummary();

    // Determine exit code
    return this.getExitCode();
  }

  selectChecks() {
    const tiers = this.getTiers();
    const checks = [];
    
    for (const [name, config] of Object.entries(this.config.checks)) {
      if (this.options.check && name !== this.options.check) continue;
      if (!config.enabled) continue;
      if (this.options.check || tiers.includes(config.tier)) {
        checks.push(name);
      }
    }
    
    // Sort by tier priority
    const tierOrder = { P0: 0, P1: 1, P2: 2, P3: 3 };
    return checks.sort((a, b) => tierOrder[this.config.checks[a].tier] - tierOrder[this.config.checks[b].tier]);
  }

  getTiers() {
    if (this.options.all) return ['P0', 'P1', 'P2', 'P3'];
    if (this.options.tier) return [this.options.tier.toUpperCase()];
    if (this.options.p0) return ['P0'];
    if (this.options.p1) return ['P1'];
    if (this.options.p2) return ['P2'];
    if (this.options.p3) return ['P3'];
    if (this.options.validate) return ['P0', 'P1'];
    if (this.options.ci) return ['P0', 'P1'];
    return ['P0']; // Default
  }

  updateSpinner(spinner, result) {
    const statusColor = {
      PASS: chalk.green,
      FAIL: chalk.red,
      UNKNOWN: chalk.yellow,
      NOT_TESTED: chalk.blue,
      ERROR: chalk.red,
      SKIPPED: chalk.gray
    };
    
    const color = statusColor[result.status] || chalk.white;
    const label = color(`${result.name}: ${result.status} (${result.severity})`);

    // The spinner icon must match the check outcome; never show a green check for failures.
    if (result.status === 'PASS') {
      spinner.succeed(label);
    } else if (result.status === 'FAIL' || result.status === 'ERROR') {
      spinner.fail(label);
    } else if (result.status === 'UNKNOWN' || result.status === 'NOT_TESTED' || result.status === 'SKIPPED') {
      spinner.warn(label);
    } else {
      spinner.info(label);
    }
  }

  async runSelfValidation(runner) {
    console.log(chalk.bold.cyan('\n🔬 Running Guardian Self-Validation...\n'));
    const fixturesDir = resolve(PROJECT_ROOT, this.config.self_validation.fixtures_dir);
    const missing = [];

    if (!existsSync(fixturesDir)) {
      missing.push('fixtures directory');
    } else {
      const brokenDir = join(fixturesDir, 'broken');
      const goodDir = join(fixturesDir, 'good');
      if (!existsSync(brokenDir)) missing.push('broken fixtures directory');
      if (!existsSync(goodDir)) missing.push('good fixtures directory');
      for (const fixture of this.config.self_validation.must_detect || []) {
        if (!existsSync(join(brokenDir, fixture))) missing.push(`broken fixture: ${fixture}`);
      }
    }

    // Fixture detection is not implemented. Never claim validation passed.
    this.selfValidationIncomplete = true;
    this.results.push({
      name: 'self-validation',
      status: 'NOT_TESTED',
      severity: 'high',
      message: 'Fixture-based self-validation is not implemented; validation did not execute.',
      evidence: missing.length ? missing.map(item => `Missing ${item}`) : ['Fixture files exist but are not executed by Guardian'],
      remediation: 'Implement fixture execution and assertions for broken and good fixtures.',
      confirmed: true,
      heuristic: false,
      duration: 0,
      timestamp: new Date().toISOString()
    });
    console.log(chalk.yellow('  NOT TESTED: fixture validation is not implemented. This run cannot pass validation.'));
  }

  async generateReports() {
    const outputDir = resolve(PROJECT_ROOT, this.config.reporting.output_dir);
    if (!existsSync(outputDir)) {
      mkdirSync(outputDir, { recursive: true });
    }

    const report = this.reporter.generate(this.results, this.config, this.startTime, this.safety.getViolations());
    
    // JSON report
    writeFileSync(
      join(outputDir, 'guardian-report.json'),
      JSON.stringify(report, null, 2)
    );

    // HTML report
    writeFileSync(
      join(outputDir, 'guardian-report.html'),
      this.reporter.generateHTML(report)
    );

    console.log(chalk.gray(`\nReports written to ${outputDir}/`));
  }

  printSummary() {
    const duration = ((Date.now() - this.startTime) / 1000).toFixed(1);
    
    console.log(chalk.bold.cyan('\n═══════════════════════════════════════════'));
    console.log(chalk.bold.cyan('           GUARDIAN SUMMARY'));
    console.log(chalk.bold.cyan('═══════════════════════════════════════════\n'));

    const counts = { PASS: 0, FAIL: 0, UNKNOWN: 0, NOT_TESTED: 0, ERROR: 0, SKIPPED: 0 };
    const bySeverity = { critical: 0, high: 0, medium: 0, low: 0 };

    for (const r of this.results) {
      counts[r.status] = (counts[r.status] || 0) + 1;
      bySeverity[r.severity] = (bySeverity[r.severity] || 0) + 1;
    }

    const table = new Table({
      head: ['Status', 'Count', 'Severity Breakdown'],
      style: { head: ['cyan'] }
    });

    for (const [status, count] of Object.entries(counts)) {
      if (count > 0) {
        const severityInfo = this.getSeverityBreakdown(status);
        table.push([status, count, severityInfo]);
      }
    }

    console.log(table.toString());
    console.log(chalk.gray(`\nDuration: ${duration}s`));
    console.log(chalk.gray(`Total checks: ${this.results.length}`));

    // Health summary
    const hasCritical = this.results.some(r => ['FAIL', 'ERROR'].includes(r.status) && r.severity === 'critical');
    const hasHigh = this.results.some(r => ['FAIL', 'ERROR'].includes(r.status) && r.severity === 'high');
    const hasFailures = counts.FAIL > 0 || counts.ERROR > 0;
    const hasUnknown = counts.UNKNOWN > 0;
    const hasIncomplete = counts.NOT_TESTED > 0 || counts.SKIPPED > 0 || this.results.length === 0 || this.selfValidationIncomplete;

    let health = 'HEALTHY';
    let healthColor = chalk.green;
    
    if (hasCritical) { health = 'CRITICAL'; healthColor = chalk.red; }
    else if (hasHigh) { health = 'UNHEALTHY'; healthColor = chalk.red; }
    else if (hasFailures) { health = 'DEGRADED'; healthColor = chalk.yellow; }
    else if (hasUnknown) { health = 'UNCERTAIN'; healthColor = chalk.yellow; }
    else if (hasIncomplete) { health = 'INCOMPLETE'; healthColor = chalk.yellow; }

    console.log(healthColor(`\nOverall Health: ${health}`));

    // Safety reminders
    if (counts.UNKNOWN > 0) {
      console.log(chalk.yellow('\n⚠ Some checks returned UNKNOWN - they could not verify.'));
      console.log(chalk.yellow('   UNKNOWN ≠ PASS. Investigate before merging.'));
    }
    if (counts.NOT_TESTED > 0) {
      console.log(chalk.blue('\nℹ Some areas were NOT TESTED.'));
      console.log(chalk.blue('   NOT TESTED ≠ PASS. Add test coverage.'));
    }
  }

  getSeverityBreakdown(status) {
    const breakdown = {};
    for (const r of this.results) {
      if (r.status === status) {
        breakdown[r.severity] = (breakdown[r.severity] || 0) + 1;
      }
    }
    return Object.entries(breakdown).map(([sev, cnt]) => `${sev}:${cnt}`).join(', ') || '—';
  }

  getExitCode() {
    if (this.results.some(r => ['FAIL', 'ERROR'].includes(r.status) && r.severity === 'critical')) return 2;
    if (this.results.some(r => ['FAIL', 'ERROR'].includes(r.status) && r.severity === 'high')) return 1;
    if (this.results.some(r => ['FAIL', 'ERROR', 'UNKNOWN', 'NOT_TESTED', 'SKIPPED'].includes(r.status))) return 1;
    if (this.selfValidationIncomplete || this.results.length === 0) return 1;
    return 0;
  }
}

// CLI Setup
program
  .name('guardian')
  .description('OrderDesk Guardian Bot - CI/CD Pipeline')
  .version('1.0.0');

program
  .option('--all', 'Run all tiers (P0-P3)')
  .option('--p0', 'Run P0 checks only (critical)')
  .option('--p1', 'Run P0+P1 checks')
  .option('--p2', 'Run P0-P2 checks')
  .option('--p3', 'Run all tiers')
  .option('--tier <tier>', 'Run specific tier (P0, P1, P2, P3)')
  .option('--validate', 'Run self-validation against fixtures')
  .option('--ci', 'Run in CI mode (P0+P1, with GitHub integration)')
  .option('--check <name>', 'Run single check by name')
  .parse(process.argv);

const options = program.opts();
const guardian = new Guardian(options);

guardian.run()
  .then(code => process.exit(code))
  .catch(err => {
    console.error(chalk.red('\n❌ Guardian crashed:'), err);
    process.exit(3);
  });