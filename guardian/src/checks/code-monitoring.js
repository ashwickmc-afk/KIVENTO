import { readFileSync, existsSync } from 'fs';
import { resolve } from 'path';
import { glob } from 'glob';
import simpleGit from 'simple-git';

export async function checkCodeMonitoring(config) {
  const evidence = [];
  const issues = [];
  
  // Check 1: Git repository
  const git = simpleGit(config.repoRoot);
  
  try {
    const status = await git.status();
    evidence.push(`Git status: ${status.files.length} changed files`);
  } catch (error) {
    issues.push(`Git error: ${error.message}`);
  }

  // Check 2: Source files to monitor
  const sourceFiles = await glob(config.sourceFiles.map(f => `**/${f}`).join(','), { cwd: config.repoRoot });
  evidence.push(`Monitoring ${sourceFiles.length} source file(s): ${sourceFiles.join(', ')}`);

  // Check 3: Recent commits (last 10)
  try {
    const log = await git.log({ maxCount: 10 });
    evidence.push(`Last ${log.total} commits analyzed`);
    
    // Check for commit message quality
    const badCommits = log.all.filter(c => 
      c.message.length < 10 || 
      /^(fix|update|change|wip|temp)/i.test(c.message.trim().split('\n')[0])
    );
    if (badCommits.length > 0) {
      issues.push(`${badCommits.length} commits with poor messages`);
    }
  } catch (error) {
    issues.push(`Git log error: ${error.message}`);
  }

  // Check 4: Branch status
  try {
    const branches = await git.branch();
    evidence.push(`Current branch: ${branches.current}`);
    evidence.push(`Total branches: ${Object.keys(branches.branches).length}`);
    
    // Check if behind remote
    const status = await git.status();
    if (status.behind > 0) {
      issues.push(`Branch is ${status.behind} commits behind remote`);
    }
  } catch (error) {
    issues.push(`Branch check error: ${error.message}`);
  }

  // Check 5: Linting configuration
  const lintConfigs = ['.eslintrc', '.eslintrc.js', '.eslintrc.json', 'eslint.config.js'];
  let hasLint = false;
  for (const lintConfig of lintConfigs) {
    if (existsSync(resolve(config.repoRoot, lintConfig))) {
      hasLint = true;
      evidence.push(`Lint config: ${lintConfig}`);
      break;
    }
  }
  
  if (!hasLint) {
    issues.push('No ESLint configuration found');
  }

  // Check 6: Prettier/format configuration
  const formatConfigs = ['.prettierrc', '.prettierrc.js', 'prettier.config.js', '.editorconfig'];
  let hasFormat = false;
  for (const fmtConfig of formatConfigs) {
    if (existsSync(resolve(config.repoRoot, fmtConfig))) {
      hasFormat = true;
      evidence.push(`Format config: ${fmtConfig}`);
      break;
    }
  }
  
  if (!hasFormat) {
    issues.push('No code formatting configuration found');
  }

  // Check 7: Check for TODO/FIXME comments in source
  let todoCount = 0;
  for (const sourceFile of sourceFiles) {
    try {
      const content = readFileSync(resolve(config.repoRoot, sourceFile), 'utf-8');
      const todos = content.match(/\/\/\s*(TODO|FIXME|HACK|XXX)/g);
      if (todos) {
        todoCount += todos.length;
        evidence.push(`${sourceFile}: ${todos.length} TODO/FIXME`);
      }
    } catch (e) {}
  }
  
  if (todoCount > 10) {
    issues.push(`High number of TODO/FIXME comments: ${todoCount}`);
  } else if (todoCount > 0) {
    evidence.push(`Total TODO/FIXME: ${todoCount}`);
  }

  const pass = issues.length === 0;
  const severity = issues.length > 3 ? 'critical' : issues.length > 1 ? 'high' : issues.length > 0 ? 'medium' : 'low';
  
  return {
    pass,
    severity: pass ? 'low' : severity,
    message: pass 
      ? 'Code monitoring completed - no issues detected' 
      : `[HEURISTIC] Found ${issues.length} code monitoring issue(s)`,
    evidence: [...evidence, ...issues],
    remediation: pass ? 'None required' : 'Improve commit messages, add linting/formatting, reduce TODOs',
    confirmed: true,
    heuristic: issues.length > 0
  };
}