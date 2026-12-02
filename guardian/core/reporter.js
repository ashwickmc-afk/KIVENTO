/**
 * Guardian Reporter
 * Generates reports in multiple formats: console, JSON, HTML
 */

export class Reporter {
  constructor(config) {
    this.config = config;
  }

  generate(results, config, startTime, safetyViolations = []) {
    const duration = Date.now() - startTime;
    const durationSec = (duration / 1000).toFixed(1);

    // Aggregate statistics
    const stats = this.calculateStats(results);
    
    // Overall health
    const health = this.calculateHealth(results);

    // Group by tier
    const byTier = this.groupByTier(results, config);

    // Trend data (from state tracker)
    const trends = this.calculateTrends(results);

    return {
      metadata: {
        generated: new Date().toISOString(),
        duration_seconds: durationSec,
        guardian_version: '1.0.0',
        config_hash: this.hashConfig(config)
      },
      summary: {
        overall_health: health,
        total_checks: results.length,
        ...stats,
        duration_seconds: durationSec
      },
      by_tier: byTier,
      results: results.map(r => this.formatResult(r)),
      trends,
      safety_violations: safetyViolations
    };
  }

  calculateStats(results) {
    const stats = {
      pass: 0,
      fail: 0,
      unknown: 0,
      not_tested: 0,
      error: 0,
      skipped: 0,
      critical: 0,
      high: 0,
      medium: 0,
      low: 0,
      confirmed: 0,
      heuristic: 0
    };

    for (const r of results) {
      const status = r.status?.toLowerCase() || 'unknown';
      if (stats[status] !== undefined) stats[status]++;
      
      const severity = r.severity?.toLowerCase() || 'medium';
      if (stats[severity] !== undefined) stats[severity]++;

      if (r.confirmed) stats.confirmed++;
      if (r.heuristic) stats.heuristic++;
    }

    return stats;
  }

  calculateHealth(results) {
    const hasCritical = results.some(r => ['FAIL', 'ERROR'].includes(r.status) && r.severity === 'critical');
    const hasHigh = results.some(r => ['FAIL', 'ERROR'].includes(r.status) && r.severity === 'high');
    const hasFail = results.some(r => r.status === 'FAIL' || r.status === 'ERROR');
    const hasUnknown = results.some(r => r.status === 'UNKNOWN');
    const hasNotTested = results.some(r => ['NOT_TESTED', 'SKIPPED'].includes(r.status));
    if (results.length === 0) return 'INCOMPLETE';

    if (hasCritical) return 'CRITICAL';
    if (hasHigh) return 'UNHEALTHY';
    if (hasFail) return 'DEGRADED';
    if (hasUnknown) return 'UNCERTAIN';
    if (hasNotTested) return 'INCOMPLETE';
    return 'HEALTHY';
  }

  groupByTier(results, config) {
    const tiers = {};
    for (const r of results) {
      const checkConfig = config.checks[r.name];
      const tier = checkConfig?.tier || 'UNKNOWN';
      if (!tiers[tier]) tiers[tier] = [];
      tiers[tier].push(this.formatResult(r));
    }
    return tiers;
  }

  calculateTrends(results) {
    // This would integrate with StateTracker for historical comparison
    // For now return empty structure
    return {
      previous_run: null,
      health_trend: 'unknown',
      new_failures: [],
      resolved_failures: [],
      recurring_failures: []
    };
  }

  formatResult(result) {
    return {
      name: result.name,
      status: result.status,
      severity: result.severity,
      message: result.message,
      evidence: result.evidence || [],
      remediation: result.remediation,
      confirmed: result.confirmed,
      heuristic: result.heuristic,
      duration_ms: result.duration || 0,
      timestamp: result.timestamp,
      file: result.file,
      line: result.line,
      column: result.column
    };
  }

  hashConfig(config) {
    // Simple hash for config versioning
    const str = JSON.stringify({
      checks: Object.keys(config.checks).filter(k => config.checks[k].enabled),
      safety: config.safety
    });
    let hash = 0;
    for (let i = 0; i < str.length; i++) {
      hash = ((hash << 5) - hash) + str.charCodeAt(i);
      hash |= 0;
    }
    return Math.abs(hash).toString(16);
  }

