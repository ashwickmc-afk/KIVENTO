<div align="center">

<img src="assets/orderdesk-logo.svg" alt="OrderDesk logo" width="300">

# OrderDesk

### Less order chaos. More organised business.

**Keep it simple. Keep it better.**

A lightweight order and money-management workspace for independent small-business owners. Keep orders, customers, delivery dates, payments and everyday business records organised—without complicated software.

[**⬇️ Download OrderDesk — free**](https://github.com/ashwickmc-afk/orderdesk-local/archive/refs/heads/main.zip?download=1)

[Quick setup](docs/SETUP.md) · [Features](#features) · [Choose an edition](#choose-your-edition) · [Roadmap & versions](#versions-and-project-history) · [Report a bug](https://github.com/ashwickmc-afk/orderdesk-local/issues/new/choose)

<sub>Local edition · No account · No command line · Data stored on your device</sub>

[![CI](https://github.com/ashwickmc-afk/orderdesk-local/actions/workflows/tests.yml/badge.svg)](https://github.com/ashwickmc-afk/orderdesk-local/actions/workflows/tests.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-green.svg)](LICENSE)
[![Made for small businesses](https://img.shields.io/badge/Made%20for-small%20businesses-315B43)](#who-its-for)

</div>

---

## At a glance

| | OrderDesk Local |
|---|---|
| **Price** | Free and open source |
| **Sign-up** | Not required |
| **Setup** | Download, extract, open one HTML file |
| **Internet** | Not needed for the desktop Local app after download |
| **Data** | Stored locally in your browser on that device |
| **Best for** | Solo owners and small businesses who want a straightforward order/payment tracker |

> **Recommended:** Start with Local. The optional Cloud edition is a beta for owners who specifically need cross-device sync and are comfortable with setup.

## Why OrderDesk?

Small businesses often manage orders in WhatsApp chats, notebooks and scattered spreadsheets. OrderDesk aims to bring the daily essentials into one focused workspace—without turning simple tasks into an accounting project.

It is built around five principles:

- **Simple by design:** Keep everyday actions easy to find and complete.
- **Practical features:** Focus on real tasks, not feature overload.
- **Owner-controlled data:** Local records stay on the owner's device.
- **No customer accounts:** The workspace is for the business owner.
- **Choice:** Use Local for simplicity; Cloud is optional for sync.

## Who it's for

OrderDesk is designed for independent businesses and solo operators:

- 🧁 **Home bakers** — custom orders, delivery dates and payment tracking.
- 🍱 **Tiffin and home-food sellers** — organise daily or recurring orders.
- 🛍️ **Small sellers and boutiques** — keep customers, products, order status and balances together.
- 🧵 **Handmade businesses** — manage orders and everyday income/expense notes.

## Download and start

**No installation wizard. No command prompt. No Python. No account.**

1. Download the ZIP using the button at the top.
2. Extract the ZIP.
3. Open the extracted folder.
4. Double-click **`OrderDesk.html`**.
5. The app opens in your browser. Start adding your records.

The standalone `OrderDesk.html` includes the Local app and GST calculator. You do not need to open the `apps` folder or run a command.

Detailed instructions, browser notes and mobile options: **[Setup guide](docs/SETUP.md)**.

### Browser and backup note

Use a recent Chrome, Edge, Firefox or Safari browser. Browser privacy settings and local-file storage behaviour vary; OrderDesk warns if saving is unavailable. Local data is tied to the browser/device profile and can be lost if browser data is cleared or the device is reset. **Make regular backups.**

## See it before you download

Product screenshots and a demo video are planned. We will use captures of the real app with fictional sample data—not placeholder images presented as real product screenshots.

## Features

### Orders and customers
- Create and edit orders with customer details, multiple item lines, quantities and unit prices.
- Track order status, due/delivery dates, totals, payments and remaining balance.
- View customer history, repeat orders and outstanding balances.
- Prepare WhatsApp payment reminders for review before sending.

### Payments and Money Book
- Record individual payments with dates.
- Automatically reflect received order payments as income in the Money Book.
- Edit and remove payment records with linked income reconciliation.
- Record other income and expenses, edit entries and filter by month.
- Avoid double-entering order payments that are already generated automatically.

### Business calculators
- **Profit calculator:** estimate batch cost, per-unit cost, break-even, margin and target selling price.
- **GST calculator:** work with GST-inclusive or GST-exclusive amounts and see CGST + SGST/UTGST or IGST based on the supply type selected.
- **Quick calculator:** everyday arithmetic.

### Backups and data controls
- JSON backup and restore.
- CSV exports for supported records.
- Backup reminder and last-backup information.
- Revision-checked saves to help detect competing changes across tabs instead of silently overwriting them.

OrderDesk is a lightweight record-keeping tool—not a complete accounting, inventory, billing, payroll or tax-filing system.

## Choose your edition

| | **Local** | **Cloud beta** |
|---|---|---|
| **Best for** | Simple, self-contained use | Owner who needs sync across devices |
| **Account** | No | Owner sign-in |
| **Storage** | Browser/device | Supabase cloud with owner-specific local cache |
| **Sync** | Manual backup and restore | Online sync with revision-conflict safeguards |
| **Setup** | Easy: open one HTML file | Advanced: configure Supabase |
| **GST calculator** | Included | Included |
| **Status** | Recommended edition | Optional beta |

**Choose Local unless automatic cross-device synchronisation is a real requirement.** Cloud is not yet considered production-proven and needs testing with a configured Supabase project. See [Cloud setup and test checklist](apps/cloud/README.md).

## GST calculator: read before relying on a result

The GST calculator performs arithmetic only. You must provide the applicable rate and select the supply type. It does **not** determine GST rates, classify goods/services, validate HSN/SAC codes, decide exemptions, calculate input tax credit, create a statutory invoice or file returns.

Verify tax treatment using official information or a qualified tax professional:

- [CBIC GST rates](https://cbic-gst.gov.in/gst-goods-services-rates.html)
- [CBIC Tax Information Portal](https://taxinformation.cbic.gov.in/)
- [GST Council](https://gstcouncil.gov.in/)

More details: [GST calculator limitations and reference links](docs/GST-RATES.md).

## Versions and project history

OrderDesk is actively being improved. The current Local release is **v0.7.1**. The optional Cloud edition is **v0.7.2-beta.1** (development beta, not a formal release). Reliability fixes and page-by-page responsive UI polish (including SVG icon and layout passes) are in progress. Structural checks and CI run [#242](https://github.com/ashwickmc-afk/orderdesk-local/actions/runs/46226853174) have passed; visual screenshot QA remains pending. These changes are **not yet declared a release**. Check [CHANGELOG.md](CHANGELOG.md) for the unreleased work and validation status.

| Version | Milestone | Highlights |
|---|---|---|
| **0.1.0** | First prototype | Local dashboard, basic order entry, status tracking and CSV export |
| **0.2.0** | Order manager expansion | Dark mode, partial payments, customer directory, WhatsApp drafts and backup/restore |
| **0.3.0** | Installable PWA | Responsive layout, offline app shell and icons; internal IDs removed from WhatsApp drafts |
| **0.4.0** | Cloud experiment | First login, Supabase storage and cross-device sync prototype |
| **0.4.1** | Login repair | Fixed form handling and asset paths in the early Cloud experiment |
| **0.5.0** | Local Business Edition | No login/backend; Money Book, calculators, payment follow-up and local backups |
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

OrderDesk retains its Local database name across versions, but browsers can store data separately for different local file paths. If your records are in an older copy, use its Backup function and restore into the newer copy.

### Cloud edition

Cloud stores the signed-in owner's workspace in the Supabase project configured by the operator. Row Level Security (RLS) is intended to restrict each account to its own workspace. Revision-checked saves block automatic uploads when a newer remote revision is detected, instead of silently overwriting it. Cloud also provides an owner-specific local cache and snapshot/restore controls.

Cloud remains a **beta** and has not been verified against your live Supabase project. Test with fictional data and separate test accounts/devices before storing real customer records. Review [SECURITY.md](SECURITY.md) and [Cloud documentation](apps/cloud/README.md). Never commit a Supabase service-role or secret key.

## Feedback and testing

Bug report, confusing workflow or idea? **[Open an issue](https://github.com/ashwickmc-afk/orderdesk-local/issues/new/choose).**

When reporting an issue, use fictional sample data. Never include real customer names, phone numbers, financial records, passwords, API keys or other sensitive information.

We especially welcome feedback from small-business owners:
- What do you currently use to manage orders and payments?
- What was confusing the first time you opened OrderDesk?
- What would make this useful enough to open every day?

See the [launch kit](docs/LAUNCH-KIT.md) for demo and promotion materials.

## Development and checks

The Local app is designed to run without runtime dependencies. For development, tests currently include the Local regression suite and GST helper checks.

Run the GST tests with Node.js:

```bash
node --test apps/local/tests/*.test.cjs
```

The Cloud edition calls Supabase Auth and REST APIs from the browser using a public publishable/anon key. **Row Level Security is the security boundary**—never put a service-role key in browser code.

## Contributing

Focused bug fixes, usability improvements and documentation contributions are welcome. Read **[CONTRIBUTING.md](CONTRIBUTING.md)** before opening a pull request. Use fictional data in issues and never commit customer records, passwords or API keys.

## License

OrderDesk is released under the **[MIT License](LICENSE)**.

---

<div align="center">

**Keep it simple. Keep it better.**

Built for the people who run small businesses every day.

</div>
