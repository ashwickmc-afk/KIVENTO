<div align="center">

<img src="assets/kivento-logo.svg" alt="Kivento logo" width="300">

# Kivento

### Less order chaos. More organised business.

**Keep it simple. Keep it better.**

A lightweight order and money-management workspace for independent small-business owners. Organise orders, customers, delivery dates, payments and everyday business records—without complicated software.

[**⬇️ Download Kivento — free**](https://github.com/ashwickmc-afk/KIVENTO/archive/refs/heads/main.zip?download=1)

[Quick setup](docs/SETUP.md) · [Features](#features) · [Choose an edition](#choose-your-edition) · [Versions](#versions-and-project-history) · [Report a bug](https://github.com/ashwickmc-afk/KIVENTO/issues/new/choose)

<sub>Local edition · No account · No installation · Data stored on your device</sub>

[![CI](https://github.com/ashwickmc-afk/KIVENTO/actions/workflows/tests.yml/badge.svg)](https://github.com/ashwickmc-afk/KIVENTO/actions/workflows/tests.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-green.svg)](LICENSE)
[![Made for small businesses](https://img.shields.io/badge/Made%20for-small%20businesses-315B43)](#who-its-for)

</div>

---

## At a glance

| | Kivento Local |
|---|---|
| **Price** | Free and open source |
| **Sign-up** | Not required |
| **Setup** | Download, extract, open one HTML file |
| **Internet** | Not required for the desktop Local app after download |
| **Runtime dependencies** | None |
| **Data** | Stored locally in your browser on that device |
| **Best for** | Solo owners and small businesses who want a straightforward order/payment tracker |

> **Recommended:** Start with Local. The optional Cloud edition is a beta for owners who specifically need cross-device sync and are comfortable with the setup.

## Why Kivento?

Small businesses often manage orders through WhatsApp chats, notebooks and scattered spreadsheets. Kivento brings everyday essentials into one focused workspace—without turning simple tasks into a complicated accounting system.

It follows five principles:

1. **Keep it simple.** Common tasks should take a few steps.
2. **Keep it useful.** Prioritise real business problems over feature overload.
3. **Respect the owner's data.** The Local edition stores records on the owner's device.
4. **Keep control with the owner.** Customers do not need accounts or access to the workspace.
5. **Offer a choice.** Local is simple; Cloud is optional for owners who need sync.

## Who it's for

Kivento is designed for independent businesses and solo operators:

- 🧁 **Home bakers** — custom orders, delivery dates and payment tracking.
- 🍱 **Tiffin and home-food sellers** — organise daily or recurring orders.
- 🛍️ **Small sellers and boutiques** — keep customers, order status and balances together.
- 🧵 **Handmade businesses** — manage orders and everyday income/expense notes.

## Quick start

**No installation wizard. No command prompt. No Python. No account.**

1. Download the ZIP using the button above.
2. Extract the ZIP.
3. Open the extracted folder.
4. Double-click **`Kivento.html`**.
5. The app opens in your browser. Start adding records.

Use a recent Chrome, Edge, Firefox or Safari browser. The Local app can work offline after download.

### Important backup note

Local records are tied to the browser/device profile. Clearing browser data, resetting the device or some browser privacy settings may remove access to records. **Make regular backups** using the app's Backup feature. To move records to another device, create a backup on the old device and restore it on the new one.

Detailed browser notes and mobile options: **[Setup guide](docs/SETUP.md)**.

## Features

| Feature | What it does |
|---|---|
| 📦 **Orders** | Customers, multiple item lines, quantities, delivery dates, status, totals and balances |
| 💳 **Payments** | Dated payment records; edit/delete payment entries with linked-income reconciliation |
| 💬 **Payment follow-up** | Prepare WhatsApp reminders for review before sending |
| 📒 **Money Book** | Track additional income and expenses, edit records and filter by month |
| 👥 **Customer list** | Customer history, repeat orders and outstanding balances |
| 📈 **Profit calculator** | Batch cost, unit cost, break-even, margin and target selling price |
| 🧮 **GST calculator** | GST-inclusive/exclusive arithmetic with CGST + SGST/UTGST or IGST breakdown |
| 🔢 **Quick calculator** | Everyday arithmetic without leaving the app |
| 💾 **Backup and export** | JSON backup/restore and CSV exports for supported records |

**Avoid double-entry:** Order payments are automatically represented in Money Book income. Do not manually enter the same order payment again.

Kivento is a lightweight record-keeping tool—not a complete accounting, inventory, billing, payroll or tax-filing system.

## Choose your edition

| | **Local** | **Cloud beta** |
|---|---|---|
| **Best for** | Simple, self-contained use | Owners who need sync across devices |
| **Account** | No | Owner sign-in |
| **Storage** | Browser/device | Supabase cloud with owner-specific local cache |
| **Sync** | Manual backup and restore | Online sync with revision-conflict safeguards |
| **Setup** | Easy: open one HTML file | Advanced: configure Supabase |
| **GST calculator** | Included | Included |
| **Status** | Recommended edition | Optional beta |

**Choose Local unless automatic cross-device synchronisation is a real requirement.** Cloud is not yet production-proven and needs testing with a configured Supabase project. See [Cloud setup and test checklist](apps/cloud/README.md).

## GST calculator: important limitation

The GST calculator performs **arithmetic only**. You enter the applicable rate and select the supply type. It does **not** determine GST rates, classify goods/services, validate HSN/SAC codes, decide exemptions, calculate input tax credit, create a statutory invoice or file returns.

Verify tax treatment using official information or a qualified tax professional:

- [CBIC GST rates](https://cbic-gst.gov.in/gst-goods-services-rates.html)
- [CBIC Tax Information Portal](https://taxinformation.cbic.gov.in/)
- [GST Council](https://gstcouncil.gov.in/)

More details: [GST calculator limitations and reference links](docs/GST-RATES.md).

## Versions and project history

Kivento has grown from a basic order dashboard into a local-first business workspace. The current Local release is **v0.7.1**. The optional Cloud edition is **v0.7.2-beta.1**—a development beta, not a formal release.

Reliability fixes and responsive UI polish are in progress. Structural checks and CI have passed for the previously recorded run, but full visual screenshot QA and live Supabase validation remain outstanding. Check [CHANGELOG.md](CHANGELOG.md) for current unreleased work and validation status.

| Version | Milestone | Highlights |
|---|---|---|
| **0.1.0** | First prototype | Local dashboard, basic order entry, status tracking and CSV export |
| **0.2.0** | Order manager expansion | Dark mode, partial payments, customer directory, WhatsApp drafts and backup/restore |
| **0.3.0** | Installable PWA | Responsive layout, offline app shell and icons; internal IDs removed from WhatsApp drafts |
| **0.4.0** | Cloud experiment | First login, Supabase storage and cross-device sync prototype |
| **0.4.1** | Login repair | Fixed form handling and asset paths in the early Cloud experiment |
| **0.5.0** | Local Business Edition | No login/backend; Money Book, profit and quick calculators |
| **0.6.0 Local** | GST release | GST-inclusive/exclusive calculations and intra/inter-state breakdown |
| **0.6.0 Cloud beta** | Optional cloud edition | Owner-only workspace, Supabase, revision-checked sync, snapshots and GST |
| **0.7.0 Local** | Data-integrity release | Dated payments, multi-item orders, Money Book editing/filtering, safer saves and test coverage |
| **0.7.1 Local** | Reliability patch | Invalid-entry safeguards, settings edit preservation, backup reminder and calculator/CSV fixes |
| **0.7.2-beta.1 Cloud** | Cloud beta development build | Owner-only Supabase sync, revision-conflict safeguards, cloud snapshots, account recovery/deletion workflow; not a formal release |

Older snapshots are preserved in [archive/releases](archive/releases/). Historical versions are not maintained; use the current Local edition instead.

- [Full changelog](CHANGELOG.md)
- [Historical release archive](archive/README.md)

## Data and privacy

### Local edition

Records stay in the browser profile on the current device; they do not automatically sync to another device. Use **Backup** on the old device and **Restore** on the new one to transfer records. Clearing browser data or resetting the device may remove records, so keep a separate backup.

For backward compatibility, the Local edition intentionally retains its original internal browser-storage identifiers so existing records remain available after this rebrand. These are internal compatibility details, not the product name. Browsers can still store data separately for different local file paths. If your records are in an older copy, use its Backup function and restore into the newer copy.

### Cloud edition

Cloud stores the signed-in owner's workspace in the Supabase project configured by the operator. Row Level Security (RLS) is intended to restrict each account to its own workspace. Revision-checked saves block automatic uploads when a newer remote revision is detected, instead of silently overwriting it. Cloud also provides an owner-specific local cache and snapshot/restore controls.

Cloud remains a **beta** and has not been verified against your live Supabase project. Test with fictional data and separate test accounts/devices before storing real customer records. Review [SECURITY.md](SECURITY.md) and [Cloud documentation](apps/cloud/README.md). Never commit a Supabase service-role or secret key.

## Feedback and testing

Bug report, confusing workflow or idea? **[Open an issue](https://github.com/ashwickmc-afk/KIVENTO/issues/new/choose).**

When reporting an issue, use fictional sample data. Never include real customer names, phone numbers, financial records, passwords, API keys or other sensitive information.

Feedback from small-business owners is especially valuable:
- What do you currently use to manage orders and payments?
- What was confusing the first time you opened Kivento?
- What would make this useful enough to open every day?

See the [launch kit](docs/LAUNCH-KIT.md) for demo and promotion materials.

## Development and checks

The Local app is designed to run without runtime dependencies. For development, the test suite includes Local regression checks, GST helper tests, source/build checks and a Cloud browser smoke test using a mocked Supabase API.

Run the Local and GST tests with Node.js:

```bash
node --test apps/local/tests/*.test.cjs
```

The Cloud browser smoke test is documented in [apps/cloud/README.md](apps/cloud/README.md). It uses mocked API responses and does **not** replace live Supabase testing.

The Cloud edition calls Supabase Auth and REST APIs from the browser using a public publishable/anon key. **Row Level Security is the security boundary**—never put a service-role key in browser code.

## Contributing

Focused bug fixes, usability improvements and documentation contributions are welcome. Read **[CONTRIBUTING.md](CONTRIBUTING.md)** before opening a pull request. Use fictional data in issues and never commit customer records, passwords or API keys.

## License

Kivento is released under the **[MIT License](LICENSE)**.

---

<div align="center">

**Keep it simple. Keep it better.**

Built for the people who run small businesses every day.

</div>
