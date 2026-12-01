/**
 * Guardian State Tracker
 * Tracks historical data for trend analysis and comparison
 */

import { readFileSync, writeFileSync, existsSync, mkdirSync } from 'fs';
import { resolve, join } from 'path';

export class StateTracker {
  constructor(config) {
    this.config = config;
    this.historyFile = join(process.cwd(), config.output_dir || 'guardian-reports', 'history.json');
    this.history = this.loadHistory();
  }

  loadHistory() {
    if (existsSync(this.historyFile)) {
      try {
        return JSON.parse(readFileSync(this.historyFile, 'utf8'));
      } catch {
        return { runs: [], max_runs: this.config.keep_history || 30 };
      }
    }
    return { runs: [], max_runs: this.config.keep_history || 30 };
  }

  saveHistory() {
    const dir = join(this.historyFile, '..');
    if (!existsSync(dir)) {
      mkdirSync(dir, { recursive: true });
    }
    writeFileSync(this.historyFile, JSON.stringify(this.history, null, 2));
  }

  recordRun(report) {
    const run = {
      timestamp: report.metadata.generated,
      duration: report.metadata.duration_seconds,
      health: report.summary.overall_health,
      stats: {
        total: report.summary.total_checks,
        pass: report.summary.pass,
        fail: report.summary.fail,
        unknown: report.summary.unknown,
        not_tested: report.summary.not_tested,
        error: report.summary.error,
        critical: report.summary.critical,
        high: report.summary.high,
        medium: report.summary.medium,
        low: report.summary.low
      },
      results: report.results.map(r => ({
        name: r.name,
        status: r.status,
        severity: r.severity,
        confirmed: r.confirmed,
        heuristic: r.heuristic
      }))
    };

    this.history.runs.unshift(run);
    
    // Trim to max runs
    if (this.history.runs.length > this.history.max_runs) {
      this.history.runs = this.history.runs.slice(0, this.history.max_runs);
    }

    this.saveHistory();
    return run;
  }

  getPreviousRun() {
    return this.history.runs[1] || null; // [0] is current, [1] is previous
  }

  getTrends(currentResults, config) {
    const previous = this.getPreviousRun();
    if (!previous) return null;

    const currentFailures = new Set(
      currentResults
        .filter(r => r.status === 'FAIL' || r.status === 'ERROR')
        .map(r => `${r.name}-${r.severity}`)
    );

    const previousFailures = new Set(
      previous.results
        .filter(r => r.status === 'FAIL' || r.status === 'ERROR')
        .map(r => `${r.name}-${r.severity}`)
    );

    const newFailures = [...currentFailures].filter(f => !previousFailures.has(f));
    const resolvedFailures = [...previousFailures].filter(f => !currentFailures.has(f));
    const recurringFailures = [...currentFailures].filter(f => previousFailures.has(f));

    let healthTrend = 'stable';
    const healthOrder = { HEALTHY: 5, INCOMPLETE: 4, UNCERTAIN: 3, DEGRADED: 2, UNHEALTHY: 1, CRITICAL: 0 };
    const currentHealth = healthOrder[currentResults.health] || 0;
    const previousHealth = healthOrder[previous.health] || 0;
    
    if (currentHealth > previousHealth) healthTrend = 'improving';
    else if (currentHealth < previousHealth) healthTrend = 'degrading';

    return {
      previous_run: previous.timestamp,
      health_trend: healthTrend,
      new_failures: newFailures,
      resolved_failures: resolvedFailures,
      recurring_failures: recurringFailures,
      stats_delta: {
        pass: currentResults.stats.pass - previous.stats.pass,
        fail: currentResults.stats.fail - previous.stats.fail,
        unknown: currentResults.stats.unknown - previous.stats.unknown,
        critical: currentResults.stats.critical - previous.stats.critical,
        high: currentResults.stats.high - previous.stats.high
      }
    };
  }

  getFailureHistory(checkName, severity, days = 90) {
    const cutoff = Date.now() - days * 24 * 60 * 60 * 1000;
    const key = `${checkName}-${severity}`;
    
    const occurrences = [];
    for (const run of this.history.runs) {
      if (new Date(run.timestamp).getTime() < cutoff) break;
      
      const found = run.results.some(r => 
        `${r.name}-${r.severity}` === key && (r.status === 'FAIL' || r.status === 'ERROR')
      );
      
      if (found) {
        occurrences.push({
          timestamp: run.timestamp,
          health: run.health
        });
      }
    }
    
    return occurrences;
  }

  isRecurringFailure(checkName, severity, threshold = 3) {
    const history = this.getFailureHistory(checkName, severity, 30);
    return history.length >= threshold;
  }

  getHealthTrend(days = 7) {
    const cutoff = Date.now() - days * 24 * 60 * 60 * 1000;
    const recent = this.history.runs.filter(r => 
      new Date(r.timestamp).getTime() >= cutoff
    ).reverse();

    return recent.map(r => ({
      date: r.timestamp,
      health: r.health,
      pass_rate: r.stats.total > 0 ? (r.stats.pass / r.stats.total * 100).toFixed(1) : 0
    }));
  }

  clearHistory() {
    this.history = { runs: [], max_runs: this.history.max_runs };
    this.saveHistory();
  }
}