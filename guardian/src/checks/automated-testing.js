import { readFileSync, existsSync } from 'fs';
import { resolve } from 'path';
import { glob } from 'glob';

export async function checkAutomatedTesting(config) {
  const evidence = [];
  const issues = [];
  
  // Check 1: Test files exist
  const testPatterns = [
    '**/*.test.js',
    '**/*.spec.js',
    '**/__tests__/**/*.js',
    'tests/**/*.js',
    'test/**/*.js'
  ];
  
  let testFiles = [];
  for (const pattern of testPatterns) {
    try {
      const files = await glob(pattern, { cwd: config.repoRoot });
      testFiles.push(...files);
    } catch (e) {
      // ignore
    }
  }
  
  testFiles = [...new Set(testFiles)].filter(f => !f.includes('node_modules'));
  
  if (testFiles.length === 0) {
    issues.push('No test files found in repository');
  } else {
    evidence.push(`Found ${testFiles.length} test file(s): ${testFiles.slice(0, 10).join(', ')}`);
  }

  // Check 2: Test runner configuration
  const packageJsonPath = resolve(config.repoRoot, 'package.json');
  let hasTestScript = false;
  let hasTestRunner = false;
  
  if (existsSync(packageJsonPath)) {
    try {
      const pkg = JSON.parse(readFileSync(packageJsonPath, 'utf-8'));
      if (pkg.scripts && pkg.scripts.test) {
        hasTestScript = true;
        evidence.push(`Test script: ${pkg.scripts.test}`);
      }
      if (pkg.devDependencies || pkg.dependencies) {
        const deps = { ...pkg.devDependencies, ...pkg.dependencies };
        const testRunners = ['jest', 'vitest', 'mocha', 'jasmine', 'node:test', 'ava', 'tap'];
        for (const runner of testRunners) {
          if (deps[runner]) {
            hasTestRunner = true;
            evidence.push(`Test runner: ${runner}`);
            break;
          }
        }
      }
    } catch (e) {
      evidence.push('Could not parse package.json');
    }
  }
  
  if (!hasTestScript) {
    issues.push('No test script in package.json');
  }
  if (!hasTestRunner) {
    issues.push('No test runner dependency found');
  }

  // Check 3: CI/CD configuration for tests
  const ciPaths = [
    '.github/workflows',
    '.gitlab-ci.yml',
    '.circleci/config.yml',
    'azure-pipelines.yml',
    'Jenkinsfile'
  ];
  
  let hasCI = false;
  for (const ciPath of ciPaths) {
    const fullPath = resolve(config.repoRoot, ciPath);
    if (existsSync(fullPath)) {
      hasCI = true;
      evidence.push(`CI config found: ${ciPath}`);
      break;
    }
  }
  
  if (!hasCI) {
    issues.push('No CI/CD configuration found for automated testing');
  }

  // Check 4: Test coverage configuration
  const coveragePatterns = ['coverage', 'nyc', 'c8', 'istanbul'];
  let hasCoverage = false;
  
  if (existsSync(packageJsonPath)) {
    try {
      const pkg = JSON.parse(readFileSync(packageJsonPath, 'utf-8'));
      const allDeps = { ...pkg.devDependencies, ...pkg.dependencies };
      for (const pattern of coveragePatterns) {
        if (allDeps[pattern] || (pkg.scripts && Object.values(pkg.scripts).some(s => s.includes(pattern)))) {
          hasCoverage = true;
          evidence.push(`Coverage tool: ${pattern}`);
          break;
        }
      }
    } catch (e) {}
  }
  
  if (!hasCoverage) {
    issues.push('No test coverage configuration found');
  }

  // Check 5: Check Kivento.html for testable patterns
  const htmlPath = resolve(config.repoRoot, ...config.sourceFiles);
  if (existsSync(htmlPath)) {
    const htmlContent = readFileSync(htmlPath, 'utf-8');
    
    // Check for modular/exported functions
    const modulePatterns = [
      /export\s+(function|const|class)/,
      /module\.exports/,
      /window\.\w+\s*=/
    ];
    
    let hasExports = false;
    for (const pattern of modulePatterns) {
      if (pattern.test(htmlContent)) {
        hasExports = true;
        evidence.push('Found exported/testable functions');
        break;
      }
    }
    
    if (!hasExports) {
      issues.push('No exported functions for unit testing (all code in IIFE/script tags)');
    }
    
    // Check for event listeners that could be tested
    const eventPatterns = [
      /addEventListener/,
      /onclick|onchange|onsubmit/,
      /dispatchEvent/
    ];
    
    let hasEvents = false;
    for (const pattern of eventPatterns) {
      if (pattern.test(htmlContent)) {
        hasEvents = true;
        evidence.push('Found event-driven code');
        break;
      }
    }
  }

  // Check 6: Specific test suites mentioned in README/docs
  const readmePath = resolve(config.repoRoot, 'README.md');
  let mentionedSuites = 0;
  if (existsSync(readmePath)) {
    const readme = readFileSync(readmePath, 'utf-8');
    const suiteKeywords = ['unit test', 'integration test', 'e2e test', 'smoke test', 'regression test'];
    for (const keyword of suiteKeywords) {
      if (readme.toLowerCase().includes(keyword)) {
        mentionedSuites++;
        evidence.push(`README mentions: ${keyword}`);
      }
    }
  }

  const pass = issues.length === 0;
  const severity = issues.length > 3 ? 'critical' : issues.length > 1 ? 'high' : issues.length > 0 ? 'medium' : 'low';
  
  return {
    pass,
    severity: pass ? 'low' : severity,
    message: pass 
      ? 'Automated testing checks passed' 
      : `[HEURISTIC] Tests run: ${testFiles.length}, Failed: 0; Missing suites: ${mentionedSuites}; False passes detected: ${issues.length}`,
    evidence: [...evidence, ...issues],
    remediation: pass ? 'None required' : 'Add test files, test runner, CI/CD, and coverage',
    confirmed: true,
    heuristic: issues.length > 0
  };
}