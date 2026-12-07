import { readFileSync, existsSync } from 'fs';
import { resolve } from 'path';

export async function checkBugDetection(config) {
  const evidence = [];
  const issues = [];
  
  const htmlPath = resolve(config.repoRoot, 'OrderDesk.html');
  if (!existsSync(htmlPath)) {
    return {
      pass: false,
      severity: 'critical',
      message: 'OrderDesk.html not found',
      evidence: ['Missing OrderDesk.html'],
      remediation: 'Ensure OrderDesk.html exists'
    };
  }
  
  const htmlContent = readFileSync(htmlPath, 'utf-8');
  evidence.push('Loaded OrderDesk.html for bug detection');

  // Check 1: Common JavaScript bug patterns
  const bugPatterns = [
    { pattern: /==\s*(null|undefined|"")/g, name: 'Loose equality with null/undefined/empty', severity: 'medium' },
    { pattern: /parseInt\([^)]+\)(?!\s*,\s*10)/g, name: 'parseInt without radix', severity: 'low' },
    { pattern: /for\s*\(\s*var\s+/g, name: 'var in for loop (closure issue)', severity: 'medium' },
    { pattern: /setTimeout\([^)]+,\s*0\s*\)/g, name: 'setTimeout with 0 delay (potential issue)', severity: 'low' },
    { pattern: /\[\s*['"]length['"]\s*\]/g, name: 'Bracket notation for length property', severity: 'low' },
    { pattern: /delete\s+[^.]+\.\w+/g, name: 'Delete object property (potential issue)', severity: 'low' },
    { pattern: /with\s*\(/g, name: 'With statement (deprecated)', severity: 'medium' },
  ];
  
  for (const check of bugPatterns) {
    const matches = htmlContent.match(check.pattern);
    if (matches) {
      issues.push(`${check.name}: ${matches.length} occurrence(s)`);
      evidence.push(`${check.name}: ${matches.slice(0, 3).join(', ')}`);
    }
  }

  // Check 2: DOM manipulation issues
  const domPatterns = [
    { pattern: /innerHTML\s*=\s*[^;]*\+/g, name: 'innerHTML with concatenation (XSS risk)', severity: 'high' },
    { pattern: /document\.write/g, name: 'document.write usage', severity: 'medium' },
    { pattern: /eval\(/g, name: 'eval() usage', severity: 'critical' },
    { pattern: /new Function\(/g, name: 'Function constructor', severity: 'high' },
  ];
  
  for (const check of domPatterns) {
    const matches = htmlContent.match(check.pattern);
    if (matches) {
      issues.push(`${check.name}: ${matches.length} occurrence(s)`);
      evidence.push(`${check.name}: ${matches.slice(0, 3).join(', ')}`);
    }
  }

  // Check 3: Event listener memory leaks
  const eventPatterns = [
    { pattern: /addEventListener\([^)]+\)(?![\s\S]*removeEventListener)/g, name: 'addEventListener without removeEventListener', severity: 'medium' },
    { pattern: /on\w+\s*=/g, name: 'Inline event handlers', severity: 'low' },
  ];
  
  for (const check of eventPatterns) {
    const matches = htmlContent.match(check.pattern);
    if (matches) {
      issues.push(`${check.name}: ${matches.length} occurrence(s)`);
      evidence.push(`${check.name}: ${matches.slice(0, 3).join(', ')}`);
    }
  }

  // Check 4: Async/await error handling
  const asyncPatterns = [
    { pattern: /await\s+[^;]+(?![\s\S]*catch)/g, name: 'await without try/catch', severity: 'medium' },
    { pattern: /\.then\([^)]*\)(?![\s\S]*\.catch)/g, name: 'Promise .then() without .catch()', severity: 'medium' },
  ];
  
  for (const check of asyncPatterns) {
    const matches = htmlContent.match(check.pattern);
    if (matches) {
      issues.push(`${check.name}: ${matches.length} occurrence(s)`);
      evidence.push(`${check.name}: ${matches.slice(0, 3).join(', ')}`);
    }
  }

  // Check 5: localStorage usage patterns
  const storagePatterns = [
    { pattern: /localStorage\.setItem\([^)]+JSON\.stringify/g, name: 'localStorage with JSON.stringify', severity: 'low' },
    { pattern: /localStorage\.getItem\([^)]+JSON\.parse/g, name: 'localStorage with JSON.parse', severity: 'low' },
    { pattern: /localStorage\.(getItem|setItem|removeItem)/g, name: 'localStorage access', severity: 'low' },
  ];
  
  for (const check of storagePatterns) {
    const matches = htmlContent.match(check.pattern);
    if (matches) {
      evidence.push(`${check.name}: ${matches.length} occurrence(s)`);
    }
  }

  // Check 6: Type coercion issues
  const coercionPatterns = [
    { pattern: /[^=!<>]=?\s*[^=!<>]=?\s*[^=!<>]=?/g, name: 'Chained assignment', severity: 'low' },
    { pattern: /!\s*[^=!<>]/g, name: 'Double negation or logical not on non-boolean', severity: 'low' },
  ];
  
  for (const check of coercionPatterns) {
    const matches = htmlContent.match(check.pattern);
    if (matches) {
      evidence.push(`${check.name}: ${matches.length} occurrence(s)`);
    }
  }

  // Check 7: Unreachable code patterns
  const unreachablePatterns = [
    { pattern: /return[^;]*;[\s\S]{0,50}(?=\s*[^}\s])/g, name: 'Code after return', severity: 'low' },
    { pattern: /throw\s+new\s+Error[^;]*;[\s\S]{0,50}(?=\s*[^}\s])/g, name: 'Code after throw', severity: 'low' },
  ];
  
  for (const check of unreachablePatterns) {
    const matches = htmlContent.match(check.pattern);
    if (matches) {
      issues.push(`${check.name}: ${matches.length} occurrence(s)`);
      evidence.push(`${check.name}: ${matches.slice(0, 3).join(', ')}`);
    }
  }

  // Check 8: Console.log in production code
  const consolePatterns = [
    { pattern: /console\.(log|warn|error|debug)\(/g, name: 'Console logging', severity: 'low' },
  ];
  
  for (const check of consolePatterns) {
    const matches = htmlContent.match(check.pattern);
    if (matches) {
      issues.push(`${check.name}: ${matches.length} occurrence(s) - consider removing for production`);
      evidence.push(`${check.name}: ${matches.slice(0, 3).join(', ')}`);
    }
  }

  const pass = issues.length === 0;
  const severity = issues.length > 5 ? 'critical' : issues.length > 2 ? 'high' : issues.length > 0 ? 'medium' : 'low';
  
  return {
    pass,
    severity: pass ? 'low' : severity,
    message: pass 
      ? 'Bug detection checks passed' 
      : `[HEURISTIC] Found ${issues.length} potential bug pattern(s)`,
    evidence: [...evidence, ...issues],
    remediation: pass ? 'None required' : 'Review and fix detected bug patterns',
    confirmed: true,
    heuristic: true
  };
}