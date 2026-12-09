import { readFileSync } from 'fs';
import { resolve } from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = resolve(__filename, '..');

function deepMerge(target, source) {
  const result = { ...target };
  for (const key of Object.keys(source)) {
    if (source[key] && typeof source[key] === 'object' && !Array.isArray(source[key]) &&
        target[key] && typeof target[key] === 'object' && !Array.isArray(target[key])) {
      result[key] = deepMerge(target[key], source[key]);
    } else {
      result[key] = source[key];
    }
  }
  return result;
}

export async function loadConfig(configPath) {
  const repoRoot = resolve(__dirname, '..', '..');
  const defaultConfig = {
    repoRoot,
    sourceFiles: ['Kivento.html'],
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
    return deepMerge(defaultConfig, userConfig);
  } catch (error) {
    console.warn(`Could not load config from ${configPath}:`, error.message);
    return defaultConfig;
  }
}