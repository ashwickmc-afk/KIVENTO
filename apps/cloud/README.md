# OrderDesk v0.7.2-beta.1 — Cloud Edition (Beta)

**Development build:** aligned with current Local reliability work; this is not a formal release.

The optional advanced edition rebuilds the v0.5 business-owner workflow with owner sign-in, one owner workspace across devices, revision-checked cloud synchronisation, cloud snapshots and the GST calculator. Customers do not receive accounts.

## What you get

- The v0.5 order, customer, payment, Money Book and profit-calculator workflow.
- GST-inclusive/exclusive arithmetic, with CGST + SGST/UTGST or IGST display.
- Owner email sign-up, sign-in and password recovery.
- A separate local browser cache for each owner on each device.
- Supabase storage with owner-scoped Row Level Security (RLS).
- Revision-checked cloud saves to stop stale devices from silently overwriting newer data.
- Manual cloud snapshots and best-effort daily snapshots, with restore controls.
- Account deletion through a separately deployed Edge Function.

## Known Local/Cloud differences

Cloud beta does not yet match the Local edition's newer data model: Cloud orders currently use a single aggregate `amountPaid` field rather than dated payment-history records and itemized order lines. Do not expect payment-level edit/delete history or automatic payment-income reconciliation parity with Local. This remains an open development item.

## Beta warning

This is a beta. It has not been connected to or tested against your live Supabase project. Test sign-up, confirmation, account isolation, sync, conflict handling, backup restore and account deletion with fictional records and separate test accounts/devices before using real customer or business information.

## Setup

1. Create a Supabase project.
2. Run every SQL file in `supabase/migrations/` in filename order in the Supabase SQL Editor.
3. Set the Supabase Auth Site URL and allowed redirect URLs to your local test URL and production HTTPS URL.
4. Copy `cloud-config.example.js` to `cloud-config.js` and add the Supabase project URL and public publishable key. Never use a service-role/secret key in browser code.
5. For local testing, run `python -m http.server 8765 --bind 127.0.0.1` from this folder and open `http://localhost:8765`.
6. Create a disposable owner account, confirm the email if prompted, and sign in.
7. Host the folder over HTTPS for actual cross-device use.
8. Deploy `supabase/functions/delete-account/index.ts` if you want in-app account deletion. Store its service-role secret only as a Supabase Edge Function secret.

Detailed steps and test cases are in [../../docs/SETUP.md](../../docs/SETUP.md#cloud-edition).

## Automated checks

The repository CI runs the Local regression suite, Cloud GST regression suite, JavaScript/source checks, and a Cloud browser smoke test against a mocked Supabase API. The browser smoke test checks sign-in/session storage, saving an order, and stale-revision conflict blocking. It does **not** replace testing against a real Supabase project.

To run the browser smoke test locally:

```bash
npm install --no-save playwright
npx playwright install chromium
node apps/cloud/tests/e2e-mock.cjs
```

The mock test uses fictional records and does not connect to your Supabase project.

## Data and recovery

Each authenticated owner has one cloud workspace. RLS restricts access to that owner. Every device has a separate local cache. A revision mismatch stops automatic upload; the owner must deliberately reload the current cloud copy or recover from a backup. Keep manual JSON backups. Snapshots are best-effort app-generated restore points, not provider-level backups.

## GST

The calculator is an arithmetic aid. The owner enters the applicable rate and type of supply; OrderDesk does not choose the tax treatment. Consult [GST-RATES.md](../../docs/GST-RATES.md) for official references and limitations.
