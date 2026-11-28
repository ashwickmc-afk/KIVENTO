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
  assert.match(localSW, /key === 'orderdesk-v0\.7\.2'/);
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
  assert.match(cloudHTML, /workspace exceeds the 5 MB limit/);
});

test('Cloud migration limits oversized workspaces and snapshots', () => {
  const migration = fs.readFileSync(path.join(root, 'apps/cloud/supabase/migrations/202611280001_workspace_size_limits.sql'), 'utf8');
  assert.match(migration, /orderdesk_workspaces_data_size_limit/);
  assert.match(migration, /orderdesk_backups_data_size_limit/);
  assert.match(migration, /5242880/);
  assert.match(migration, /WORKSPACE_TOO_LARGE/);
});

test('Cloud customer, Money Book, and backup views escape user-controlled text', () => {
  const cloudHTML = fs.readFileSync(path.join(root, 'apps/cloud/index.html'), 'utf8');
  assert.match(cloudHTML, /esc\(c\.name\)/);
  assert.match(cloudHTML, /esc\(c\.phone\|\|'No phone'\)/);
  assert.match(cloudHTML, /esc\(e\.description\)/);
  assert.match(cloudHTML, /esc\(e\.category\)/);
  assert.match(cloudHTML, /esc\(x\.description\|\|'OrderDesk backup'\)/);
  assert.match(cloudHTML, /data-cloud-restore=/);
  assert.match(cloudHTML, /esc\(x\.id\)/);
  assert.match(cloudHTML, /Snapshot restored locally; cloud sync is pending/);
  assert.match(cloudHTML, /version:'0\.7\.2-beta\.1-cloud'/);
  assert.match(cloudHTML, /Press OK to load the latest cloud copy\. A downloadable backup/);
});


test('Cloud development version labels match cache generation', () => {
  const cloudHTML = fs.readFileSync(path.join(root, 'apps/cloud/index.html'), 'utf8');
  assert.match(cloudHTML, /OrderDesk v0\.7\.2-beta\.1/);
  assert.match(cloudSW, /orderdesk-cloud-v0\.7\.2-beta\.1/);
});