  generateHTML(report) {
    const healthColors = {
      HEALTHY: '#22c55e',
      INCOMPLETE: '#3b82f6',
      UNCERTAIN: '#f59e0b',
      DEGRADED: '#f97316',
      UNHEALTHY: '#ef4444',
      CRITICAL: '#dc2626'
    };

    const statusColors = {
      PASS: '#22c55e',
      FAIL: '#ef4444',
      UNKNOWN: '#f59e0b',
      NOT_TESTED: '#3b82f6',
      ERROR: '#dc2626',
      SKIPPED: '#9ca3af'
    };

    const health = report.summary.overall_health;
    const healthColor = healthColors[health] || '#6b7280';

    const resultsHtml = report.results.map(r => `
      <tr class="result-row" data-status="${r.status}" data-severity="${r.severity}">
        <td><code>${this.escapeHtml(r.name)}</code></td>
        <td><span class="badge" style="background:${statusColors[r.status] || '#6b7280'}">${r.status}</span></td>
        <td><span class="badge" style="background:${this.severityColor(r.severity)}">${r.severity}</span></td>
        <td>${this.escapeHtml(r.message || '—')}</td>
        <td>${r.evidence?.map(e => `<div class="evidence">${this.escapeHtml(e)}</div>`).join('') || '—'}</td>
        <td>${this.escapeHtml(r.remediation || '—')}</td>
        <td>${r.confirmed ? '✓' : '—'}</td>
        <td>${r.heuristic ? '⚠ HEURISTIC' : '—'}</td>
        <td>${(r.duration_ms / 1000).toFixed(2)}s</td>
      </tr>
    `).join('');

    return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Guardian Report - OrderDesk</title>
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; line-height: 1.6; color: #1f2937; background: #f9fafb; }
    .container { max-width: 1400px; margin: 0 auto; padding: 24px; }
    header { background: white; border-radius: 12px; padding: 24px; margin-bottom: 24px; box-shadow: 0 1px 3px rgba(0,0,0,0.1); }
    h1 { color: #111827; font-size: 1.875rem; font-weight: 700; }
    .meta { display: flex; gap: 24px; margin-top: 16px; color: #6b7280; font-size: 0.875rem; }
    .health { display: inline-flex; align-items: center; gap: 8px; padding: 8px 16px; border-radius: 9999px; font-weight: 600; color: white; font-size: 1rem; }
    .summary-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); gap: 16px; margin-bottom: 24px; }
    .stat-card { background: white; border-radius: 12px; padding: 20px; box-shadow: 0 1px 3px rgba(0,0,0,0.1); }
    .stat-value { font-size: 2.5rem; font-weight: 700; line-height: 1; }
    .stat-label { color: #6b7280; font-size: 0.875rem; margin-top: 4px; }
    table { width: 100%; border-collapse: collapse; background: white; border-radius: 12px; overflow: hidden; box-shadow: 0 1px 3px rgba(0,0,0,0.1); }
    th, td { padding: 12px 16px; text-align: left; border-bottom: 1px solid #e5e7eb; font-size: 0.8125rem; }
    th { background: #f9fafb; font-weight: 600; color: #374151; white-space: nowrap; }
    tr:last-child td { border-bottom: none; }
    tr:hover td { background: #f9fafb; }
    .badge { display: inline-block; padding: 2px 8px; border-radius: 4px; font-size: 0.6875rem; font-weight: 600; color: white; text-transform: uppercase; }
    .evidence { font-family: monospace; font-size: 0.6875rem; background: #f3f4f6; padding: 4px 8px; border-radius: 4px; margin: 2px 0; max-width: 300px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
    .tier-section { margin-top: 32px; }
    .tier-header { display: flex; align-items: center; gap: 12px; margin-bottom: 16px; }
    .tier-badge { padding: 4px 12px; border-radius: 9999px; font-weight: 600; font-size: 0.75rem; color: white; }
    .tier-P0 { background: #dc2626; }
    .tier-P1 { background: #ea580c; }
    .tier-P2 { background: #ca8a04; }
    .tier-P3 { background: #16a34a; }
    code { background: #f3f4f6; padding: 2px 6px; border-radius: 4px; font-size: 0.8125rem; }
    .filter-bar { display: flex; gap: 8px; margin-bottom: 16px; flex-wrap: wrap; }
    .filter-btn { padding: 6px 12px; border: 1px solid #d1d5db; background: white; border-radius: 6px; cursor: pointer; font-size: 0.8125rem; }
    .filter-btn.active { background: #1f2937; color: white; border-color: #1f2937; }
    .hidden { display: none !important; }
    @media (max-width: 768px) { table { font-size: 0.75rem; } th, td { padding: 8px 10px; } }
  </style>
</head>
<body>
  <div class="container">
    <header>
      <h1>🛡️ Guardian Report</h1>
      <p style="color: #6b7280; margin-top: 4px;">OrderDesk CI/CD Pipeline — "Never lies about the health of OrderDesk"</p>
      <div class="meta">
        <span>Generated: ${new Date(report.metadata.generated).toLocaleString()}</span>
        <span>Duration: ${report.metadata.duration_seconds}s</span>
        <span>Checks: ${report.summary.total_checks}</span>
        <span>Version: ${report.metadata.guardian_version}</span>
      </div>
      <div style="margin-top: 16px;">
        <span class="health" style="background: ${healthColor}">${health}</span>
      </div>
    </header>

    <div class="summary-grid">
      <div class="stat-card"><div class="stat-value" style="color: ${statusColors.PASS}">${report.summary.pass}</div><div class="stat-label">Pass</div></div>
      <div class="stat-card"><div class="stat-value" style="color: ${statusColors.FAIL}">${report.summary.fail}</div><div class="stat-label">Fail</div></div>
      <div class="stat-card"><div class="stat-value" style="color: ${statusColors.UNKNOWN}">${report.summary.unknown}</div><div class="stat-label">Unknown</div></div>
      <div class="stat-card"><div class="stat-value" style="color: ${statusColors.NOT_TESTED}">${report.summary.not_tested}</div><div class="stat-label">Not Tested</div></div>
      <div class="stat-card"><div class="stat-value" style="color: ${statusColors.ERROR}">${report.summary.error}</div><div class="stat-label">Error</div></div>
      <div class="stat-card"><div class="stat-value" style="color: ${this.severityColor('critical')}">${report.summary.critical}</div><div class="stat-label">Critical</div></div>
      <div class="stat-card"><div class="stat-value" style="color: ${this.severityColor('high')}">${report.summary.high}</div><div class="stat-label">High</div></div>
      <div class="stat-card"><div class="stat-value" style="color: ${this.severityColor('medium')}">${report.summary.medium}</div><div class="stat-label">Medium</div></div>
      <div class="stat-card"><div class="stat-value" style="color: ${this.severityColor('low')}">${report.summary.low}</div><div class="stat-label">Low</div></div>
    </div>

    <div class="filter-bar">
      <button class="filter-btn active" data-filter="all">All</button>
      <button class="filter-btn" data-filter="PASS">Pass</button>
      <button class="filter-btn" data-filter="FAIL">Fail</button>
      <button class="filter-btn" data-filter="UNKNOWN">Unknown</button>
      <button class="filter-btn" data-filter="NOT_TESTED">Not Tested</button>
      <button class="filter-btn" data-filter="ERROR">Error</button>
      <button class="filter-btn" data-filter="critical">Critical</button>
      <button class="filter-btn" data-filter="high">High</button>
    </div>

    ${Object.entries(report.by_tier).map(([tier, results]) => `
      <div class="tier-section">
        <div class="tier-header">
          <span class="tier-badge tier-${tier}">${tier}</span>
          <h2 style="font-size: 1.25rem; font-weight: 600;">${tier} Checks (${results.length})</h2>
        </div>
        <table>
          <thead>
            <tr>
              <th>Check</th>
              <th>Status</th>
              <th>Severity</th>
              <th>Message</th>
              <th>Evidence</th>
              <th>Remediation</th>
              <th>Confirmed</th>
              <th>Heuristic</th>
              <th>Duration</th>
            </tr>
          </thead>
          <tbody>
            ${results.map(r => `
              <tr class="result-row" data-status="${r.status}" data-severity="${r.severity}">
                <td><code>${this.escapeHtml(r.name)}</code></td>
                <td><span class="badge" style="background:${statusColors[r.status] || '#6b7280'}">${r.status}</span></td>
                <td><span class="badge" style="background:${this.severityColor(r.severity)}">${r.severity}</span></td>
                <td>${this.escapeHtml(r.message || '—')}</td>
                <td>${r.evidence?.map(e => `<div class="evidence">${this.escapeHtml(e)}</div>`).join('') || '—'}</td>
                <td>${this.escapeHtml(r.remediation || '—')}</td>
                <td>${r.confirmed ? '✓' : '—'}</td>
                <td>${r.heuristic ? '⚠ HEURISTIC' : '—'}</td>
                <td>${(r.duration_ms / 1000).toFixed(2)}s</td>
              </tr>
            `).join('')}
          </tbody>
        </table>
      </div>
    `).join('')}

  </div>

  <script>
    document.querySelectorAll('.filter-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        document.querySelectorAll('.filter-btn').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        const filter = btn.dataset.filter;
        document.querySelectorAll('.result-row').forEach(row => {
          if (filter === 'all') {
            row.classList.remove('hidden');
          } else if (filter === 'critical' || filter === 'high' || filter === 'medium' || filter === 'low') {
            row.classList.toggle('hidden', row.dataset.severity !== filter);
          } else {
            row.classList.toggle('hidden', row.dataset.status !== filter);
          }
        });
      });
    });
  </script>
</body>
</html>`;
  }

  severityColor(severity) {
    const colors = {
      critical: '#dc2626',
      high: '#ea580c',
      medium: '#ca8a04',
      low: '#16a34a'
    };
    return colors[severity] || '#6b7280';
  }

  escapeHtml(text) {
    if (!text) return '';
    return String(text)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#039;');
  }
}