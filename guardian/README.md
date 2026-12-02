# Guardian Bot — OrderDesk CI/CD Pipeline

**Mission:** Never lie about the health of OrderDesk. A check that didn't run, crashed, or couldn't verify something must never be reported as PASS.

## Architecture

```
guardian/
├── config/              # Configuration files
│   ├── guardian.yaml    # Main configuration
│   ├── checks.yaml      # Check definitions and severity
│   └── thresholds.yaml  # Risk thresholds
├── core/                # Core Guardian engine
│   ├── runner.js        # Main execution runner
│   ├── reporter.js      # Report generation
│   ├── gitlab.js        # GitHub/GitLab integration
│   ├── state.js         # State tracking (trends, history)
│   └── safety.js        # Safety rules enforcement
├── checks/              # Individual check modules
│   ├── code-monitoring/      # 1. Code monitoring
│   ├── bug-detection/        # 2. Bug detection
│   ├── financial-integrity/  # 3. Financial integrity (P0)
│   ├── data-integrity/       # 4. Data integrity (P0)
│   ├── automated-testing/    # 5. Automated testing (P0)
│   ├── security-monitoring/  # 6. Security monitoring (P0)
│   ├── build-integrity/      # 7. Build & deployment integrity (P0)
│   ├── self-integrity/       # 8. Guardian's own integrity (P1)
│   ├── reporting/            # 9. Reporting
│   ├── alerting/             # 10. Alerting
│   └── intelligent/          # 11. Intelligent behavior
├── fixtures/            # Test fixtures for self-validation
│   ├── broken/          # Deliberately broken code
│   └── good/            # Known good code
├── scripts/             # Helper scripts
│   ├── install.sh       # Installation
│   ├── run.sh           # Run Guardian
│   └── validate.sh      # Self-validation
└── package.json         # Dependencies
```

## Priority Tiers

| Priority | Features |
|----------|----------|
| 🔴 P0 | False-green prevention, financial integrity, data integrity, tests, security, safe builds |
| 🟠 P1 | Regression detection, Guardian self-tests, accurate reports, issue automation |
| 🟡 P2 | Risk-based scanning, trends, intelligent selection, PR comments |
| 🟢 P3 | Dashboard, historical metrics, advanced analytics |

## Core Safety Rules (Non-Negotiable)

1. **Guardian never modifies production code automatically**
2. **No auto-merge, no auto-deploy**
3. **No destructive operations**
4. **No secrets in logs/reports**
5. **No false PASS when a check errors** — missing check = UNKNOWN, not PASS
6. **Tests not executed = NOT TESTED**
7. **Scanner heuristic findings clearly labeled**
8. **Protect main branch**
9. **Least-privilege GitHub permissions**

## Quick Start

```bash
# Install
cd guardian && npm install

# Run full scan
npm run guardian

# Run specific tier
npm run guardian:p0
npm run guardian:p1

# Self-validate (tests Guardian against known broken/good fixtures)
npm run guardian:validate
```

## Configuration

Edit `config/guardian.yaml` to customize:
- Repository paths
- Check enable/disable
- Severity thresholds
- Alerting rules
- GitHub integration

## Output

- Console: Real-time progress with severity summary
- JSON: `guardian-report.json` (machine-readable)
- HTML: `guardian-report.html` (human-readable)
- GitHub: PR comments + Issues (when configured)