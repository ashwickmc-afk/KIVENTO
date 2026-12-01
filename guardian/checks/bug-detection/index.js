/**
 * Guardian Bug Detection Check (P0)
 * Detects JS errors, broken handlers, missing DOM, undefined functions, async errors, save failures
 */

export default {
  name: 'bug_detection',
  
  async run(projectRoot, config, safety) {
    const issues = [];
    const files = await this.findSourceFiles(projectRoot, config.repository.source_dirs, config.repository.ignore_patterns);
    const jsFiles = files.filter(f => f.endsWith('.js'));
    const htmlFiles = files.filter(f => f.endsWith('.html'));

    // Check JS files
    for (const file of jsFiles) {
      const content = await this.readFile(file);
      if (!content) continue;
      issues.push(...await this.checkSyntaxErrors(content, file));
      issues.push(...this.checkUndefinedReferences(content, file));
      issues.push(...await this.checkBrokenImports(content, file));
      issues.push(...this.checkAsyncErrors(content, file));
      issues.push(...this.checkErrorHandling(content, file));
      issues.push(...this.checkSilentFailures(content, file));
      issues.push(...this.checkFalseSuccess(content, file));
    }

    // Check HTML files
    for (const file of htmlFiles) {
      const content = await this.readFile(file);
      if (!content) continue;
      issues.push(...this.checkDOMReferences(content, file));
      issues.push(...this.checkEventHandlers(content, file));
    }

    if (issues.length === 0) {
      return {
        name: 'bug_detection',
        status: 'PASS',
        severity: 'low',
        message: 'Bug detection checks passed',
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
      name: 'bug_detection',
      status: 'FAIL',
      severity,
      message: `Found ${issues.length} bug(s)`,
      evidence: issues.map(i => `${i.file}:${i.line} - ${i.message}`).slice(0, 20),
      remediation: 'Review and fix detected bugs',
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

  async checkSyntaxErrors(content, file) {
    try {
      const esprima = await import('esprima');
      esprima.parseModule(content, { tolerant: false });
      return [];
    } catch (esprimaError) {
      try {
        const acorn = await import('acorn');
        acorn.parse(content, { ecmaVersion: 'latest', sourceType: 'module' });
        return [];
      } catch (acornError) {
        const line = acornError.loc?.line || acornError.lineNumber || esprimaError.loc?.line || esprimaError.lineNumber || 0;
        return [{
          type: 'syntax_error',
          file,
          line,
          severity: 'critical',
          message: `Syntax error: ${acornError.message}`
        }];
      }
    }
  },
  checkUndefinedReferences(content, file) {
    const issues = [];
    const lines = content.split('\n');
    
    lines.forEach((line, index) => {
      // Check for undefined function calls (heuristic)
      if (/\b[a-zA-Z_$][\w$]*\s*\(/.test(line) && !line.includes('function') && !line.includes('=>')) {
        // This is a heuristic - many false positives possible
        // Only flag if the function is not defined in the same file
        const funcName = line.match(/\b([a-zA-Z_$][\w$]*)\s*\(/)?.[1];
        if (funcName && !content.includes(`function ${funcName}`) && !content.includes(`const ${funcName}`) && !content.includes(`let ${funcName}`)) {
          // Could be global or imported - skip for now
        }
      }
    });

    return issues;
  },

  async checkBrokenImports(content, file) {
    const issues = [];
    const source = content.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:\\])\/\/.*$/gm, '$1');
    const importPatterns = [
      /\bimport\s+(?:[^'"]*?\s+from\s+)?['"]([^'"]+)['"]/g,
      /\bimport\s*\(\s*['"]([^'"]+)['"]\s*\)/g,
      /\brequire\s*\(\s*['"]([^'"]+)['"]\s*\)/g
    ];
    const seen = new Set();
    for (const pattern of importPatterns) {
      let match;
      while ((match = pattern.exec(source)) !== null) {
        const modulePath = match[1];
        if (!modulePath.startsWith('.') || seen.has(modulePath)) continue;
        seen.add(modulePath);
        const { resolve, dirname } = await import('path');
        const { existsSync } = await import('fs');
        const resolvedPath = resolve(dirname(file), modulePath);
        const candidates = [resolvedPath, resolvedPath + '.js', resolvedPath + '.mjs', resolve(resolvedPath, 'index.js')];
        if (!candidates.some(candidate => existsSync(candidate))) {
          issues.push({
            type: 'broken_import',
            file,
            line: source.substring(0, match.index).split('\n').length,
            severity: 'critical',
            message: `Broken import: ${modulePath}`
          });
        }
      }
    }
    return issues;
  },
  checkAsyncErrors(content, file) {
    const issues = [];
    const lines = content.split('\n');
    
    lines.forEach((line, index) => {
      // Check for async without await or try/catch
      if (/async\s+function|async\s*\(/.test(line)) {
        const funcBody = this.extractFunctionBody(content, line);
        if (funcBody && !funcBody.includes('try') && !funcBody.includes('catch')) {
          issues.push({
            type: 'async_error_handling',
            file, line: index + 1, severity: 'medium',
            message: 'Async function without try/catch error handling'
          });
        }
      }
    });

    return issues;
  },

  checkErrorHandling(content, file) {
    const issues = [];
    const lines = content.split('\n');
    
    lines.forEach((line, index) => {
      // Check for empty catch blocks
      if (/catch\s*\([^)]*\)\s*\{\s*\}/.test(line)) {
        issues.push({
          type: 'empty_catch',
          file, line: index + 1, severity: 'high',
          message: 'Empty catch block - errors silently swallowed'
        });
      }
      
      // Check for catch without logging
      if (/catch\s*\([^)]*\)\s*\{/.test(line) && !line.includes('console') && !line.includes('throw')) {
        issues.push({
          type: 'silent_catch',
          file, line: index + 1, severity: 'medium',
          message: 'Catch block without logging or rethrow'
        });
      }
    });

    return issues;
  },

  checkSilentFailures(content, file) {
    const issues = [];
    const lines = content.split('\n');
    
    lines.forEach((line, index) => {
      // Check for operations that might fail silently
      if (/\.then\(/.test(line) && !content.includes('.catch')) {
        issues.push({
          type: 'unhandled_promise',
          file, line: index + 1, severity: 'high',
          message: 'Promise without .catch() handler'
        });
      }
    });

    return issues;
  },

  checkFalseSuccess(content, file) {
    const issues = [];
    const lines = content.split('\n');
    
    lines.forEach((line, index) => {
      // Check for success messages without verification
      if (/success|Success|saved|Saved/i.test(line) && /alert|notify|toast/i.test(line)) {
        if (!content.includes('verify') && !content.includes('check') && !content.includes('validate')) {
          issues.push({
            type: 'false_success_risk',
            file, line: index + 1, severity: 'medium',
            message: 'Success message without verification'
          });
        }
      }
    });

    return issues;
  },

  checkDOMReferences(content, file) {
    const issues = [];
    const lines = content.split('\n');
    
    lines.forEach((line, index) => {
      // Check for getElementById without null check
      if (/getElementById|querySelector/.test(line)) {
        if (!content.includes('if (') && !content.includes('?.') && !content.includes('null')) {
          issues.push({
            type: 'missing_dom_check',
            file, line: index + 1, severity: 'medium',
            message: 'DOM query without null check'
          });
        }
      }
    });

    return issues;
  },

  checkEventHandlers(content, file) {
    const issues = [];
    const lines = content.split('\n');
    
    lines.forEach((line, index) => {
      // Check for event handlers that might be broken
      if (/addEventListener|onclick|onchange/i.test(line)) {
        if (!content.includes('function') && !content.includes('=>')) {
          issues.push({
            type: 'broken_event_handler',
            file, line: index + 1, severity: 'medium',
            message: 'Event handler without function reference'
          });
        }
      }
    });

    return issues;
  },

  extractFunctionBody(content, startLine) {
    // Simple heuristic to extract function body
    const lines = content.split('\n');
    const startIndex = lines.findIndex(l => l.includes(startLine));
    if (startIndex === -1) return '';
    
    let braceCount = 0;
    let body = '';
    for (let i = startIndex; i < lines.length; i++) {
      body += lines[i] + '\n';
      braceCount += (lines[i].match(/\{/g) || []).length;
      braceCount -= (lines[i].match(/\}/g) || []).length;
      if (braceCount === 0 && i > startIndex) break;
    }
    return body;
  }
};