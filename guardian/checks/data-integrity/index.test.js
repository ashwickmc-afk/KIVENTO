import test from 'node:test';
import assert from 'node:assert/strict';
import dataIntegrity from './index.js';

test('cache deletion is not treated as business data loss', () => {
  const serviceWorker = "caches.delete(key);";
  assert.deepEqual(dataIntegrity.checkDataLoss(serviceWorker, 'service-worker.js'), []);
});

test('order deletion without backup or confirmation is flagged', () => {
  const source = "function deleteOrder(orderId) { localStorage.removeItem(orderId); }";
  const findings = dataIntegrity.checkDataLoss(source, 'orders.js');
  assert.equal(findings.length, 1);
  assert.equal(findings[0].severity, 'high');
});

test('time and random ID generation is recognized as uniqueness strategy', () => {
  const source = "function generateId(){ return Date.now() + Math.random(); }";
  assert.deepEqual(dataIntegrity.checkDuplicateIDs(source, 'orders.js'), []);
});

test('constant ID generation is flagged', () => {
  const source = "function generateId(){ return 'fixed-id'; }";
  const findings = dataIntegrity.checkDuplicateIDs(source, 'orders.js');
  assert.equal(findings.length, 1);
});
