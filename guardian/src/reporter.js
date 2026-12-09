import { writeFileSync, mkdirSync, statSync } from 'fs';
import { resolve } from 'path';

export function writeReport(results, outputDir = 'guardian-reports', format = 'json') {
  // If outputDir is actually a file path (has extension), extract directory and filename
  let outputDirectory = outputDir;
  let fileName = null;

  // Check if outputDir looks like a path with extension (json/html/md)
  const isFilePath = typeof outputDir === 'string' && outputDir.match(/\.(json|html|md)$/i);

  if (isFilePath) {
    // Extract directory and filename from the path
    const dirPart = outputDir.replace(/\/[^\/]*\.(json|html|md)$/i, '');
    const filePart = outputDir.split('/').pop().replace(/^.*\./, '');
    outputDirectory = dirPart || 'guardian-reports';
    fileName = filePart || `guardian-report`;
  }

  mkdirSync(outputDirectory, { recursive: true });

  const summary = {
    overall_health: 'HEALTHY',
    total_checks: results.length,
    pass: results.filter(r => r.status === 'PASS').length,
    fail: results.filter(r => r.status === 'FAIL').length,
    error: results.filter(r => r.status === 'ERROR').length,
    critical: results.filter(r => r.severity === 'critical' && r.status !== 'PASS').length,
    high: results.filter(r => r.severity === 'high' && r.status !== 'PASS').length,
    medium: results.filter(r => r.severity === 'medium' && r.status !== 'PASS').length,
    low: results.filter(r => r.severity === 'low' && r.status !== 'PASS').length
  };

  if (summary.critical > 0 || summary.error > 0) {
    summary.overall_health = 'CRITICAL';
  } else if (summary.high > 0) {
    summary.overall_health = 'DEGRADED';
  } else if (summary.fail > 0) {
    summary.overall_health = 'WARNING';
  }

  const byTier = {
    P0: results.filter(r => r.severity === 'critical' || r.severity === 'high'),
    P1: results.filter(r => r.severity === 'medium'),
    UNKNOWN: results.filter(r => r.severity === 'low')
  };

  const report = {
    metadata: {
      generated: new Date().toISOString(),
      guardian_version: '1.0.0'
    },
    summary,
    by_tier: byTier,
    results,
    trends: {
      previous_run: null,
      health_trend: 'unknown',
      new_failures: [],
      resolved_failures: [],
      recurring_failures: []
    },
    safety_violations: []
  };

  const timestamp = new Date().toISOString().replace(/[:.]/g, '-');

  if (format === 'json' || format === 'all') {
    const jsonPath = resolve(outputDirectory, fileName || `guardian-report-${timestamp}.json`);
    writeFileSync(jsonPath, JSON.stringify(report, null, 2));
    console.log(`Guardian report written: ${jsonPath}`);
  }

  if (format === 'html' || format === 'all') {
    const htmlPath = resolve(outputDirectory, fileName || `guardian-report-${timestamp}.html`);
    writeFileSync(htmlPath, generateHTML(report));
    console.log(`Guardian HTML report written: ${htmlPath}`);
  }

  if (format === 'markdown' || format === 'all') {
    const mdPath = resolve(outputDirectory, fileName || `guardian-report-${timestamp}.md`);
    writeFileSync(mdPath, generateMarkdown(report));
    console.log(`Guardian Markdown report written: ${mdPath}`);
  }

  return report;
}

