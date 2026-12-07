import { readFileSync } from 'fs';
import { resolve } from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = resolve(__filename, '..');

export async function loadConfig(configPath) {
  const repoRoot = resolve(__dirname, '..', '..');
  const defaultConfig = {
    repoRoot,
    sourceFiles: ['OrderDesk.html'],
    checks: {
      financialIntegrity: true,
      dataIntegrity: true,
      securityMonitoring: true,
      buildIntegrity: true,
      automatedTesting: true,
      codeMonitoring: true,
      bugDetection: true
    },
    severityThreshold: 'high',
    outputDir: 'guardian-reports'
  };

  if (!configPath) {
    return defaultConfig;
  }

  try {
    const configContent = readFileSync(resolve(configPath), 'utf-8');
    const userConfig = JSON.parse(configContent);
    return { ...defaultConfig, ...userConfig };
  } catch (error) {
    console.warn(`Could not load config from ${configPath}:`, error.message);
    return defaultConfig;
  }
}