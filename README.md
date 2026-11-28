<div align="center">

<img src="assets/orderdesk-logo.svg" alt="OrderDesk logo" width="300">

# OrderDesk

### Less order chaos. More organised business.

**Keep it simple. Keep it better.**

A lightweight workspace for small business owners to keep orders, payments, delivery dates and business money in one place.

[**⬇️ Download OrderDesk (free)**](https://github.com/ashwickmc-afk/orderdesk-local/archive/refs/heads/main.zip?download=1)

[Setup guide](docs/SETUP.md) · [Features](#what-it-helps-with) · [Feedback](https://github.com/ashwickmc-afk/orderdesk-local/issues/new/choose) · [Launch kit](docs/LAUNCH-KIT.md)

<sub>Local edition · No account · No command line · Local data</sub>

[![CI](https://github.com/ashwickmc-afk/orderdesk-local/actions/workflows/tests.yml/badge.svg)](https://github.com/ashwickmc-afk/orderdesk-local/actions/workflows/tests.yml) [![License: MIT](https://img.shields.io/badge/License-MIT-green.svg)](LICENSE)

</div>

---

## Why OrderDesk exists

I started OrderDesk with one straightforward goal: make the everyday admin work of a small business easier. A home baker should be able to check pending orders and unpaid balances in a few seconds. A tiffin operator should be able to keep daily orders organised. A solo seller should be able to understand product costs and selling prices without wrestling with complicated accounting software.

OrderDesk follows five simple rules:

- **Keep it simple.** Common tasks should take only a few steps.
- **Keep it useful.** Every feature should solve a practical business problem.
- **Respect the owner's data.** The Local edition keeps records on the owner's device.
- **Keep control with the owner.** Customers do not need accounts or access to the workspace.
- **Offer a choice.** Use Local for simplicity or Cloud when cross-device sync is worth the extra setup.

## Who it's for

OrderDesk is aimed at independent owners who currently organise work in WhatsApp chats, notebooks or spreadsheets:

- 🧁 **Home bakers** — custom orders, delivery dates, payment tracking.
- 🍱 **Tiffin and home-food sellers** — keep daily and recurring orders organised.
- 🛍️ **Small sellers and boutiques** — track items, customers, dates and balances.
- 🧵 **Handmade businesses** — keep order records and money notes together.

## Download and open OrderDesk

*On a Windows or Mac computer:*

**No installation. No command prompt. No Python. No account.**

1. Click the big **Download ZIP** link at the top of this README.
2. Extract the ZIP you downloaded.
3. Open the extracted folder and double-click **`OrderDesk.html`**.

OrderDesk opens in your default browser. That is all you need to do.

The single `OrderDesk.html` file contains the Local app and its GST calculator. You do not need to open the `apps` folder, install anything, connect to the internet, or run a command.

**Use the Local edition for the simple experience.** The Cloud edition is separate and optional; it requires a Supabase account/project and technical setup.

**Browser note:** Use a recent version of Chrome, Edge, Firefox or Safari. Local-file storage rules differ between browsers and can be blocked by privacy settings. OrderDesk displays a warning if it cannot save locally. Use **Backup** regularly to protect your records.
## See it before you download

> **Product screenshots and demo video are coming.** We will add captures from the real app using fictional sample data—no mock screenshots pretending to be the product.

## Why not just Excel or a paid app?

- **Focused workflow:** Orders, delivery dates, payment history and customer balances are in one place.
- **No account for Local:** Start without signup or a subscription.
- **Owner-controlled data:** Local records stay in the browser/device profile; you can export and back them up.
- **Simple setup:** One HTML file, opened in a browser.
- **Open source:** Inspect the code, report issues and contribute.

## Choose your edition

| | Local edition | Cloud edition |
|---|---|---|
| Best for | Owners who want a simple, self-contained tool | Owners who need one workspace across devices |
| Sign-in | No | Owner account |
| Data storage | Browser/device only | Supabase, with a separate local cache per owner |
| Cross-device sync | Manual backup/restore | Online sync with revision-conflict protection |
| Setup | Simple | Advanced one-time setup |
| Complexity | **Simple** | **Advanced beta** |
| GST calculator | Included | Included |

**My recommendation:** choose Local unless automatic cross-device synchronisation is genuinely important. Neither edition has a customer-facing portal.

## What it helps with

- **Orders:** record customers, multiple line items, quantities, unit prices, delivery dates and status.
- **Payment history:** record each payment with its date; received payments appear automatically as income in the Money Book.
- **Payment follow-up:** see outstanding amounts and prepare WhatsApp reminders for the owner to review.
- **Money Book:** record and edit other income and expenses, filter by month, and review automatically generated order-payment income. Do not enter those payments twice.
- **Profit calculator:** estimate batch cost, unit cost, break-even price, margin and target selling price.
- **GST calculator:** calculate GST-inclusive or GST-exclusive totals and show CGST + SGST/UTGST or IGST based on the supply type selected by the owner.
- **Quick calculator:** handle everyday arithmetic.
- **Customer list:** view order history, repeat customers and balances.
- **Backups and exports:** JSON backup/restore, CSV exports, and a reminder showing when the last backup was recorded.
- **Data protection:** revision-checked saves reduce the risk of two tabs silently overwriting each other; order and Money Book lists are paginated.

OrderDesk is a lightweight record-keeping workspace. It is not a complete accounting, inventory, billing, payroll or tax-filing system.

## GST calculator: important limitation

The calculator performs arithmetic only. You must enter the rate that applies and select intra-state or inter-state supply. It does **not** identify the correct GST rate, classify products/services, validate HSN/SAC codes, decide exemptions, calculate input tax credit, produce a statutory invoice or file returns. Verify the correct treatment with official guidance or a qualified tax professional.

- [CBIC GST rates](https://cbic-gst.gov.in/gst-goods-services-rates.html)
- [CBIC Tax Information Portal](https://taxinformation.cbic.gov.in/)
- [GST Council](https://gstcouncil.gov.in/)

More details: [docs/GST-RATES.md](docs/GST-RATES.md).

## Versions and project history

Release notes and historical versions are maintained separately in [CHANGELOG.md](CHANGELOG.md) and [archive/README.md](archive/README.md). Current release: **v0.7.1 Local**.

Older source snapshots are preserved in `archive/releases/` inside the complete source ZIP. v0.7.1 Local is the recommended maintained edition; v0.6.0 Cloud is an optional beta pending live Supabase testing.

| Version | Milestone | Main changes | Download |
|---|---|---|---|
| **0.1.0** | First prototype | Local order dashboard, basic order entry, status tracking and CSV export. | [Archive](archive/releases/) |
| **0.2.0** | Expanded order manager | Improved readability, dark mode, partial payments, customer directory, WhatsApp drafts, delivery tracking and backup/restore. | [Archive](archive/releases/) |
| **0.3.0** | Installable PWA | Responsive app for PC, laptop, tablet and phone; manifest, offline app shell and app icons. Internal order IDs removed from WhatsApp drafts. | [Archive](archive/releases/) |
| **0.4.0** | Cloud experiment | First owner login, Supabase storage and cross-device sync prototype. | [Archive](archive/releases/) |
| **0.4.1** | Login repair | Fixed form handling and asset paths discovered in the early cloud experiment. | [Archive](archive/releases/) |
| **0.5.0** | Local Business Edition | Removed login/backend; added Money Book, profit and quick calculators, payment follow-up and local backups. | [Archive](archive/releases/) |
| **0.7.1 Local** | Reliability patch | Fixes Money Book invalid-entry handling, preserves in-progress Settings edits, strengthens calculator edge cases and CSV formula-safe restore; backup reminders now surface after 7 days. | [Local source](apps/local/) |
| **0.6.0 Local** | GST release | Kept the local-first workflow and added inclusive/exclusive GST arithmetic with intra/inter-state breakdown. | [Local source](apps/local/) |
| **0.6.0 Cloud Beta** | Optional cloud edition | v0.5-style owner workspace, owner-only cloud data, revision-checked sync, cloud snapshots and GST calculator. | [Cloud source](apps/cloud/) |

See [CHANGELOG.md](CHANGELOG.md) and [archive/README.md](archive/README.md).

## Data and privacy

### Local edition

Records stay in the browser profile on the current device. They do not automatically sync to a phone or another computer. Use **Backup** on one device and **Restore** on another to transfer records. Clearing browser data or resetting the device can remove local records, so keep a separate backup. When you deliberately open a WhatsApp draft, review it before sending.

The app keeps the v0.5 IndexedDB database name. However, browsers may keep storage separately for different local file paths. To move existing records from an older copy, use its **Backup** button and then **Restore** in the new copy.

### Cloud edition

Cloud stores the signed-in owner's workspace in the Supabase project configured by the operator. Row Level Security (RLS) restricts each account to its own workspace. Cloud saves use a revision check; if another device has changed the workspace, OrderDesk stops automatic uploads instead of silently replacing that version. The app also keeps an owner-specific local cache and offers cloud snapshots/restore.

Cloud is a **beta**. It has not been tested against your live Supabase project. Test with fictional records and separate test accounts/devices before using real customer information. Read [SECURITY.md](SECURITY.md) and [apps/cloud/README.md](apps/cloud/README.md). Never commit a Supabase service-role/secret key.

## Feedback and first testers

Found a bug, confusing step or missing feature? [Open an issue](https://github.com/ashwickmc-afk/orderdesk-local/issues/new/choose). Please use fictional sample data only—never attach real customer names, phone numbers, financial records, passwords or keys.

We are especially interested in feedback from small-business owners:
- What do you currently use to track orders and payments?
- What felt confusing the first time you opened OrderDesk?
- Which feature would make you use it again tomorrow?

Promotion and demo content: [OrderDesk launch kit](docs/LAUNCH-KIT.md).

## Development checks

Run the GST tests with:

```bash
node --test apps/local/tests/*.test.cjs
```

The one-file Local edition has no runtime dependencies or setup step. Cloud calls Supabase Auth and REST APIs directly from the browser using a public publishable key; RLS is the security boundary.

## Contributing

Small, focused improvements are welcome. Please read [CONTRIBUTING.md](CONTRIBUTING.md) before opening a pull request. Use fictional data in issues and never attach real customer records, passwords or API keys.

## Licence

OrderDesk is released under the [MIT License](LICENSE).

---

<div align="center">

**Keep it simple. Keep it better.**

Built for the people who run small businesses every day.

</div>
