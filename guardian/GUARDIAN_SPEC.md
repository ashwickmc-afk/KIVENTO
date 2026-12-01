# Guardian Bot — Complete Specification

## Overview

Guardian is an independent automated QA and bug-hunting system for OrderDesk. It runs on every push, PR, schedule, and release to verify the health of the codebase without ever lying about results.

**Core Principle:** A check that didn't run, crashed, or couldn't verify something must never be reported as PASS.

---

## Architecture

```
guardian/
├── config/              # Configuration
│   ├── guardian.yaml    # Main config
│   ├── checks.yaml      # Check definitions
│   └── thresholds.yaml  # Risk thresholds
├── core/                # Core engine
│   ├── runner.js        # Main execution runner
│   ├── check-runner.js  # Check execution utilities
│   ├── reporter.js      # Report generation (JSON/HTML)
│   ├── github.js        # GitHub integration
│   ├── state.js         # Historical state/trends
│   └── safety.js        # Safety rules enforcement
├── checks/              # Check modules (12 categories)
│   ├── code-monitoring/           # P0
│   ├── bug-detection/             # P0
│   ├── financial-integrity/       # P0 (CRITICAL)
│   ├── data-integrity/            # P0 (CRITICAL)
│   ├── automated-testing/         # P0 (CRITICAL)
│   ├── security-monitoring/       # P0 (CRITICAL)
│   ├── build-integrity/           # P0 (CRITICAL)
│   ├── self-integrity/            # P1
│   ├── reporting/                 # P1
│   ├── alerting/                  # P1
│   └── intelligent/               # P2
├── fixtures/            # Self-validation fixtures
│   ├── broken/          # Deliberately broken code
│   └── good/            # Known good code
├── scripts/             # Helper scripts
│   ├── install.sh       # Installation
│   ├── run.sh           # Run Guardian
│   └── validate.sh      # Self-validation
├── .github/
│   ├── workflows/guardian.yml     # CI/CD pipeline
│   └── ISSUE_TEMPLATE/guardian-finding.yml
├── PR_COMMENT_TEMPLATE.md
├── package.json
└── README.md
```

---

## Priority Tiers

| Tier | Checks | When |
|------|--------|------|
| 🔴 **P0** | False-green prevention, financial integrity, data integrity, tests, security, safe builds | Every push, PR, schedule, release |
| 🟠 **P1** | Regression detection, Guardian self-tests, accurate reports, issue automation | Push, schedule |
| 🟡 **P2** | Risk-based scanning, trends, intelligent selection, PR comments | Push, PR |
| 🟢 **P3** | Dashboard, historical metrics, advanced analytics | Future |

---

## The 12 Check Categories

### 1. Code Monitoring (P0)
- Scans code on every push/PR
- Detects suspicious changes, regressions, broken functions/references
- Detects dead/unreachable code, missing files/dependencies
- Detects accidental debug code, unfinished TODOs in critical paths

### 2. Bug Detection (P0)
- JavaScript syntax errors
- Broken event handlers
- Missing DOM elements/references
- Undefined functions/variables
- Broken imports
- Async errors and race conditions
- Save failures, silent failures, incorrect error handling
- False-success messages

### 3. Financial Integrity (P0) — **CRITICAL for OrderDesk**
- Order total calculation errors
- Incorrect paid/due calculations
- Payment duplication
- Missing payment records
- Orphaned Money Book entries
- Order deletion/payment cleanup issues
- Profit calculation errors
- GST calculation errors (CGST/SGST/IGST)
- Rounding errors
- Invalid negative/NaN/infinite values
- Partial payment handling
- Refund consistency

### 4. Data Integrity (P0) — **CRITICAL**
- Data loss detection
- Duplicate order IDs/numbers
- Invalid timestamps
- Corrupted records
- Malformed CSV
- Backup/restore verification
- Import validation
- Schema compatibility
- Multi-tab conflicts
- Storage failure detection
- Data migration validation

### 5. Automated Testing (P0) — **CRITICAL**
- Run Local tests
- Run Cloud tests
- Run regression suite
- Run integration tests
- Run browser smoke tests
- Test critical financial flows
- Test backup and restore
- Test edge cases
- Test failure cases
- Detect missing test suites
- Detect tests that falsely pass

### 6. Security Monitoring (P0) — **CRITICAL**
- XSS detection (innerHTML, document.write, eval, dangerouslySetInnerHTML)
- Injection detection
- Unsafe HTML handling
- Unsafe innerHTML usage
- Secret leakage detection (API keys, tokens, passwords, JWTs, connection strings)
- Exposed credentials
- Authentication/authorization problems
- Unsafe storage of sensitive data
- Dependency vulnerability scanning
- Dangerous workflow permissions
- External script/CDN detection in Local edition

### 7. Build & Deployment Integrity (P0) — **CRITICAL**
- Verify standalone HTML build
- Detect missing bundled files
- Detect unexpected external dependencies
- Verify generated build isn't stale
- Detect build failures
- Detect source/build mismatches
- Protect files from destructive build checks
- Validate release artifacts
- Verify Cloud deployment configuration

### 8. Guardian's Own Integrity (P1)
- Detect when Guardian scripts themselves break
- Test every Guardian module
- Validate report accuracy
- Detect false-green results
- Detect stale reports
- Verify all checks actually executed
- Detect silently skipped checks
- Detect scanner blind spots
- Validate issue automation
- Verify failure exit codes
- Test Guardian against deliberately introduced faults in isolated fixtures

