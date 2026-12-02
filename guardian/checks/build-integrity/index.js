/**
 * Guardian Build & Deployment Integrity Check (P0)
 * Verifies standalone HTML build, detects missing files, stale builds, source/build mismatches
 */

export default {
  name: 'build_integrity',
  
  async run(projectRoot, config, safety) {
    const issues = [];
    const results = {
      standaloneBuild: { verified: false, issues: [] },
      missingFiles: [],
      staleBuild: false,
      sourceBuildMismatch: [],
      buildFailures: [],
      destructiveChecks: [],
      releaseArtifacts: { verified: false, issues: [] },
      cloudConfig: { verified: false, issues: [] }
    };

    // 1. Verify standalone HTML build
    const buildResult = await this.verifyStandaloneBuild(projectRoot);
    results.standaloneBuild = buildResult;
    issues.push(...buildResult.issues);

    // 2. Check for missing bundled files
    const missingFiles = await this.checkMissingBundledFiles(projectRoot);
    results.missingFiles = missingFiles;
    issues.push(...missingFiles);

    // 3. Detect stale builds
    const staleBuild = await this.checkStaleBuild(projectRoot);
    results.staleBuild = staleBuild;
    if (staleBuild) {
      issues.push({
        type: 'stale_build',
        file: 'build/',
        line: 0, severity: 'high',
        message: 'Build output appears stale (older than source)'
      });
    }

    // 4. Check source/build mismatches
    const mismatches = await this.checkSourceBuildMismatch(projectRoot, config);
    results.sourceBuildMismatch = mismatches;
    issues.push(...mismatches);

    // 5. Check for build failures
    const buildFailures = await this.checkBuildFailures(projectRoot);
    results.buildFailures = buildFailures;
    issues.push(...buildFailures);

    // 6. Check for destructive build checks
    const destructive = await this.checkDestructiveChecks(projectRoot);
    results.destructiveChecks = destructive;
    issues.push(...destructive);

    // 7. Validate release artifacts
    const artifacts = await this.validateReleaseArtifacts(projectRoot);
    results.releaseArtifacts = artifacts;
    issues.push(...artifacts.issues);

    // 8. Verify Cloud deployment config
    const cloudConfig = await this.verifyCloudConfig(projectRoot);
    results.cloudConfig = cloudConfig;
    issues.push(...cloudConfig.issues);

    const totalIssues = issues.length;
    
    if (totalIssues === 0) {
      return {
        name: 'build_integrity',
        status: 'PASS',
        severity: 'low',
        message: 'Build integrity checks passed',
        evidence: [
          `Standalone build: ${results.standaloneBuild.verified ? 'VERIFIED' : 'NOT VERIFIED'}`,
          `Release artifacts: ${results.releaseArtifacts.verified ? 'VERIFIED' : 'NOT VERIFIED'}`
        ],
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
      name: 'build_integrity',
      status: 'FAIL',
      severity,
      message: `Found ${totalIssues} build integrity issue(s)`,
      evidence: issues.map(i => `${i.file}:${i.line} - ${i.message}`).slice(0, 20),
      remediation: 'Fix build issues and verify standalone HTML output',
      confirmed: true,
      heuristic: true
    };
  },

  async verifyStandaloneBuild(projectRoot) {
    const issues = [];
    const { glob } = await import('glob');
    const { readFileSync, existsSync } = await import('fs');
    const { resolve, join } = await import('path');
    
    // Check for index.html in local edition
    const localIndexPath = resolve(projectRoot, 'apps/local/index.html');
    const cloudIndexPath = resolve(projectRoot, 'apps/cloud/index.html');
    
    let verified = false;
    let foundIndex = null;
    
    if (existsSync(localIndexPath)) {
      foundIndex = localIndexPath;
    } else if (existsSync(cloudIndexPath)) {
      foundIndex = cloudIndexPath;
    }
    
    if (foundIndex) {
      const content = readFileSync(foundIndex, 'utf8');
      
      // Check for self-contained (no external scripts for Local)
      if (foundIndex.includes('local')) {
        if (/<script[^>]+src=["']https?:/i.test(content)) {
          issues.push({
            type: 'external_script_in_local',
            file: foundIndex, line: 0, severity: 'high',
            message: 'Local edition index.html contains external scripts'
          });
        }
        
        // Check for inline scripts/styles (should be bundled)
        const inlineScripts = (content.match(/<script[^>]*>[^<]*<\/script>/gi) || []).length;
        const inlineStyles = (content.match(/<style[^>]*>[^<]*<\/style>/gi) || []).length;
        
        if (inlineScripts === 0 && inlineStyles === 0) {
          // Check if there are linked resources
          const linkedScripts = (content.match(/<script[^>]+src=/gi) || []).length;
          const linkedStyles = (content.match(/<link[^>]+rel=["']stylesheet/gi) || []).length;
          
          if (linkedScripts === 0 && linkedStyles === 0) {
            issues.push({
              type: 'no_resources_in_local',
              file: foundIndex, line: 0, severity: 'high',
              message: 'Local edition has no scripts or styles linked'
            });
          }
        }
      }
      
      verified = true;
    } else {
      issues.push({
        type: 'missing_index_html',
        file: 'apps/local/index.html', line: 0, severity: 'critical',
        message: 'No index.html found for Local or Cloud edition'
      });
    }

    return { verified, issues };
  },

  async checkMissingBundledFiles(projectRoot) {
    const issues = [];
    const { glob } = await import('glob');
    const { existsSync } = await import('fs');
    const { resolve } = await import('path');
    
    // Check for build output directories
    const buildDirs = ['dist', 'build', 'apps/local/dist', 'apps/cloud/dist'];
    
    for (const dir of buildDirs) {
      const fullPath = resolve(projectRoot, dir);
      if (existsSync(fullPath)) {
        // Check for index.html
        if (!existsSync(join(fullPath, 'index.html'))) {
          issues.push({
            type: 'missing_bundled_index',
            file: dir, line: 0, severity: 'high',
            message: `Build directory ${dir} missing index.html`
          });
        }
        
        // Check for JS/CSS bundles
        const files = await glob('**/*.{js,css}', { cwd: fullPath, absolute: true });
        if (files.length === 0) {
          issues.push({
            type: 'empty_build_dir',
            file: dir, line: 0, severity: 'high',
            message: `Build directory ${dir} has no JS/CSS bundles`
          });
        }
      }
    }

    return issues;
  },

  async checkStaleBuild(projectRoot) {
    const { glob } = await import('glob');
    const { statSync, existsSync } = await import('fs');
    const { resolve } = await import('path');
    
    // Compare source file timestamps with build file timestamps
    const sourceFiles = await glob('apps/**/*.{js,html,css}', { cwd: projectRoot, absolute: true });
    const buildDirs = ['dist', 'build', 'apps/local/dist', 'apps/cloud/dist'];
    
    let newestSource = 0;
    for (const file of sourceFiles) {
      try {
        const mtime = statSync(file).mtimeMs;
        if (mtime > newestSource) newestSource = mtime;
      } catch {}
    }

    for (const dir of buildDirs) {
      const fullPath = resolve(projectRoot, dir);
      if (existsSync(fullPath)) {
        const buildFiles = await glob('**/*', { cwd: fullPath, absolute: true, nodir: true });
        for (const file of buildFiles) {
          try {
            const mtime = statSync(file).mtimeMs;
            if (mtime < newestSource) {
              return true; // Build is older than source
            }
          } catch {}
        }
      }
    }
    
    return false;
  },

  async checkSourceBuildMismatch(projectRoot, config) {
    const issues = [];
    const { existsSync, readFileSync } = await import('fs');
    const { resolve } = await import('path');
    const repositoryConfig = config?.repository || {};
    const sourceDirs = repositoryConfig.source_dirs || ['apps/local', 'apps/cloud'];
    const buildDirs = repositoryConfig.build_dirs || ['dist', 'build'];
    for (const srcDir of sourceDirs) {
      const fullSrc = resolve(projectRoot, srcDir);
      if (!existsSync(fullSrc)) continue;
      const packagePath = resolve(fullSrc, 'package.json');
      let hasBuildScript = false;
      if (existsSync(packagePath)) {
        try {
          const pkg = JSON.parse(readFileSync(packagePath, 'utf8'));
          hasBuildScript = Boolean(pkg.scripts?.build);
        } catch {}
      }
      // Standalone/static source directories need no generated build output.
      if (!hasBuildScript) continue;
      const outputs = buildDirs.map(dir => resolve(fullSrc, dir));
      if (!outputs.some(path => existsSync(path))) {
        issues.push({
          type: 'missing_build_for_source',
          file: srcDir, line: 0, severity: 'medium',
          message: `Build script exists in ${srcDir}, but no configured build output was found`
        });
      }
    }
    return issues;
  },
  async checkBuildFailures(projectRoot) {
    const issues = [];
    const { glob } = await import('glob');
    const { readFileSync } = await import('fs');
    
    // Check for build scripts in package.json
    const packageFiles = await glob('**/package.json', { cwd: projectRoot, absolute: true, ignore: ['**/node_modules/**', '**/fixtures/**', '**/archive/**', '**/guardian-reports/**'] });
    
    for (const file of packageFiles) {
      try {
        const content = readFileSync(file, 'utf8');
        const pkg = JSON.parse(content);
        
        if (pkg.scripts && pkg.scripts.build) {
          // Check if build script exists but we have no build output
          const { existsSync } = await import('fs');
          const { resolve, dirname } = await import('path');
          const pkgDir = dirname(file);
          const distDir = resolve(pkgDir, 'dist');
          
          if (!existsSync(distDir)) {
            issues.push({
              type: 'build_script_no_output',
              file, line: 0, severity: 'medium',
              message: 'Build script defined but no dist/ directory found'
            });
          }
        }
      } catch {}
    }
    
    return issues;
  },

  async checkDestructiveChecks(projectRoot) {
    const issues = [];
    const { glob } = await import('glob');
    const { readFileSync } = await import('fs');
    
    // Check build scripts for destructive operations
    const packageFiles = await glob('**/package.json', { cwd: projectRoot, absolute: true, ignore: ['**/node_modules/**', '**/fixtures/**', '**/archive/**', '**/guardian-reports/**'] });
    
    for (const file of packageFiles) {
      try {
        const content = readFileSync(file, 'utf8');
        const pkg = JSON.parse(content);
        
        if (pkg.scripts) {
          for (const [name, script] of Object.entries(pkg.scripts)) {
            if (/rm -rf|\.git|--force|delete|remove/.test(script)) {
              issues.push({
                type: 'destructive_build_script',
                file, line: 0, severity: 'high',
                message: `Potentially destructive build script: ${name}`
              });
            }
          }
        }
      } catch {}
    }
    
    return issues;
  },

  async validateReleaseArtifacts(projectRoot) {
    const issues = [];
    const { glob } = await import('glob');
    const { existsSync, statSync } = await import('fs');
    const { resolve } = await import('path');
    
    let verified = false;
    
    // Check for release artifacts
    const releaseDirs = ['release', 'releases', 'dist', 'build'];
    
    for (const dir of releaseDirs) {
      const fullPath = resolve(projectRoot, dir);
      if (existsSync(fullPath)) {
        const files = await glob('**/*', { cwd: fullPath, absolute: true, nodir: true });
        
        // Check for zip/tar.gz artifacts
        const archives = files.filter(f => f.endsWith('.zip') || f.endsWith('.tar.gz'));
        
        if (archives.length > 0) {
          verified = true;
          for (const archive of archives) {
            try {
              const stats = statSync(archive);
              if (stats.size === 0) {
                issues.push({
                  type: 'empty_release_artifact',
                  file: archive, line: 0, severity: 'critical',
                  message: `Release artifact is empty: ${archive}`
                });
              }
            } catch {}
          }
        }
      }
    }
    
    return { verified, issues };
  },

  async verifyCloudConfig(projectRoot) {
    const issues = [];
    const { glob } = await import('glob');
    const { readFileSync, existsSync } = await import('fs');
    const { resolve } = await import('path');
    
    let verified = false;
    
    // Check Cloud edition config
    const cloudDir = resolve(projectRoot, 'apps/cloud');
    if (existsSync(cloudDir)) {
      verified = true;
      
      // Check for .env.example
      if (!existsSync(resolve(cloudDir, '.env.example'))) {
        issues.push({
          type: 'missing_env_example',
          file: 'apps/cloud/.env.example', line: 0, severity: 'medium',
          message: 'Cloud edition missing .env.example'
        });
      }
      
      // Check for Supabase migrations
      const migrationsDir = resolve(cloudDir, 'supabase/migrations');
      if (!existsSync(migrationsDir)) {
        issues.push({
          type: 'missing_supabase_migrations',
          file: 'apps/cloud/supabase/migrations', line: 0, severity: 'high',
          message: 'Cloud edition missing Supabase migrations'
        });
      }
      
      // Check package.json for required scripts
      const pkgPath = resolve(cloudDir, 'package.json');
      if (existsSync(pkgPath)) {
        try {
          const pkg = JSON.parse(readFileSync(pkgPath, 'utf8'));
          if (!pkg.scripts || !pkg.scripts.build) {
            issues.push({
              type: 'missing_build_script',
              file: pkgPath, line: 0, severity: 'medium',
              message: 'Cloud package.json missing build script'
            });
          }
          if (!pkg.scripts || !pkg.scripts.dev) {
            issues.push({
              type: 'missing_dev_script',
              file: pkgPath, line: 0, severity: 'low',
              message: 'Cloud package.json missing dev script'
            });
          }
        } catch {}
      }
    }
    
    return { verified, issues };
  }
};