/**
 * Guardian Data Integrity Check (P0 - Critical)
 * Detects data loss, duplicate IDs, corrupted records, CSV issues, backups, multi-tab conflicts
 */

export default {
  name: 'data_integrity',
  
  async run(projectRoot, config, safety) {
    const issues = [];
    const files = await this.findSourceFiles(projectRoot, config.repository.source_dirs, config.repository.ignore_patterns);
    const jsFiles = files.filter(f => f.endsWith('.js'));

    for (const file of jsFiles) {
      const content = await this.readFile(file);
      if (!content) continue;

      issues.push(...this.checkDataLoss(content, file));
      issues.push(...this.checkDuplicateIDs(content, file));
      issues.push(...this.checkTimestamps(content, file));
      issues.push(...this.checkCSVHandling(content, file));
      issues.push(...this.checkBackupRestore(content, file));
      issues.push(...this.checkMultiTabConflicts(content, file));
      issues.push(...this.checkStorageFailures(content, file));
      issues.push(...this.checkSchemaCompatibility(content, file));
    }

    // Check for data integrity tests
    const testIssues = await this.checkDataTests(projectRoot);
    issues.push(...testIssues);

    if (issues.length === 0) {
      return {
        name: 'data_integrity',
        status: 'PASS',
        severity: 'low',
        message: 'Data integrity checks passed',
        evidence: [`Scanned ${jsFiles.length} JS files`],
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
      name: 'data_integrity',
      status: 'FAIL',
      severity,
      message: `Found ${issues.length} data integrity issue(s)`,
      evidence: issues.map(i => `${i.file}:${i.line} - ${i.message}`).slice(0, 20),
      remediation: 'Review data handling, storage, and backup logic',
      confirmed: true,
      heuristic: true
    };
  },

  async findSourceFiles(projectRoot, sourceDirs, ignorePatterns) {
    const files = [];
    const { glob } = await import('glob');
    for (const dir of sourceDirs) {
      const matches = await glob(`${dir}/**/*.js`, { cwd: projectRoot, ignore: ignorePatterns, absolute: true });
      files.push(...matches);
    }
    return [...new Set(files)];
  },

  async readFile(filepath) {
    const { readFileSync } = await import('fs');
    try { return readFileSync(filepath, 'utf8'); } catch { return null; }
  },

  checkDataLoss(content, file) {
    const issues = [];
    const code = content.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:\\])\/\/.*$/gm, '$1');
    const lines = code.split('\n');
    const businessDeletion = /deleteOrder|removeOrder|clearOrders|deleteCustomer|removeCustomer|clearCustomers|localStorage\.(?:removeItem|clear)|indexedDB\.(?:deleteDatabase)|(?:orders|customers|payments|moneyBook)\.(?:delete|remove|clear)/i;
    lines.forEach((line, index) => {
      if (businessDeletion.test(line) && /order|customer|payment|moneybook|invoice/i.test(line)) {
        const nearby = lines.slice(Math.max(0, index - 3), index + 8).join('\n');
        if (!/backup|confirm|warning/i.test(nearby)) issues.push({ type: 'data_loss_risk', file, line: index + 1, severity: 'high', message: 'Business data deletion without nearby backup/confirmation' });
      }
    });
    return issues;
  },
  checkDuplicateIDs(content, file) {
    const issues = [];
    const code = content.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:\\])\/\/.*$/gm, '$1');
    const lines = code.split('\n');
    lines.forEach((line, index) => {
      if (/orderId|orderNumber|generateId|uuid|nanoid/i.test(line) && !/unique|duplicate|exists|Math\.random|Date\.now|crypto\.randomUUID|uuid|nanoid/i.test(code)) {
        issues.push({ type: 'duplicate_id_risk', file, line: index + 1, severity: 'high', message: 'ID generation without uniqueness check' });
      }
    });
    return issues;
  },
  checkTimestamps(content, file) {
    const issues = [];
    const lines = content.split('\n');
    
    lines.forEach((line, index) => {
      if (/Date\.now|new Date\(|timestamp/i.test(line)) {
        if (!content.includes('valid') && !content.includes('isNaN') && !content.includes('parse')) {
          issues.push({
            type: 'timestamp_validation_risk',
            file, line: index + 1, severity: 'medium',
            message: 'Timestamp usage without validation'
          });
        }
      }
    });

    return issues;
  },

  checkCSVHandling(content, file) {
    const issues = [];
    const code = content.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:\\])\/\/.*$/gm, '$1');
    const lines = code.split('\n');
    lines.forEach((line, index) => {
      if (/csv|CSV/i.test(line) && /\.split\s*\(/.test(code) && !/csv-parse|Papa\.parse|parseCSV/i.test(code)) {
        issues.push({ type: 'csv_parsing_risk', file, line: index + 1, severity: 'medium', message: 'CSV parsing uses split() instead of a CSV-aware parser' });
      }
    });
    return issues;
  },
  checkBackupRestore(content, file) {
    const issues = [];
    const code = content.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:\\])\/\/.*$/gm, '$1');
    const lines = code.split('\n');
    lines.forEach((line, index) => {
      if (/backup|restore/i.test(line) && !/verify|validate|integrity/i.test(code)) {
        issues.push({ type: 'backup_restore_risk', file, line: index + 1, severity: 'medium', message: 'Backup/restore without verification' });
      }
    });
    return issues;
  },
  checkMultiTabConflicts(content, file) {
    const issues = [];
    const code = content.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:\\])\/\/.*$/gm, '$1');
    const lines = code.split('\n');
    lines.forEach((line, index) => {
      if (/localStorage|IndexedDB/i.test(line) && !/storage\s+event|broadcast|lock/i.test(code)) {
        issues.push({ type: 'multi_tab_conflict_risk', file, line: index + 1, severity: 'medium', message: 'Storage usage without multi-tab conflict handling' });
      }
    });
    return issues;
  },
  checkStorageFailures(content, file) {
    const issues = [];
    const code = content.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:\\])\/\/.*$/gm, '$1');
    const lines = code.split('\n');
    lines.forEach((line, index) => {
      if (/\.setItem|\.put|\.add/i.test(line) && !/catch|try/.test(code)) {
        issues.push({ type: 'storage_failure_risk', file, line: index + 1, severity: 'high', message: 'Storage write without error handling' });
      }
    });
    return issues;
  },
  checkSchemaCompatibility(content, file) {
    const issues = [];
    const code = content.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:\\])\/\/.*$/gm, '$1');
    const lines = code.split('\n');
    lines.forEach((line, index) => {
      if (/migration|schema|version/i.test(line) && !/compat|fallback|default/i.test(code)) {
        issues.push({ type: 'schema_compat_risk', file, line: index + 1, severity: 'medium', message: 'Schema/migration without compatibility handling' });
      }
    });
    return issues;
  },
  async checkDataTests(projectRoot) {
    const issues = [];
    const { glob } = await import('glob');
    const { readFileSync } = await import('fs');
    
    const testFiles = await glob('**/*.test.js', { cwd: projectRoot, absolute: true });
    const dataTests = testFiles.filter(f => {
      try {
        const content = readFileSync(f, 'utf8');
        return /data.*integrity|backup.*restore|duplicate.*id/i.test(content);
      } catch { return false; }
    });

    if (dataTests.length === 0) {
      issues.push({
        type: 'missing_data_tests',
        file: 'tests/',
        line: 0,
        severity: 'critical',
        message: 'No data integrity test suites found'
      });
    }

    return issues;
  }
};