### 9. Reporting (P1)
- Pass/fail per check
- Severity levels: Critical, High, Medium, Low
- Exact file and line
- Explanation of the problem
- Evidence
- Suggested remediation
- Distinguish confirmed bugs from suspicious findings
- Show skipped checks
- Show test counts
- Show execution duration
- Overall health summary
- Trend tracking between runs

### 10. Alerting (P1)
- Automatically open GitHub Issue for failures
- Update existing issue instead of creating duplicates
- Close issue only after confirmed recovery on main
- PR comments with findings
- Notify on Critical/High problems
- Avoid notification spam
- Failure history

### 11. Intelligent Behavior (P2)
- Risk-based scan selection
- Deep scan for sensitive changes
- Lightweight scan for simple changes
- Identify affected components
- Prioritize financial/data/security risks
- Compare against previous commit
- Detect recurring failures
- Recommend additional tests
- Track known issues
- Explain why each check was selected

### 12. Safety Rules (Non-Negotiable)
- Guardian never modifies production code automatically
- No auto-merge
- No destructive operations
- No secrets in logs/reports
- No false PASS when a check errors
- Missing check = UNKNOWN, not PASS
- Tests not executed = NOT TESTED
- Scanner heuristic findings clearly labeled
- Protect main branch
- Least-privilege GitHub permissions

---

## Check Result Interface

All check modules must return:

```javascript
{
  name: "string",
  status: "PASS" | "FAIL" | "UNKNOWN" | "NOT_TESTED" | "ERROR" | "SKIPPED",
  severity: "critical" | "high" | "medium" | "low",
  message: "string",
  evidence: ["string"],
  remediation: "string",
  confirmed: boolean,
  heuristic: boolean,
  duration: number,  // milliseconds
  timestamp: "ISO8601 string",
  file?: "string",
  line?: number,
  column?: number,
  endLine?: number,
  endColumn?: number
}
```

---

## Safety Rules Enforcement

The `SafetyRules` class enforces these rules on EVERY result:

1. **No false PASS on error** → If status=PASS but error exists → ERROR
2. **Missing check = UNKNOWN** → If PASS with no evidence and not confirmed → UNKNOWN
3. **Tests not executed = NOT_TESTED** → Test checks without execution evidence → NOT_TESTED
4. **Heuristic findings labeled** → Must have `[HEURISTIC]` prefix or `heuristic: true`
5. **No secrets in logs** → Automatic redaction of API keys, tokens, passwords, JWTs

---

## GitHub Integration

### PR Comments
- Posts summary with failures, unknowns, not-tested, passes
- Updates existing comment instead of creating duplicates
- Links to full HTML report artifact

### Issues
- Creates issues for Critical/High failures
- Deduplicates by check name + severity
- Closes only after confirmed fix on main branch
- Uses issue template with problem, evidence, remediation

### Check Runs
- Creates GitHub Check Run with annotations
- Conclusion: success/neutral/failure based on results
- Links to full report

---

## Self-Validation

Guardian validates itself against fixtures in `guardian/fixtures/`:

**Broken fixtures (MUST detect):**
- `financial_calculation_error.js` - Financial bugs
- `data_corruption.js` - Data integrity bugs
- `xss_vulnerability.js` - Security bugs
- `broken_import.js` - Broken imports
- `false_green_test.js` - False-passing tests

**Good fixtures (MUST NOT flag):**
- `proper_financial.js` - Correct financial implementation

Run: `npm run guardian:validate`

---

## Usage

```bash
# Install
cd guardian && npm install

# Run all checks
npm run guardian

# Run specific tiers
npm run guardian:p0    # Critical only
npm run guardian:p1    # Critical + Important
npm run guardian:p2    # + Enhanced
npm run guardian:p3    # All tiers

# Self-validation
npm run guardian:validate

# CI mode (P0+P1 with GitHub integration)
npm run guardian:ci
```

---

## CI/CD Pipeline

`.github/workflows/guardian.yml` runs on:
- Push to main/develop
- Pull requests to main/develop
- Daily schedule (2 AM UTC)
- Manual dispatch with tier selection

Artifacts uploaded:
- `guardian-report.json` (machine readable)
- `guardian-report.html` (human readable)

---

## Configuration

Edit `guardian/config/guardian.yaml` to customize:
- Repository paths and ignore patterns
- Check enable/disable per tier
- Severity thresholds and exit codes
- Risk-based scanning triggers
- GitHub integration settings
- Safety rules
- Reporting formats and output
- Alerting behavior
- Self-validation requirements

---

## Exit Codes

| Code | Meaning |
|------|---------|
| 0 | All checks passed (HEALTHY) |
| 1 | Warnings/failures found (DEGRADED/UNHEALTHY) |
| 2 | Critical failures found (CRITICAL) |
| 3 | Guardian crashed |

---

## Health Statuses

| Status | Meaning |
|--------|---------|
| HEALTHY | All checks PASS, no UNKNOWN/NOT_TESTED |
| INCOMPLETE | Some NOT_TESTED, no failures |
| UNCERTAIN | Some UNKNOWN, no failures |
| DEGRADED | Some FAIL (medium/low) |
| UNHEALTHY | Some FAIL (high) |
| CRITICAL | Some FAIL (critical) |

---

## Development Rules

1. **Never modify OrderDesk feature code** — Guardian is independent
2. **Test Guardian with fixtures** — Every check must detect broken fixtures
3. **Report honestly** — UNKNOWN ≠ PASS, NOT_TESTED ≠ PASS
4. **No auto-fixes** — Guardian only detects and reports
5. **Prioritize accuracy** — Better to miss a bug than report false positive
6. **Maintain safety** — Safety rules are non-negotiable