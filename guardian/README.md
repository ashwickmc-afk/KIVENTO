# OrderDesk Guardian Bot

Guardian is an automated bug detection bot for the OrderDesk repository. It scans the codebase for financial integrity issues, data integrity problems, security vulnerabilities, build issues, missing test coverage, code quality problems, and common JavaScript bug patterns.

## Checks Performed

| Check | Severity | Description |
|-------|----------|-------------|
| financial_integrity | High | Order totals, payment reconciliation, GST calculation, profit calculator |
| data_integrity | High | Unique IDs, input validation, backup/restore, CSV export, version handling |
| security_monitoring | Critical | eval/Function, CSP, HTTPS, XSS prevention, inline handlers |
| build_integrity | Critical | HTML structure, JS syntax, file size, version identifier |
| automated_testing | High | Test files, test runner, CI/CD, coverage, exported functions |
| code_monitoring | Medium | Git status, commit messages, branch, linting, TODOs |
| bug_detection | Medium | Loose equality, XSS risks, async error handling, memory leaks |

## Usage

```bash
# Install dependencies
cd guardian
npm install

# Run Guardian checks
npm run check

# Run in CI mode (exits non-zero on critical/high failures)
npm run ci

# Run tests
npm test
```

## Configuration

Create a `guardian.config.json` in the repo root:

```json
{
  "sourceFiles": ["OrderDesk.html"],
  "checks": {
    "financialIntegrity": true,
    "dataIntegrity": true,
    "securityMonitoring": true,
    "buildIntegrity": true,
    "automatedTesting": true,
    "codeMonitoring": true,
    "bugDetection": true
  },
  "severityThreshold": "high",
  "outputDir": "guardian-reports"
}
```

## Reports

Reports are written to `guardian-reports/`:
- `guardian-report-<timestamp>.json` - JSON report
- `guardian-report-<timestamp>.html` - HTML report  
- `guardian-report-<timestamp>.md` - Markdown report

## CI Integration

Guardian runs on every push and pull request via `.github/workflows/guardian.yml`. Failures automatically create or update a GitHub issue labeled `guardian`.

## License

MIT License