/**
 * Guardian Financial Integrity Check (P0 - Critical for OrderDesk)
 * Validates all financial calculations, payments, balances, GST, Money Book
 */

export default {
  name: 'financial_integrity',
  
  async run(projectRoot, config, safety) {
    const issues = [];
    const files = await this.findSourceFiles(projectRoot, config.repository.source_dirs, config.repository.ignore_patterns);
    const jsFiles = files.filter(f => f.endsWith('.js'));

    for (const file of jsFiles) {
      const content = await this.readFile(file);
      if (!content) continue;

      // 1. Check for NaN/infinite/negative value handling
      issues.push(...this.checkInvalidValues(content, file));

      // 2. Check for payment duplication
      issues.push(...this.checkPaymentDuplication(content, file));

      // 3. Check for rounding errors
      issues.push(...this.checkRounding(content, file));

      // 4. Check for GST calculations
      issues.push(...this.checkGSTCalculations(content, file));

      // 5. Check for order total calculations
      issues.push(...this.checkOrderTotals(content, file));

      // 6. Check for profit calculations
      issues.push(...this.checkProfitCalculations(content, file));

      // 7. Check for Money Book consistency
      issues.push(...this.checkMoneyBook(content, file));

      // 8. Check for partial payment handling
      issues.push(...this.checkPartialPayments(content, file));

      // 9. Check for refund consistency
      issues.push(...this.checkRefunds(content, file));

      // 10. Check for orphaned entries
      issues.push(...this.checkOrphanedEntries(content, file));
    }

    // Check for missing financial test suites
    const testIssues = await this.checkFinancialTests(projectRoot);
    issues.push(...testIssues);

    if (issues.length === 0) {
      return {
        name: 'financial_integrity',
        status: 'PASS',
        severity: 'low',
        message: 'Financial integrity checks passed',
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
      name: 'financial_integrity',
      status: 'FAIL',
      severity,
      message: `Found ${issues.length} financial integrity issue(s)`,
      evidence: issues.map(i => `${i.file}:${i.line} - ${i.message}`).slice(0, 20),
      remediation: 'Review financial calculations and payment handling',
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

  checkInvalidValues(content, file) {
    const issues = [];
    const lines = content.split('\n');
    
    lines.forEach((line, index) => {
      // Check for missing NaN/Infinity validation on numeric operations
      if (/\bparseFloat\b|\bparseInt\b/.test(line) && !line.includes('isNaN') && !line.includes('isFinite')) {
        issues.push({
          type: 'invalid_value_handling',
          file, line: index + 1, severity: 'high',
          message: 'Numeric parsing without NaN/Infinity validation'
        });
      }
      
      // Check for division without zero check
      if (/\//.test(line) && !line.includes('if') && !line.includes('?')) {
        // Division by a positive numeric literal cannot divide by zero.
        const variableDenominator = /\w+\s*\/\s*(?!\d+(?:\.\d+)?\b)\w+/.test(line);
        if (variableDenominator && !/\*\s*0|\/\s*1\b/.test(line)) {
          // Only flag if it's a calculation, not a comment
          if (!line.trim().startsWith('//')) {
            issues.push({
              type: 'potential_division_by_zero',
              file, line: index + 1, severity: 'medium',
              message: 'Potential division by zero without guard'
            });
          }
        }
      }
    });

    return issues;
  },

  checkPaymentDuplication(content, file) {
    const issues = [];
    const lines = content.split('\n');
    
    lines.forEach((line, index) => {
      // Check for payment processing without idempotency
      if (/processPayment|addPayment|recordPayment/i.test(line)) {
        if (!content.includes('idempot') && !content.includes('duplicate') && !content.includes('alreadyPaid')) {
          issues.push({
            type: 'payment_duplication_risk',
            file, line: index + 1, severity: 'high',
            message: 'Payment processing without duplicate/idempotency check'
          });
        }
      }
    });

    return issues;
  },

  checkRounding(content, file) {
    const issues = [];
    const lines = content.split('\n');
    
    lines.forEach((line, index) => {
      // Check for floating point arithmetic without rounding
      if (/\*\s*0\.\d+|\+\s*0\.\d+/.test(line) && !line.includes('toFixed') && !line.includes('Math.round')) {
        issues.push({
          type: 'floating_point_risk',
          file, line: index + 1, severity: 'medium',
          message: 'Floating point arithmetic without explicit rounding'
        });
      }
    });

    return issues;
  },

  checkGSTCalculations(content, file) {
    const issues = [];
    const lines = content.split('\n');
    
    // Check if GST calculation exists but lacks CGST/SGST/IGST handling
    const hasGST = /gst|GST/i.test(content);
    if (hasGST) {
      if (!content.includes('CGST') && !content.includes('SGST') && !content.includes('IGST')) {
        issues.push({
          type: 'gst_incomplete',
          file, line: 1, severity: 'medium',
          message: 'GST calculation without CGST/SGST/IGST handling'
        });
      }
    }

    return issues;
  },

  checkOrderTotals(content, file) {
    const issues = [];
    const lines = content.split('\n');
    
    lines.forEach((line, index) => {
      // Check for order total calculation
      if (/orderTotal|totalOrder|calculateTotal/i.test(line)) {
        const hasAccumulator = /\btotal\s*\+=|\btotal\s*=\s*total\s*\+|\bfor\s*(?:\(|\s)/.test(content);
        if (!content.includes('reduce') && !content.includes('sum') && !content.includes('aggregate') && !hasAccumulator) {
          issues.push({
            type: 'order_total_risk',
            file, line: index + 1, severity: 'medium',
            message: 'Order total calculation without aggregation logic'
          });
        }
      }
    });

    return issues;
  },

  checkProfitCalculations(content, file) {
    const issues = [];
    // Check for negative profit handling
    const lines = content.split('\n');
    
    lines.forEach((line, index) => {
      if (/profit|margin/i.test(line) && /-/.test(line)) {
        // A negative profit can be a valid business loss; validate numeric inputs instead of clamping profit.
        const hasNumericInputValidation = content.includes('Number.isFinite') && /cost|sellingPrice/i.test(content);
        if (!content.includes('Math.max') && !content.includes('Math.abs') && !hasNumericInputValidation) {
          issues.push({
            type: 'profit_negative_risk',
            file, line: index + 1, severity: 'low',
            message: 'Profit calculation without negative value handling'
          });
        }
      }
    });

    return issues;
  },

  checkMoneyBook(content, file) {
    const issues = [];
    const lines = content.split('\n');
    
    lines.forEach((line, index) => {
      if (/moneyBook|MoneyBook/i.test(line)) {
        // Check for orphaned entry risk
        if (!content.includes('orphan') && !content.includes('cleanup') && !content.includes('delete')) {
          issues.push({
            type: 'money_book_cleanup_risk',
            file, line: index + 1, severity: 'medium',
            message: 'Money Book operations without cleanup/orphan handling'
          });
        }
      }
    });

    return issues;
  },

  checkPartialPayments(content, file) {
    const issues = [];
    const lines = content.split('\n');
    
    lines.forEach((line, index) => {
      if (/partial|Partial/i.test(line)) {
        if (!content.includes('paid') && !content.includes('due') && !content.includes('balance')) {
          issues.push({
            type: 'partial_payment_risk',
            file, line: index + 1, severity: 'medium',
            message: 'Partial payment handling without paid/due/balance tracking'
          });
        }
      }
    });

    return issues;
  },

  checkRefunds(content, file) {
    const issues = [];
    const lines = content.split('\n');
    
    lines.forEach((line, index) => {
      if (/refund|Refund/i.test(line)) {
        if (!content.includes('negative') && !content.includes('reverse') && !content.includes('subtract')) {
          issues.push({
            type: 'refund_risk',
            file, line: index + 1, severity: 'medium',
            message: 'Refund handling without reverse/subtract logic'
          });
        }
      }
    });

    return issues;
  },

  checkOrphanedEntries(content, file) {
    const issues = [];
    const lines = content.split('\n');
    
    lines.forEach((line, index) => {
      if (/deleteOrder|removeOrder|delete.*order/i.test(line)) {
        if (!content.includes('moneyBook') && !content.includes('MoneyBook') && !content.includes('payment')) {
          issues.push({
            type: 'orphaned_entry_risk',
            file, line: index + 1, severity: 'high',
            message: 'Order deletion without Money Book/payment cleanup'
          });
        }
      }
    });

    return issues;
  },

  async checkFinancialTests(projectRoot) {
    const issues = [];
    const { glob } = await import('glob');
    const { readFileSync, existsSync } = await import('fs');
    const { resolve, join } = await import('path');
    
    // Check for test files
    const testFiles = await glob('**/*.test.js', { cwd: projectRoot, absolute: true });
    const financialTests = testFiles.filter(f => {
      try {
        const content = readFileSync(f, 'utf8');
        return /financial|payment|order.*total|gst|money.*book/i.test(content);
      } catch { return false; }
    });

    if (financialTests.length === 0) {
      issues.push({
        type: 'missing_financial_tests',
        file: 'tests/',
        line: 0,
        severity: 'critical',
        message: 'No financial test suites found'
      });
    }

    return issues;
  }
};