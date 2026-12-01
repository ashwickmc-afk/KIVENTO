/**
 * Guardian Security Monitoring Check (P0)
 * XSS, injection, unsafe HTML/innerHTML, secrets, auth, deps, external scripts
 */

export default {
  name: 'security_monitoring',
  
  async run(projectRoot, config, safety) {
    const issues = [];
    const files = await this.findSourceFiles(projectRoot, config.repository.source_dirs, config.repository.ignore_patterns);
    const jsFiles = files.filter(f => f.endsWith('.js'));
    const htmlFiles = files.filter(f => f.endsWith('.html'));

    for (const file of jsFiles) {
      const content = await this.readFile(file);
      if (!content) continue;
      issues.push(...this.checkXSS(content, file));
      issues.push(...this.checkInjection(content, file));
      issues.push(...this.checkUnsafeInnerHTML(content, file));
      issues.push(...this.checkSecrets(content, file));
      issues.push(...this.checkAuthIssues(content, file));
      issues.push(...this.checkUnsafeStorage(content, file));
    }

    for (const file of htmlFiles) {
      const content = await this.readFile(file);
      if (!content) continue;
      issues.push(...this.checkExternalScripts(content, file));
      issues.push(...this.checkCSP(content, file));
    }

    // Check dependencies
    const depIssues = await this.checkDependencies(projectRoot);
    issues.push(...depIssues);

    if (issues.length === 0) {
      return {
        name: 'security_monitoring',
        status: 'PASS',
        severity: 'low',
        message: 'Security monitoring checks passed',
        evidence: [`Scanned ${jsFiles.length} JS and ${htmlFiles.length} HTML files`],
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
      name: 'security_monitoring',
      status: 'FAIL',
      severity,
      message: `Found ${issues.length} security issue(s)`,
      evidence: issues.map(i => `${i.file}:${i.line} - ${i.message}`).slice(0, 20),
      remediation: 'Review and fix security vulnerabilities',
      confirmed: true,
      heuristic: true
    };
  },

  async findSourceFiles(projectRoot, sourceDirs, ignorePatterns) {
    const files = [];
    const { glob } = await import('glob');
    for (const dir of sourceDirs) {
      for (const ext of ['js', 'html']) {
        const matches = await glob(`${dir}/**/*.${ext}`, { cwd: projectRoot, ignore: ignorePatterns, absolute: true });
        files.push(...matches);
      }
    }
    return [...new Set(files)];
  },

  async readFile(filepath) {
    const { readFileSync } = await import('fs');
    try { return readFileSync(filepath, 'utf8'); } catch { return null; }
  },

  checkXSS(content, file) {
    const issues = [];
    const lines = content.split('\n');
    
    lines.forEach((line, index) => {
      // Check for innerHTML with user data
      if (/\.innerHTML\s*=/.test(line)) {
        if (!content.includes('escape') && !content.includes('sanitize') && !content.includes('DOMPurify')) {
          issues.push({
            type: 'xss_innerhtml',
            file, line: index + 1, severity: 'high',
            message: 'innerHTML assignment without sanitization'
          });
        }
      }
      
      // Check for document.write with user data
      if (/document\.write\(/.test(line)) {
        issues.push({
          type: 'xss_document_write',
          file, line: index + 1, severity: 'high',
          message: 'document.write() with potential XSS'
        });
      }
      
      // Check for dangerouslySetInnerHTML (React)
      if (/dangerouslySetInnerHTML/.test(line)) {
        issues.push({
          type: 'xss_dangerous_innerhtml',
          file, line: index + 1, severity: 'high',
          message: 'dangerouslySetInnerHTML usage'
        });
      }
      
      // Check for eval with user input
      if (/\beval\(/.test(line) && !line.trim().startsWith('//')) {
        issues.push({
          type: 'xss_eval',
          file, line: index + 1, severity: 'critical',
          message: 'eval() usage - potential code injection'
        });
      }
      
      // Check for new Function with user input
      if (/new Function\(/.test(line)) {
        issues.push({
          type: 'xss_new_function',
          file, line: index + 1, severity: 'critical',
          message: 'new Function() usage - potential code injection'
        });
      }
    });

    return issues;
  },

  checkInjection(content, file) {
    const issues = [];
    const lines = content.split('\n');
    
    lines.forEach((line, index) => {
      // Check for SQL-like injection in string concatenation
      if (/\+.*\$\{|\+.*\$\./.test(line)) {
        // Template literals with concatenation - could be injection
        issues.push({
          type: 'injection_template',
          file, line: index + 1, severity: 'medium',
          message: 'Template literal concatenation - possible injection'
        });
      }
    });

    return issues;
  },

  checkUnsafeInnerHTML(content, file) {
    const issues = [];
    const lines = content.split('\n');
    
    lines.forEach((line, index) => {
      if (/\.innerHTML\s*=/.test(line)) {
        if (!/escape|sanitize|DOMPurify|trusted/i.test(line)) {
          issues.push({
            type: 'unsafe_innerhtml',
            file, line: index + 1, severity: 'high',
            message: 'Unsafe innerHTML assignment'
          });
        }
      }
    });

    return issues;
  },

  checkSecrets(content, file) {
    const issues = [];
    const lines = content.split('\n');
    
    const secretPatterns = [
      { pattern: /api[_-]?key\s*[:=]\s*['"][a-zA-Z0-9_\-]{20,}['"]/i, name: 'API key' },
      { pattern: /secret\s*[:=]\s*['"][a-zA-Z0-9_\-]{20,}['"]/i, name: 'Secret' },
      { pattern: /password\s*[:=]\s*['"][^'"]{8,}['"]/i, name: 'Password' },
      { pattern: /token\s*[:=]\s*['"][a-zA-Z0-9_\-]{20,}['"]/i, name: 'Token' },
      { pattern: /eyJ[a-zA-Z0-9_\-]+\.[a-zA-Z0-9_\-]+\.[a-zA-Z0-9_\-]+/, name: 'JWT token' },
      { pattern: /(mongodb|postgres|mysql|redis):\/\/[^\s'"]+/, name: 'Connection string' }
    ];

    lines.forEach((line, index) => {
      for (const { pattern, name } of secretPatterns) {
        if (pattern.test(line) && !line.trim().startsWith('//') && !line.includes('example') && !line.includes('placeholder')) {
          issues.push({
            type: 'secret_leakage',
            file, line: index + 1, severity: 'critical',
            message: `Potential ${name} in source code`
          });
        }
      }
    });

    return issues;
  },

  checkAuthIssues(content, file) {
    const issues = [];
    const lines = content.split('\n');
    
    lines.forEach((line, index) => {
      // Check for hardcoded auth bypass
      if (/admin|bypass|skip.*auth|no.*auth/i.test(line) && !line.trim().startsWith('//')) {
        issues.push({
          type: 'auth_bypass_risk',
          file, line: index + 1, severity: 'high',
          message: 'Potential authentication bypass'
        });
      }
    });

    return issues;
  },

  checkUnsafeStorage(content, file) {
    const issues = [];
    const lines = content.split('\n');
    
    lines.forEach((line, index) => {
      // Check for sensitive data in localStorage
      if (/localStorage\.setItem\(/.test(line)) {
        if (/password|token|secret|key|credit|card|ssn/i.test(line)) {
          issues.push({
            type: 'unsafe_localstorage',
            file, line: index + 1, severity: 'high',
            message: 'Sensitive data stored in localStorage'
          });
        }
      }
    });

    return issues;
  },

  checkExternalScripts(content, file) {
    const issues = [];
    const lines = content.split('\n');
    
    lines.forEach((line, index) => {
      // Check for external scripts in Local edition
      if (/<script[^>]+src=["']https?:/i.test(line)) {
        issues.push({
          type: 'external_script_local',
          file, line: index + 1, severity: 'high',
          message: 'External script in Local edition (should be self-contained)'
        });
      }
    });

    return issues;
  },

  checkCSP(content, file) {
    const issues = [];
    // Check for CSP meta tag
    if (!/Content-Security-Policy|csp/i.test(content)) {
      issues.push({
        type: 'missing_csp',
        file, line: 1, severity: 'medium',
        message: 'No Content Security Policy found'
      });
    }
    return issues;
  },

  async checkDependencies(projectRoot) {
    const issues = [];
    const { glob } = await import('glob');
    const { readFileSync, existsSync } = await import('fs');
    const { resolve, join } = await import('path');
    
    // Check package.json for known vulnerable patterns
    const packageFiles = await glob('**/package.json', { cwd: projectRoot, absolute: true });
    
    for (const file of packageFiles) {
      try {
        const content = readFileSync(file, 'utf8');
        const pkg = JSON.parse(content);
        
        // Check for dangerous permissions in package.json scripts
        if (pkg.scripts) {
          for (const [name, script] of Object.entries(pkg.scripts)) {
            if (/rm -rf|sudo|chmod 777|eval|exec/i.test(script)) {
              issues.push({
                type: 'dangerous_script',
                file, line: 0, severity: 'high',
                message: `Dangerous npm script: ${name}`
              });
            }
          }
        }
      } catch {}
    }

    return issues;
  }
};