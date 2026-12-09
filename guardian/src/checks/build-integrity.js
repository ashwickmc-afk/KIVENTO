import { readFileSync, existsSync } from 'fs';
import { resolve } from 'path';

export async function checkBuildIntegrity(config) {
  const evidence = [];
  const issues = [];
  
  const htmlPath = resolve(config.repoRoot, ...config.sourceFiles);
  
  // Check 1: Main HTML file exists
  if (!existsSync(htmlPath)) {
    return {
      pass: false,
      severity: 'critical',
      message: 'OrderDesk.html not found in repo root',
      evidence: ['Missing OrderDesk.html'],
      remediation: 'Ensure OrderDesk.html is committed to repository root'
    };
  }
  
  evidence.push('OrderDesk.html exists in repo root');
  
  let htmlContent;
  try {
    htmlContent = readFileSync(htmlPath, 'utf-8');
  } catch (error) {
    return {
      pass: false,
      severity: 'critical',
      message: `Cannot read OrderDesk.html: ${error.message}`,
      evidence,
      remediation: 'Fix file permissions or encoding'
    };
  }

  // Check 2: HTML is valid (basic structure)
  const htmlStructureChecks = [
    { pattern: /<!doctype html>/i, name: 'DOCTYPE declaration' },
    { pattern: /<html[^>]*lang=/i, name: 'HTML lang attribute' },
    { pattern: /<head>/i, name: 'HEAD section' },
    { pattern: /<body>/i, name: 'BODY section' },
    { pattern: /<meta charset=/i, name: 'Charset declaration' },
    { pattern: /<title>/i, name: 'Title element' },
    { pattern: /<meta name="viewport"/i, name: 'Viewport meta' }
  ];
  
  for (const check of htmlStructureChecks) {
    if (check.pattern.test(htmlContent)) {
      evidence.push(`Found ${check.name}`);
    } else {
      issues.push(`Missing ${check.name}`);
    }
  }

  // Check 3: No syntax errors in embedded JS (basic check)
  const scriptContent = htmlContent.match(/<script[^>]*>([\s\S]*?)<\/script>/g);
  if (scriptContent) {
    evidence.push(`Found ${scriptContent.length} script block(s)`);
    
    // Check for common JS syntax issues
    for (const script of scriptContent) {
      const js = script.replace(/<script[^>]*>/, '').replace(/<\/script>/, '');
      
      // Check for unmatched braces
      const openBraces = (js.match(/{/g) || []).length;
      const closeBraces = (js.match(/}/g) || []).length;
      if (openBraces !== closeBraces) {
        issues.push(`Unmatched braces in script: ${openBraces} open, ${closeBraces} close`);
      }
      
      // Check for unmatched parentheses
      const openParens = (js.match(/\(/g) || []).length;
      const closeParens = (js.match(/\)/g) || []).length;
      if (openParens !== closeParens) {
        issues.push(`Unmatched parentheses in script: ${openParens} open, ${closeParens} close`);
      }
      
      // Check for common issues
      if (/\.\.\./.test(js) && !/rest|spread/.test(js)) {
        // Just note it's using spread/rest
      }
    }
  } else {
    issues.push('No script blocks found');
  }

  // Check 4: CSS validity (basic)
  const styleContent = htmlContent.match(/<style[^>]*>([\s\S]*?)<\/style>/g);
  if (styleContent) {
    evidence.push(`Found ${styleContent.length} style block(s)`);
  }

  // Check 5: File size reasonable
  const stats = await import('fs').then(fs => fs.promises.stat(htmlPath));
  const sizeKB = stats.size / 1024;
  evidence.push(`OrderDesk.html size: ${sizeKB.toFixed(1)} KB`);
  
  if (sizeKB > 500) {
    issues.push(`HTML file very large (${sizeKB.toFixed(1)} KB) - consider splitting`);
  } else if (sizeKB > 200) {
    issues.push(`HTML file large (${sizeKB.toFixed(1)} KB)`);
  }

  // Check 6: No external dependencies that could break
  const externalDeps = htmlContent.match(/src=["']https?:\/\/[^"']+["']/g);
  if (externalDeps) {
    evidence.push(`Found ${externalDeps.length} external resource(s)`);
    for (const dep of externalDeps) {
      if (dep.includes('unpkg.com') || dep.includes('cdn.jsdelivr.net')) {
        evidence.push(`CDN dependency: ${dep}`);
      }
    }
  }

  // Check 7: Version/timestamp in HTML
  const versionPatterns = [
    /version|v\d+\.\d+/i,
    /OrderDesk v/
  ];
  
  let hasVersion = false;
  for (const pattern of versionPatterns) {
    if (pattern.test(htmlContent)) {
      hasVersion = true;
      evidence.push('Found version identifier');
      break;
    }
  }
  
  if (!hasVersion) {
    issues.push('No version identifier found in HTML');
  }

  const pass = issues.length === 0;
  const severity = issues.length > 3 ? 'critical' : issues.length > 1 ? 'high' : issues.length > 0 ? 'medium' : 'low';
  
  return {
    pass,
    severity: pass ? 'low' : severity,
    message: pass 
      ? 'Build integrity checks passed' 
      : `[HEURISTIC] Found ${issues.length} build integrity issue(s)`,
    evidence: [...evidence, ...issues],
    remediation: pass ? 'None required' : 'Fix HTML structure, syntax, and build issues',
    confirmed: true,
    heuristic: issues.length > 0
  };
}