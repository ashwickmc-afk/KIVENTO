const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const root = path.resolve(__dirname, '../../../');
const localSW = fs.readFileSync(path.join(root, 'apps/local/service-worker.js'), 'utf8');
const cloudSW = fs.readFileSync(path.join(root, 'apps/cloud/service-worker.js'), 'utf8');

test('Local service worker cleanup only deletes Local app caches', () => {
  assert.match(localSW, /orderdesk-local-v0\.7\.2/);
  assert.match(localSW, /key\.startsWith\('orderdesk-local-'\)/);
  assert.match(localSW, /key !== CACHE/);
});

test('Cloud service worker cleanup only deletes Cloud app caches', () => {
  assert.match(cloudSW, /orderdesk-cloud-v0\.7\.2/);
  assert.match(cloudSW, /key\.startsWith\('orderdesk-cloud-'\)/);
  assert.match(cloudSW, /key !== CACHE/);
});

test('Cloud UI escapes recent order item text and excludes cancelled orders from repeat customer metric', () => {
  const cloudHTML = fs.readFileSync(path.join(root, 'apps/cloud/index.html'), 'utf8');
  assert.match(cloudHTML, /<td>\$\{esc\(o\.item\)\} <span class="subcell">× \$\{o\.quantity\}<\/span><\/td>/);
  assert.match(cloudHTML, /all\.filter\(c=>c\.orders\.filter\(o=>o\.status!=='Cancelled'\)\.length>1\)/);
});
