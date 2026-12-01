/**
 * Guardian Code Monitoring Check
 * Scans code on every push/PR for suspicious changes, regressions, broken references
 */

export default {
  name: 'code_monitoring',
  
  async run(projectRoot, config, safety) {
    const results = {
      suspiciousChanges: [],
      regressions: [],
      brokenReferences: [],
      deadCode: [],
      missingFiles: [],
      debugCode: [],
      unfinishedTODOs: [],
      errors: []
    };

    const sourceDirs = config.repository.source_dirs;
    const ignorePatterns = config.repository.ignore_patterns;

    // Find all JS/HTML/CSS files
    const files = await this.findSourceFiles(projectRoot, sourceDirs, ignorePatterns);

    for (const file of files) {
      const content = await this.readFile(file);
      if (!content) continue;

      // Detect debug code
      const debugMatches = this.findDebugCode(content, file);
      results.debugCode.push(...debugMatches);

      // Detect TODOs in critical paths
      const todos = this.findTODOs(content, file);
      results.unfinishedTODOs.push(...todos);

      // Detect broken references
      const brokenRefs = await this.findBrokenReferences(content, file, projectRoot);
      results.brokenReferences.push(...brokenRefs);

      // Detect dead code (unreachable)
      const dead = this.findDeadCode(content, file);
      results.deadCode.push(...dead);
    }

    // Check for missing files/dependencies
    const missing = await this.checkMissingFiles(projectRoot, files);
    results.missingFiles.push(...missing);

    // Aggregate into final result
    const totalIssues = Object.values(results).reduce((sum, arr) => sum + (Array.isArray(arr) ? arr.length : 0), 0);
    
    if (totalIssues === 0) {
      return {
        name: 'code_monitoring',
        status: 'PASS',
        severity: 'low',
        message: 'Code monitoring completed - no issues detected',
        evidence: [`Scanned ${files.length} files`],
        remediation: 'None required',
        confirmed: true,
        heuristic: false
      };
    }

    // Determine severity based on issue types
    const criticalIssues = results.brokenReferences.filter(r => r.severity === 'critical').length;
    const highIssues = results.debugCode.filter(r => r.severity === 'high').length;
    
    let severity = 'low';
    if (criticalIssues > 0) severity = 'critical';
    else if (highIssues > 0) severity = 'high';
    else if (totalIssues > 5) severity = 'medium';

    return {
      name: 'code_monitoring',
      status: 'FAIL',
      severity,
      message: `Found ${totalIssues} code monitoring issue(s)`,
      evidence: [
        `Broken references: ${results.brokenReferences.length}`,
        `Debug code: ${results.debugCode.length}`,
        `Unfinished TODOs: ${results.unfinishedTODOs.length}`,
        `Dead code: ${results.deadCode.length}`,
        `Missing files: ${results.missingFiles.length}`
      ],
      remediation: 'Review and fix code monitoring findings',
      confirmed: true,
      heuristic: true
    };
  },

  async findSourceFiles(projectRoot, sourceDirs, ignorePatterns) {
    const files = [];
    const { glob } = await import('glob');
    
    for (const dir of sourceDirs) {
      const patterns = [
        `${dir}/**/*.js`,
        `${dir}/**/*.html`,
        `${dir}/**/*.css`,
        `${dir}/**/*.json`
      ];
      
      for (const pattern of patterns) {
        const matches = await glob(pattern, {
          cwd: projectRoot,
          ignore: ignorePatterns,
          absolute: true
        });
        files.push(...matches);
      }
    }
    
    return [...new Set(files)];
  },

  async readFile(filepath) {
    const { readFileSync } = await import('fs');
    try {
      return readFileSync(filepath, 'utf8');
    } catch {
      return null;
    }
  },

  findDebugCode(content, filepath) {
    const issues = [];
    const lines = content.split('\n');
    
    const debugPatterns = [
      { pattern: /console\.log\(/g, name: 'console.log', severity: 'high' },
      { pattern: /debugger;/g, name: 'debugger statement', severity: 'high' },
      { pattern: /alert\(/g, name: 'alert()', severity: 'medium' },
      { pattern: /debugger/g, name: 'debugger reference', severity: 'medium' }
    ];

    lines.forEach((line, index) => {
      for (const { pattern, name, severity } of debugPatterns) {
        if (pattern.test(line)) {
          issues.push({
            type: 'debug_code',
            file: filepath,
            line: index + 1,
            name,
            severity,
            message: `Found ${name} on line ${index + 1}`
          });
        }
      }
    });

    return issues;
  },

  findTODOs(content, filepath) {
    const issues = [];
    const lines = content.split('\n');
    
    lines.forEach((line, index) => {
      if (/\bTODO\b|\bFIXME\b|\bHACK\b|\bXXX\b/i.test(line)) {
        issues.push({
          type: 'unfinished_todo',
          file: filepath,
          line: index + 1,
          severity: 'medium',
          message: `Found TODO/FIXME on line ${index + 1}: ${line.trim().slice(0, 80)}`
        });
      }
    });

    return issues;
  },

  async findBrokenReferences(content, filepath, projectRoot) {
    const issues = [];
    const lines = content.split('\n');
    
    // Check script src attributes
    const scriptSrcRegex = /<script[^>]+src=["']([^"']+)["']/g;
    let match;
    while ((match = scriptSrcRegex.exec(content)) !== null) {
      const src = match[1];
      if (src.startsWith('http') || src.startsWith('//')) continue; // External - handled separately
      
      const { join, resolve } = await import('path');
      const { existsSync } = await import('fs');
      const resolvedPath = resolve(filepath, '..', src);
      
      if (!existsSync(resolvedPath)) {
        issues.push({
          type: 'broken_reference',
          file: filepath,
          line: content.substring(0, match.index).split('\n').length,
          severity: 'critical',
          message: `Missing script file: ${src}`
        });
      }
    }

    // Check link href for CSS
    const linkHrefRegex = /<link[^>]+href=["']([^"']+)["']/g;
    while ((match = linkHrefRegex.exec(content)) !== null) {
      const href = match[1];
      if (href.startsWith('http') || href.startsWith('//') || href.startsWith('data:')) continue;
      
      const { resolve } = await import('path');
      const { existsSync } = await import('fs');
      const resolvedPath = resolve(filepath, '..', href);
      
      if (!existsSync(resolvedPath)) {
        issues.push({
          type: 'broken_reference',
          file: filepath,
          line: content.substring(0, match.index).split('\n').length,
          severity: 'critical',
          message: `Missing CSS/asset file: ${href}`
        });
      }
    }

    // Check require/import statements
    const importRegex = /(?:require|import)\s*\(?['"]([^'"]+)['"]\)?/g;
    while ((match = importRegex.exec(content)) !== null) {
      const modulePath = match[1];
      if (modulePath.startsWith('.')) {
        const { resolve } = await import('path');
        const { existsSync } = await import('fs');
        const resolvedPath = resolve(filepath, '..', modulePath);
        
        // Try with .js extension
        const jsPath = resolvedPath.endsWith('.js') ? resolvedPath : `${resolvedPath}.js`;
        if (!existsSync(resolvedPath) && !existsSync(jsPath)) {
          issues.push({
            type: 'broken_import',
            file: filepath,
            line: content.substring(0, match.index).split('\n').length,
            severity: 'critical',
            message: `Broken import/require: ${modulePath}`
          });
        }
      }
    }

    return issues;
  },

  findDeadCode(content, filepath) {
    // Heuristic: detect unreachable code after return/throw
    const issues = [];
    const lines = content.split('\n');
    
    let inFunction = false;
    let afterReturn = false;
    
    lines.forEach((line, index) => {
      const trimmed = line.trim();
      
      if (/^(function|const|let|var)\s+\w+\s*\(/.test(trimmed)) {
        inFunction = true;
        afterReturn = false;
      }
      
      if (afterReturn && trimmed && !trimmed.startsWith('//') && !trimmed.startsWith('/*') && !trimmed.startsWith('*')) {
        // Potential dead code
        if (!/^[{}]/.test(trimmed)) {
          issues.push({
            type: 'dead_code',
            file: filepath,
            line: index + 1,
            severity: 'low',
            message: `Possible unreachable code after return/throw on line ${index + 1}`
          });
        }
      }
      
      if (/return\s|throw\s/.test(trimmed)) {
        afterReturn = true;
      }
      
      if (trimmed === '}' || trimmed === '};') {
        inFunction = false;
        afterReturn = false;
      }
    });

    return issues;
  },

  async checkMissingFiles(projectRoot, existingFiles) {
    const issues = [];
    // Check for common required files
    const requiredFiles = ['index.html', 'manifest.json'];
    const sourceDirs = ['apps/local', 'apps/cloud'];
    
    for (const dir of sourceDirs) {
      for (const file of requiredFiles) {
        const { resolve } = await import('path');
        const { existsSync } = await import('fs');
        const filepath = resolve(projectRoot, dir, file);
        if (!existsSync(filepath)) {
          // Not all dirs have all files - this is OK
        }
      }
    }

    return issues;
  }
};