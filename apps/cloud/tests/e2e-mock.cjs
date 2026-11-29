// Browser smoke test for the Cloud edition against a mocked Supabase backend.
// CI installs Playwright/Chromium; run manually with:
//   npm install --no-save playwright
//   npx playwright install chromium
//   node apps/cloud/tests/e2e-mock.cjs
// Checks sign-in/session storage, a synced order save, and stale-device conflict protection.
const assert = require('node:assert/strict');
const path = require('node:path');
const { chromium } = require('playwright');

(async () => {
  const browser = await chromium.launch();
  try {
    const ctx = await browser.newContext();
    const page = await ctx.newPage();
    const errors = [];
    const srv = { row: null, rev: 0 };
    const user = { id: 'u1', email: 'test@example.com' };
    page.on('pageerror', e => errors.push(e.message));

    await page.addInitScript(() => {
      window.ORDERDESK_CLOUD_CONFIG = {
        supabaseUrl: 'https://mock.supabase.co',
        publishableKey: 'sb_publishable_test_key_1234567890'
      };
    });

    await ctx.route('https://mock.supabase.co/**', async route => {
      const req = route.request();
      const url = req.url();
      const method = req.method();
      const cors = {
        'access-control-allow-origin': '*',
        'access-control-allow-headers': '*',
        'access-control-allow-methods': '*'
      };
      const json = (body, status = 200) => route.fulfill({
        status, contentType: 'application/json', body: JSON.stringify(body), headers: cors
      });
      if (method === 'OPTIONS') return route.fulfill({ status: 204, headers: cors });
      if (url.includes('/auth/v1/token')) return json({ access_token: 'access', refresh_token: 'refresh', expires_in: 3600, user });
      if (url.includes('/auth/v1/user')) return json(user);
      if (url.includes('orderdesk_workspaces') && method === 'GET') return json(srv.row ? [srv.row] : []);
      if (url.includes('rpc/orderdesk_save_workspace')) {
        const body = JSON.parse(req.postData() || '{}');
        if (body.p_expected_revision !== srv.rev) return json({ message: 'revision mismatch' }, 409);
        srv.rev++;
        srv.row = { data: body.p_data, revision: srv.rev };
        return json(srv.rev);
      }
      return json([]);
    });

    const addOrder = async (customer, item, quantity, total, received = '0') => {
      await page.locator('[data-page="orders"]').click();
      await page.locator('#addOrderBtn').click();
      await page.locator('#fCustomer').fill(customer);
      await page.locator('#fItem').fill(item);
      await page.locator('#fQty').fill(quantity);
      await page.locator('#fAmount').fill(total);
      await page.locator('#fPaid').fill(received);
      await page.locator('#orderForm').evaluate(form => form.requestSubmit());
    };

    await page.goto('file://' + path.join(__dirname, '../index.html'));
    await page.locator('input[type=email]').fill(user.email);
    await page.locator('input[type=password]').fill('test-password-123');
    await page.locator('#cloudSubmit').click();
    await page.waitForFunction(() => document.getElementById('cloudAuthScreen').hidden, null, { timeout: 10000 });
    assert.equal(await page.locator('#cloudAuthScreen').isVisible(), false, 'hidden auth overlay must not block the app');

    const session = await page.evaluate(() => ({
      inSessionStorage: !!sessionStorage.getItem('orderdesk_cloud_session_v6'),
      inLocalStorage: !!localStorage.getItem('orderdesk_cloud_session_v6')
    }));
    assert.deepEqual(session, { inSessionStorage: true, inLocalStorage: false }, 'session should be sessionStorage-only');

    const initialRevision = srv.rev;
    await addOrder('Asha', 'Cake', '2', '600', '200');
    const deadline = Date.now() + 10000;
    while (srv.row?.data?.orders?.length !== 1 && Date.now() < deadline) await new Promise(resolve => setTimeout(resolve, 50));
    assert.ok(srv.rev > initialRevision, 'saving the order should advance the server revision');
    assert.equal(srv.row.data.orders.length, 1, 'server workspace should contain the saved order');

    // Simulate a second device saving a newer workspace. The first tab must be blocked.
    srv.rev++;
    srv.row = { data: { ...srv.row.data, orders: [] }, revision: srv.rev };
    await addOrder('Ravi', 'Pie', '1', '100');
    await page.waitForFunction(() => /conflict/i.test(document.getElementById('cloudSyncStatus').textContent), null, { timeout: 10000 });
    assert.equal(srv.row.data.orders.length, 0, 'stale tab must not overwrite newer remote workspace');
    assert.deepEqual(errors, [], 'browser should not report uncaught page errors');
    console.log('Cloud mock E2E passed');
    await ctx.close();
  } finally {
    await browser.close();
  }
})().catch(error => {
  console.error(error);
  process.exit(1);
});
