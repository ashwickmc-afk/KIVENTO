import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import financialIntegrity from './index.js';

const fixtureRoot = existsSync(join(process.cwd(), 'guardian', 'fixtures')) ? join(process.cwd(), 'guardian', 'fixtures') : join(process.cwd(), 'fixtures');

function scanFinancialFixture(content, file) {
  return [
    ...financialIntegrity.checkInvalidValues(content, file),
    ...financialIntegrity.checkPaymentDuplication(content, file),
    ...financialIntegrity.checkRounding(content, file),
    ...financialIntegrity.checkGSTCalculations(content, file),
    ...financialIntegrity.checkOrderTotals(content, file),
    ...financialIntegrity.checkProfitCalculations(content, file),
    ...financialIntegrity.checkMoneyBook(content, file),
    ...financialIntegrity.checkPartialPayments(content, file),
    ...financialIntegrity.checkRefunds(content, file),
    ...financialIntegrity.checkOrphanedEntries(content, file)
  ];
}

test('financial scanner detects intentionally broken financial fixture', () => {
  const file = join(fixtureRoot, 'broken', 'financial_calculation_error.js');
  const content = readFileSync(file, 'utf8');
  assert.ok(scanFinancialFixture(content, file).length > 0);
});

test('financial scanner does not flag good financial fixture', () => {
  const file = join(fixtureRoot, 'good', 'proper_financial.js');
  const content = readFileSync(file, 'utf8');
  assert.deepEqual(scanFinancialFixture(content, file), []);
});

test('GST scanner ignores unrelated service-worker code', () => {
  const unrelated = "self.addEventListener('install', event => event.waitUntil(cache.addAll([])));";
  assert.deepEqual(financialIntegrity.checkGSTCalculations(unrelated, 'service-worker.js'), []);
});
