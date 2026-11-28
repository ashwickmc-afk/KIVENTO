# OrderDesk v0.7.2 — Manual Acceptance Test Checklist

**Status:** Pre-release testing required  
**Target:** Local Edition first; Cloud checks are separate  
**Tester:**  
**Browser / version:**  
**Date:**  
**Commit tested:**  

## Before testing
- [ ] Download or clone the current `main` build and open `OrderDesk.html` in a supported browser.
- [ ] Use disposable test data only. Do not test destructive actions on real business records.
- [ ] Export a backup before testing restore or Clear Data.
- [ ] Record failures with the exact steps, expected result, actual result, and screenshots (hide private/customer data).

## Local Edition — Core workflows

### 1. Launch, refresh, and persistence
- [ ] App opens without a blank screen or console-blocking error.
- [ ] Refresh/reopen: existing test data remains.
- [ ] Browser offline after first load: app can reopen and core local features remain usable (allow service worker installation first).

### 2. Orders
- [ ] Create an order with one item and verify displayed total.
- [ ] Create an order with multiple items and verify sum of line totals.
- [ ] Change item quantity and price; calculated total updates correctly.
- [ ] With item lines present, total field is calculated/read-only.
- [ ] Clear item lines and enter a manual total; manual amount is accepted.
- [ ] Edit an order; values and items persist after refresh.
- [ ] Delete an order; it disappears and order numbering does not reuse the deleted latest number.
- [ ] Change order status; status remains after refresh and no false success is shown on failure.

### 3. Payments and Money Book
- [ ] Record a payment; payment history and linked income entry appear.
- [ ] Edit a payment amount/date; payment history and linked Money Book income update.
- [ ] Delete a payment; linked income is removed/adjusted as expected.
- [ ] Delete an order with recorded payments; linked automatic income entries are reconciled.
- [ ] Verify partial payment and remaining balance display correctly.

### 4. Money Book and expenses
- [ ] Add an expense and verify it appears in the ledger.
- [ ] Edit/delete an entry and confirm the result persists after refresh.
- [ ] Add a backdated expense or income; its date remains correct after changing tabs or returning.
- [ ] Quick expense form resets after successful submission.
- [ ] GST calculator outputs are sensible for a known test case.

### 5. CSV and data safety
- [ ] Export CSV and confirm it downloads/opens with expected records.
- [ ] Import a valid backup; confirm data, order numbers, and dates are preserved.
- [ ] Try malformed CSV using disposable data; app rejects or safely handles it without corrupting existing data.
- [ ] Confirm formula-like CSV values are treated safely.
- [ ] Clear Data removes app data only after confirmation; verify using disposable test data.
- [ ] Backup reminder behavior is reasonable and dismissible.

### 6. Multi-tab behavior
- [ ] Open OrderDesk in two tabs.
- [ ] Make a change in tab A; tab B does not silently overwrite it.
- [ ] Check any conflict/reload notice and verify the latest data after refresh.

## Cloud Edition — separate, optional checks
Do not use a production workspace for these tests.
- [ ] Sign-in and sign-out work.
- [ ] Initial remote sync failure does not trap the user; pending-sync state is clearly indicated.
- [ ] Successful sync completes and data is visible after reloading.
- [ ] Conflict state is shown clearly and does not silently overwrite newer data.
- [ ] Create/edit/delete order and change status work.
- [ ] CSV export is safe and usable.
- [ ] Workspace data remains scoped to the signed-in account.

## Test result

| Area | Pass / Fail / Blocked | Notes / evidence |
|---|---|---|
| Launch & persistence | | |
| Orders | | |
| Payments & Money Book | | |
| Expenses | | |
| CSV & data safety | | |
| Multi-tab | | |
| Cloud (if tested) | | |

## Release gate
Release v0.7.2 only after critical Local workflows pass, any discovered bugs are fixed, CI passes again, and the changelog/version/release notes are reviewed. Cloud remains beta unless its separate acceptance checks are completed.
