import { readFileSync } from 'fs';
import { resolve } from 'path';

export async function checkSecurityMonitoring(config) {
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

  // Check 1: No eval/Function constructor usage
  const dangerousPatterns = [
    /eval\(/,
    /new Function\(/,
    /setTimeout\(['"][^'"]*['"]/,
    /setInterval\(['"][^'"]*['"]/,
    /innerHTML\s*=\s*[^;]+user|user.*innerHTML/,
    /document\.write/
  ];
  
  for (const pattern of dangerousPatterns) {
    if (pattern.test(htmlContent)) {
      issues.push(`Dangerous pattern found: ${pattern.source}`);
      evidence.push(`Matched: ${pattern.source}`);
    }
  }

  // Check 2: CSP meta tag or security headers
  const cspPatterns = [
    /Content-Security-Policy|content-security-policy/,
    /meta.*http-equiv.*security/,
    /script-src|style-src|default-src/
  ];
  
  let hasCSP = false;
  for (const pattern of cspPatterns) {
    if (pattern.test(htmlContent)) {
      hasCSP = true;
      evidence.push('Found CSP/security headers');
      break;
    }
  }
  
  if (!hasCSP) {
    issues.push('No Content Security Policy found');
  }

  // Check 3: HTTPS enforcement for external resources
  const httpsPatterns = [
    /https:\/\/cdn|https:\/\/unpkg|https:\/\/cdnjs/,
    /src=["']https:\/\//
  ];
  
  let hasHTTPS = true;
  const httpResources = htmlContent.match(/src=["']http:\/\//g);
  if (httpResources && httpResources.length > 0) {
    hasHTTPS = false;
    issues.push(`Found ${httpResources.length} HTTP (non-HTTPS) external resources`);
    evidence.push(`HTTP resources: ${httpResources.slice(0, 5).join(', ')}`);
  } else {
    evidence.push('All external resources use HTTPS');
  }

  // Check 4: No hardcoded secrets/API keys
  const secretPatterns = [
    /api[_-]?key\s*[:=]\s*['"][^'"]+['"]/i,
    /secret\s*[:=]\s*['"][^'"]+['"]/i,
    /password\s*[:=]\s*['"][^'"]+['"]/i,
    /token\s*[:=]\s*['"][^'"]+['"]/i
  ];
  
  for (const pattern of secretPatterns) {
    if (pattern.test(htmlContent)) {
      issues.push(`Potential hardcoded secret found: ${pattern.source}`);
      evidence.push(`Matched secret pattern`);
    }
  }

  // Check 5: XSS prevention (proper escaping)
  const xssPatterns = [
    /textContent|innerText/,
    /escape|sanitize|encode/
  ];
  
  let hasXSSPrevention = false;
  for (const pattern of xssPatterns) {
    if (pattern.test(htmlContent)) {
      hasXSSPrevention = true;
      evidence.push('Found XSS prevention (textContent/encoding)');
      break;
    }
  }
  
  if (!hasXSSPrevention) {
    issues.push('No explicit XSS prevention (textContent/encoding) found');
  }

  // Check 6: No inline event handlers (onclick=)
  const inlineHandlers = htmlContent.match(/on\w+\s*=/g);
  if (inlineHandlers && inlineHandlers.length > 0) {
    issues.push(`Found ${inlineHandlers.length} inline event handlers (onclick, etc.)`);
    evidence.push(`Inline handlers: ${inlineHandlers.slice(0, 5).join(', ')}`);
  } else {
    evidence.push('No inline event handlers found');
  }

  // Check 7: LocalStorage access without validation
  const storageAccess = htmlContent.match(/localStorage\.(getItem|setItem|removeItem)/g);
  if (storageAccess && storageAccess.length > 0) {
    evidence.push(`Found ${storageAccess.length} localStorage accesses`);
  }

  const pass = issues.length === 0;
  const severity = issues.length > 3 ? 'critical' : issues.length > 1 ? 'high' : issues.length > 0 ? 'medium' : 'low';
  
  return {
    pass,
    severity: pass ? 'low' : severity,
    message: pass 
      ? 'Security monitoring checks passed' 
      : `[HEURISTIC] Found ${issues.length} security issue(s)`,
    evidence: [...evidence, ...issues],
    remediation: pass ? 'None required' : 'Fix security issues: add CSP, remove eval/inline handlers, validate storage',
    confirmed: true,
    heuristic: issues.length > 0
  };
}