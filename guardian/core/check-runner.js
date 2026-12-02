/**
 * Guardian Check Runner
 * Executes individual checks and ensures they never lie about results
 */

import { fileURLToPath, pathToFileURL } from 'url';
import { dirname, resolve, join, relative } from 'path';
import { readFileSync, writeFileSync, existsSync, readdirSync, statSync } from 'fs';
import { glob } from 'glob';
import chalk from 'chalk';
import esprima from 'esprima';
import * as acorn from 'acorn';
import { parse as parseCSV } from 'csv-parse/sync';
import Ajv from 'ajv';

export class CheckRunner {
  constructor(config, projectRoot, safety) {
    this.config = config;
    this.projectRoot = projectRoot;
    this.safety = safety;
    this.checkModules = new Map();
    this.moduleLoadErrors = new Map();
    this.moduleLoadPromise = this.loadCheckModules();
  }

  async loadCheckModules() {
    const checksDir = resolve(this.projectRoot, 'guardian/checks');
    if (!existsSync(checksDir)) return;

    const categories = readdirSync(checksDir, { withFileTypes: true })
      .filter(d => d.isDirectory())
      .map(d => d.name);

    for (const category of categories) {
      const modulePath = join(checksDir, category, 'index.js');
      if (existsSync(modulePath)) {
        try {
          const module = await import(pathToFileURL(modulePath).href);
          // Configuration uses underscores; check directories use hyphens. Normalize names to the config key.
          this.checkModules.set(category.replace(/-/g, '_'), module.default || module);
        } catch (err) {
          this.moduleLoadErrors.set(category.replace(/-/g, '_'), err);
          console.warn(chalk.yellow(`Warning: Could not load check module ${category}: ${err.message}`));
        }
      }
    }
  }

  async runCheck(checkName) {
    await this.moduleLoadPromise;
    const checkConfig = this.config.checks[checkName];
    if (!checkConfig) {
      throw new Error(`Unknown check: ${checkName}`);
    }

    const startTime = Date.now();
    const module = this.checkModules.get(checkName);
    
    if (!module) {
      const loadError = this.moduleLoadErrors.get(checkName);
      const severity = checkConfig.critical || checkConfig.tier === 'P0' ? 'critical' : 'high';
      if (loadError) {
        const failed = this.createResult(checkName, 'ERROR', severity,
          `Check module failed to load: ${loadError.message}`, [loadError.stack || loadError.message],
          'Fix the check module import/syntax error');
        return this.safety.enforceResult(failed);
      }
      return this.createResult(checkName, 'SKIPPED', severity,
        'Check module file is missing or not implemented', [], 'Implement the check module');
    }

    try {
      const result = await module.run(this.projectRoot, this.config, this.safety);
      result.duration = Date.now() - startTime;
      
      // Enforce safety rules on result
      this.safety.enforceResult(result);
      
      return result;
    } catch (error) {
      // Check crashed - this is NOT a pass
      const failed = this.createResult(checkName, 'ERROR', 'critical',
        `Check crashed: ${error.message}`, [error.stack],
        'Fix the check implementation', false, false);
      return this.safety.enforceResult(failed);
    }
  }

  createResult(name, status, severity, message, evidence, remediation, confirmed = false, heuristic = false) {
    return {
      name,
      status,
      severity,
      message,
      evidence,
      remediation,
      confirmed,
      heuristic,
      duration: 0,
      timestamp: new Date().toISOString()
    };
  }

  // Utility methods for checks
  
  async findFiles(patterns, ignorePatterns = []) {
    const files = [];
    for (const pattern of patterns) {
      const matches = await glob(pattern, {
        cwd: this.projectRoot,
        ignore: ignorePatterns,
        absolute: true
      });
      files.push(...matches);
    }
    return [...new Set(files)]; // deduplicate
  }

  readFile(filepath) {
    try {
      return readFileSync(filepath, 'utf8');
    } catch {
      return null;
    }
  }

  parseJS(filepath) {
    const content = this.readFile(filepath);
    if (!content) return null;
    
    try {
      const ast = esprima.parseModule(content, {
        loc: true,
        range: true,
        tolerant: false
      });
      return ast;
    } catch (err) {
      // Try acorn as fallback
      try {
        return acorn.parse(content, { 
          ecmaVersion: 'latest',
          sourceType: 'module',
          locations: true,
          ranges: true
        });
      } catch {
        return null;
      }
    }
  }

  parseJSON(filepath) {
    const content = this.readFile(filepath);
    if (!content) return null;
    
    try {
      return JSON.parse(content);
    } catch {
      return null;
    }
  }

  parseCSVFile(filepath) {
    const content = this.readFile(filepath);
    if (!content) return null;
    
    try {
      return parseCSV(content, { columns: true, skip_empty_lines: true });
    } catch {
      return null;
    }
  }

  validateSchema(data, schema) {
    const ajv = new Ajv({ allErrors: true, strict: false });
    const validate = ajv.compile(schema);
    const valid = validate(data);
    return { valid, errors: validate.errors };
  }

  // AST traversal helpers
  findNodes(ast, type) {
    const nodes = [];
    const visit = (node) => {
      if (!node || typeof node !== 'object') return;
      if (node.type === type) nodes.push(node);
      for (const key of Object.keys(node)) {
        if (key === 'loc' || key === 'range') continue;
        const child = node[key];
        if (Array.isArray(child)) {
          child.forEach(visit);
        } else if (child && typeof child === 'object') {
          visit(child);
        }
      }
    };
    visit(ast);
    return nodes;
  }

  getNodeLocation(node) {
    if (node.loc) {
      return {
        line: node.loc.start.line,
        column: node.loc.start.column,
        endLine: node.loc.end.line,
        endColumn: node.loc.end.column
      };
    }
    return null;
  }

  getCodeSnippet(filepath, line, context = 3) {
    const content = this.readFile(filepath);
    if (!content) return null;
    
    const lines = content.split('\n');
    const start = Math.max(0, line - context - 1);
    const end = Math.min(lines.length, line + context);
    
    return lines.slice(start, end).map((l, i) => {
      const num = start + i + 1;
      const marker = num === line ? '▶' : ' ';
      return `${marker} ${num.toString().padStart(4)}: ${l}`;
    }).join('\n');
  }
}