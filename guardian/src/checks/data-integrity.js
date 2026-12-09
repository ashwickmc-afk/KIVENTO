import { readFileSync } from 'fs';
import { resolve } from 'path';

export async function checkDataIntegrity(config) {
  const evidence = [];
  const issues = [];
  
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

  // Check 1: Unique ID generation for orders, payments, customers, money entries
  const idPatterns = [
    /crypto\.randomUUID|uuid|generateId|uniqueId/,
    /Date\.now\(\)|timestamp|Date\.now/
  ];
  
  let hasIdGeneration = false;
  for (const pattern of idPatterns) {
    if (pattern.test(htmlContent)) {
      hasIdGeneration = true;
      evidence.push('Found ID generation mechanism');
      break;
    }
  }
  
  if (!hasIdGeneration) {
    issues.push('No unique ID generation mechanism found for records');
  }

  // Check 2: Data validation on input
  const validationPatterns = [
    /validate|required|min|max|pattern|checkValidity/,
    /\.value.*trim|trim\(\)/,
    /parseInt|parseFloat|Number\(/ 
  ];
  
  let hasValidation = false;
  for (const pattern of validationPatterns) {
    if (pattern.test(htmlContent)) {
      hasValidation = true;
      evidence.push('Found input validation');
      break;
    }
  }
  
  if (!hasValidation) {
    issues.push('No explicit input validation found');
  }

  // Check 3: Edit/delete operations with confirmation
  const editDeletePatterns = [
    /confirm\(|are you sure|delete.*confirm/,
    /edit.*mode|editing.*id|saveEdit|cancelEdit/
  ];
  
  let hasEditDelete = false;
  for (const pattern of editDeletePatterns) {
    if (pattern.test(htmlContent)) {
      hasEditDelete = true;
      evidence.push('Found edit/delete confirmation');
      break;
    }
  }
  
  if (!hasEditDelete) {
    issues.push('No edit/delete confirmation mechanism found');
  }

  // Check 4: Backup/restore functionality
  const backupPatterns = [
    /backup|export.*json|download.*json/,
    /restore|import.*json|upload.*json/
  ];
  
  let hasBackupRestore = false;
  for (const pattern of backupPatterns) {
    if (pattern.test(htmlContent)) {
      hasBackupRestore = true;
      evidence.push('Found backup/restore functionality');
      break;
    }
  }
  
  if (!hasBackupRestore) {
    issues.push('No backup/restore functionality found');
  }

  // Check 5: CSV export for orders, money entries
  const csvPatterns = [
    /export.*csv|csv.*export|toCSV|csv.*download/,
    /text\/csv|application\/csv/
  ];
  
  let hasCSVExport = false;
  for (const pattern of csvPatterns) {
    if (pattern.test(htmlContent)) {
      hasCSVExport = true;
      evidence.push('Found CSV export functionality');
      break;
    }
  }
  
  if (!hasCSVExport) {
    issues.push('No CSV export functionality found');
  }

  // Check 6: Data migration/version handling
  const migrationPatterns = [
    /version|migrate|schema|upgrade/,
    /localStorage.*version|dataVersion/
  ];
  
  let hasMigration = false;
  for (const pattern of migrationPatterns) {
    if (pattern.test(htmlContent)) {
      hasMigration = true;
      evidence.push('Found data version/migration handling');
      break;
    }
  }
  
  if (!hasMigration) {
    issues.push('No data version or migration handling found');
  }

  const pass = issues.length === 0;
  const severity = issues.length > 3 ? 'critical' : issues.length > 1 ? 'high' : issues.length > 0 ? 'medium' : 'low';
  
  return {
    pass,
    severity: pass ? 'low' : severity,
    message: pass 
      ? 'Data integrity checks passed' 
      : `[HEURISTIC] Found ${issues.length} data integrity issue(s)`,
    evidence: [...evidence, ...issues],
    remediation: pass ? 'None required' : 'Add data validation, unique IDs, backup/restore, and version handling',
    confirmed: true,
    heuristic: issues.length > 0
  };
}