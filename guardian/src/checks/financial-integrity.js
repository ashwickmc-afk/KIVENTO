import { readFileSync } from 'fs';
import { resolve } from 'path';

export async function checkFinancialIntegrity(config) {
  const evidence = [];
  const issues = [];
  
  // Load the main Kivento HTML
  const htmlPath = resolve(config.repoRoot, ...config.sourceFiles);
  let htmlContent;
  
  try {
    htmlContent = readFileSync(htmlPath, 'utf-8');
    evidence.push(`Loaded ${htmlPath}`);
  } catch (error) {
    return {
      pass: false,
      severity: 'critical',
      message: `Cannot load OrderDesk.html: ${error.message}`,
      evidence,
      remediation: 'Ensure OrderDesk.html exists in repo root'
    };
  }

  // Check 1: Order total calculation logic
  const orderTotalPatterns = [
    /orderTotal\s*=\s*[^;]+reduce\s*\(\s*\([^)]+\)\s*=>\s*[^)]+\+\s*[^)]*qty\s*\*\s*[^)]*price/,
    /calculateOrderTotal|computeTotal|sum.*qty.*price/
  ];
  
  let hasOrderCalculation = false;
  for (const pattern of orderTotalPatterns) {
    if (pattern.test(htmlContent)) {
      hasOrderCalculation = true;
      evidence.push('Found order total calculation logic');
      break;
    }
  }
  
  if (!hasOrderCalculation) {
    issues.push('No order total calculation logic found (qty * price summation)');
  }

  // Check 2: Payment reconciliation (payment updates order balance)
  const paymentReconciliationPatterns = [
    /payment.*balance|balance.*payment/,
    /paidAmount|dueAmount|outstanding/,
    /reconcile|updateBalance|adjustBalance/
  ];
  
  let hasPaymentReconciliation = false;
  for (const pattern of paymentReconciliationPatterns) {
    if (pattern.test(htmlContent)) {
      hasPaymentReconciliation = true;
      evidence.push('Found payment/balance reconciliation logic');
      break;
    }
  }
  
  if (!hasPaymentReconciliation) {
    issues.push('No payment-to-balance reconciliation logic found');
  }

  // Check 3: Money Book duplicate prevention (order payments not manually entered)
  const duplicatePreventionPatterns = [
    /do not enter.*manually|don't enter.*manually|duplicate.*income|prevent.*duplicate/,
    /automatic.*payment|payment.*automatic|linked.*income/
  ];
  
  let hasDuplicatePrevention = false;
  for (const pattern of duplicatePreventionPatterns) {
    if (pattern.test(htmlContent)) {
      hasDuplicatePrevention = true;
      evidence.push('Found duplicate income prevention warning/logic');
      break;
    }
  }
  
  if (!hasDuplicatePrevention) {
    issues.push('No duplicate income prevention mechanism found');
  }

  // Check 4: GST calculation (inclusive/exclusive, CGST/SGST/IGST)
  const gstPatterns = [
    /gst.*inclusive|inclusive.*gst/i,
    /cgst.*sgst|igst|gst.*breakdown/i,
    /calculateGST|gstCalculate|gstAmount/
  ];
  
  let hasGSTCalculation = false;
  for (const pattern of gstPatterns) {
    if (pattern.test(htmlContent)) {
      hasGSTCalculation = true;
      evidence.push('Found GST calculation logic');
      break;
    }
  }
  
  if (!hasGSTCalculation) {
    issues.push('No GST calculation logic found');
  }

  // Check 5: Profit calculator (batch cost, unit cost, margin, break-even)
  const profitPatterns = [
    /profit.*calculator|calculator.*profit/i,
    /batch.*cost|unit.*cost|break.even|margin|target.*price/i
  ];
  
  let hasProfitCalculator = false;
  for (const pattern of profitPatterns) {
    if (pattern.test(htmlContent)) {
      hasProfitCalculator = true;
      evidence.push('Found profit calculator logic');
      break;
    }
  }
  
  if (!hasProfitCalculator) {
    issues.push('No profit calculator logic found');
  }

  // Check 6: Floating point precision handling
  const precisionPatterns = [
    /toFixed|Math\.round|parseFloat|Number\(/,
    /0\.01|step.*0\.01|cents|paisa/
  ];
  
  let hasPrecisionHandling = false;
  for (const pattern of precisionPatterns) {
    if (pattern.test(htmlContent)) {
      hasPrecisionHandling = true;
      evidence.push('Found floating point precision handling');
      break;
    }
  }
  
  if (!hasPrecisionHandling) {
    issues.push('No explicit floating point precision handling for currency');
  }

  // Check 7: LocalStorage data persistence structure
  const storagePatterns = [
    /localStorage|indexedDB/,
    /save.*data|load.*data|persist/
  ];
  
  let hasStorage = false;
  for (const pattern of storagePatterns) {
    if (pattern.test(htmlContent)) {
      hasStorage = true;
      evidence.push('Found data persistence mechanism');
      break;
    }
  }
  
  if (!hasStorage) {
    issues.push('No data persistence mechanism found');
  }

  const pass = issues.length === 0;
  const severity = issues.length > 3 ? 'critical' : issues.length > 1 ? 'high' : issues.length > 0 ? 'medium' : 'low';
  
  return {
    pass,
    severity: pass ? 'low' : severity,
    message: pass 
      ? 'Financial integrity checks passed' 
      : `[HEURISTIC] Found ${issues.length} financial integrity issue(s)`,
    evidence: [...evidence, ...issues],
    remediation: pass ? 'None required' : 'Fix financial calculation and data integrity issues',
    confirmed: true,
    heuristic: issues.length > 0
  };
}