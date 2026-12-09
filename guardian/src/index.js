#!/usr/bin/env node
import { Command } from 'commander';
import { runChecks } from './checks/index.js';
import { loadConfig } from './config.js';
import { writeReport } from './reporter.js';

const program = new Command();

program
  .name('guardian')
  .description('Guardian bot for Kivento - finds bugs in the codebase')
  .version('1.0.0')
  .option('-c, --ci', 'Run in CI mode (exit with non-zero on failures)')
  .option('--config <path>', 'Path to config file')
  .option('--output <path>', 'Output report path (directory or file)')
  .option('--format <type>', 'Output format: json, html, markdown', 'json')
  .option('--fail-on <level>', 'Fail on severity: critical, high, medium, low', 'high')
  .parse(process.argv);

const options = program.opts();

async function main() {
  try {
    const config = await loadConfig(options.config);
    const results = await runChecks(config);
    await writeReport(results, options.output, options.format);

    if (options.ci) {
      const failSeverity = options.failOn || 'high';
      const hasFailure = results.some(r =>
        r.status === 'FAIL' &&
        ['critical', 'high'].includes(r.severity) &&
        r.severity !== failSeverity || // include anything at or above the fail level
        false // simplified: check if any result severity is at or above the threshold
      );
      // Proper logic: fail on any check whose severity meets or exceeds --fail-on level
      const severityPriority = { critical: 0, high: 1, medium: 2, low: 3 };
      const hasCriticalFailure = results.some(r =>
        r.status === 'FAIL' &&
        severityPriority[r.severity] !== undefined &&
        severityPriority[r.severity] <= severityPriority[failSeverity]
      );
      if (hasCriticalFailure) {
        process.exit(1);
      }
    }
  } catch (error) {
    console.error('Guardian error:', error.message);
    process.exit(1);
  }
}

main();