function generateHTML(report) {
  const { summary, results } = report;
  const failResults = results.filter(r => r.status === 'FAIL' || r.status === 'ERROR');
  
  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Guardian Report - Kivento</title>
<style>
body{font-family:system-ui,sans-serif;background:#f5f7fb;color:#182230;margin:0;padding:24px}
.container{max-width:1100px;margin:0 auto}
.header{background:#fff;border:1px solid #e5e9f0;border-radius:16px;padding:24px;margin-bottom:20px;box-shadow:0 10px 30px rgba(25,42,70,.06)}
.header h1{margin:0;font-size:24px;letter-spacing:-.5px}
.header .subtitle{color:#657286;font-size:14px;margin-top:6px}
.stats-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(120px,1fr));gap:12px;margin-bottom:24px}
.stat{background:#fff;border:1px solid #e5e9f0;border-radius:12px;padding:16px;box-shadow:0 10px 30px rgba(25,42,70,.06)}
.stat .value{font-size:28px;font-weight:800;letter-spacing:-.6px}
.stat .label{font-size:12px;color:#657286;text-transform:uppercase;letter-spacing:.06em}
.stat.pass .value{color:#13805a}
.stat.fail .value{color:#c04444}
.stat.critical .value{color:#c04444}
.results{background:#fff;border:1px solid #e5e9f0;border-radius:16px;box-shadow:0 10px 30px rgba(25,42,70,.06)}
.results h2{font-size:18px;font-weight:700;margin:0 0 16px;padding:0 20px}
.result-item{padding:16px 20px;border-bottom:1px solid #e5e9f0;display:flex;justify-content:space-between;align-items:flex-start;gap:12px}
.result-item:last-child{border-bottom:0}
.result-item.fail{border-left:4px solid #c04444;background:#fff0f0}
.result-item.pass{border-left:4px solid #13805a;background:#e7f6ef}
.result-item.error{border-left:4px solid #c04444;background:#fff0f0}
.result-info{flex:1}
.result-name{font-weight:650;font-size:14px;margin-bottom:4px}
.result-message{font-size:12px;color:#657286}
.result-severity{font-size:11px;font-weight:700;padding:2px 8px;border-radius:999px;white-space:nowrap}
.severity-critical{background:#f9e7e4;color:#a43a33}
.severity-high{background:#f9ecd2;color:#8a5a06}
.severity-medium{background:#e6edf6;color:#2c5686}
.severity-low{background:#e3f1e9;color:#1a6b4f}
.result-status{font-size:11px;font-weight:700;text-transform:uppercase;padding:2px 8px;border-radius:999px;white-space:nowrap}
.status-pass{background:#e7f6ef;color:#13805a}
.status-fail{background:#fff0f0;color:#c04444}
.status-error{background:#fff0f0;color:#c04444}
.evidence{font-size:11px;color:#aab5c5;margin-top:4px}
.remediation{font-size:12px;color:#657286;margin-top:8px;padding:8px 12px;background:#f2ede2;border-radius:8px}
.footer{margin-top:24px;color:#657286;font-size:12px;text-align:center}
</style>
</head>
<body>
<div class="container">
  <div class="header">
    <h1>Guardian Report - Kivento</h1>
    <div class="subtitle">Generated ${report.metadata.generated} • Overall Health: <strong>${summary.overall_health}</strong></div>
  </div>
  
  <div class="stats-grid">
    <div class="stat pass"><div class="value">${summary.pass}</div><div class="label">Passed</div></div>
    <div class="stat fail"><div class="value">${summary.fail}</div><div class="label">Failed</div></div>
    <div class="stat error"><div class="value">${summary.error}</div><div class="label">Errors</div></div>
    <div class="stat critical"><div class="value">${summary.critical}</div><div class="label">Critical</div></div>
    <div class="stat"><div class="value">${summary.high}</div><div class="label">High</div></div>
    <div class="stat"><div class="value">${summary.medium}</div><div class="label">Medium</div></div>
    <div class="stat"><div class="value">${summary.low}</div><div class="label">Low</div></div>
  </div>
  
  <div class="results">
    <h2>Results (${results.length} checks)</h2>
    ${results.map(r => `      <div class="result-item ${r.status.toLowerCase()}">
        <div class="result-info">
          <div class="result-name">${r.name}</div>
          <div class="result-message">${r.message}</div>
          ${r.remediation && r.remediation !== 'None required' ? `<div class="remediation"><strong>Remediation:</strong> ${r.remediation}</div>` : ''}
          ${r.evidence && r.evidence.length > 0 ? `<div class="evidence">Evidence: ${r.evidence.join('; ')}</div>` : ''}
        </div>
        <span class="result-severity severity-${r.severity}">${r.severity}</span>
        <span class="result-status status-${r.status.toLowerCase()}">${r.status}</span>
      </div>`).join('')}
  </div>
  
  <div class="footer">Generated by Kivento Guardian v1.0.0</div>
</div>
</body>
</html>`;
}

function generateMarkdown(report) {
  const { summary, results } = report;
  const failResults = results.filter(r => r.status === 'FAIL' || r.status === 'ERROR');
  
  let md = `# Guardian Report - Kivento\n\n`;
  md += `**Generated:** ${report.metadata.generated}\n`;
  md += `**Overall Health:** ${summary.overall_health}\n`;
  md += `**Guardian Version:** ${report.metadata.guardian_version}\n\n`;
  
  md += `## Summary\n\n`;
  md += `| Metric | Count |\n`;
  md += `|--------|-------|\n`;
  md += `| Total Checks | ${summary.total_checks} |\n`;
  md += `| Passed | ${summary.pass} |\n`;
  md += `| Failed | ${summary.fail} |\n`;
  md += `| Errors | ${summary.error} |\n`;
  md += `| Critical | ${summary.critical} |\n`;
  md += `| High | ${summary.high} |\n`;
  md += `| Medium | ${summary.medium} |\n`;
  md += `| Low | ${summary.low} |\n\n`;
  
  if (failResults.length > 0) {
    md += `## Failures\n\n`;
    for (const result of failResults) {
      md += `### ${result.name}\n`;
      md += `- **Severity:** ${result.severity}\n`;
      md += `- **Status:** ${result.status}\n`;
      md += `- **Message:** ${result.message}\n`;
      if (result.remediation && result.remediation !== 'None required') {
        md += `- **Remediation:** ${result.remediation}\n`;
      }
      if (result.evidence && result.evidence.length > 0) {
        md += `- **Evidence:**\n`;
        for (const ev of result.evidence) {
          md += `  - ${ev}\n`;
        }
      }
      md += `\n`;
    }
  } else {
    md += `## All checks passed ✓\n\n`;
  }
  
  return md;
}