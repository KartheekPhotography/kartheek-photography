# Kartheek Photography — Studio CRM upgrade

New Noir-Gold CRM at crm.kartheekphotography.com that uses the website's own design language
(aperture, drifting orbs, grid, grain, glass panels, pill buttons, DM Serif / DM Sans / DM Mono).
It sits on the SAME Cloudflare Pages project and the SAME D1 database. The website flow is untouched.
The previous CRM is kept at /crm/classic.html.

## Deploy
1. Copy these files over your project (same paths). Nothing is deleted.
2. Add the new database tables:  `npx wrangler d1 migrations apply kartheek-quotes --remote`   (migration 0008 only adds a settings table)
3. Secrets (if not already set): RESEND_API_KEY, OTP_PEPPER.
4. Deploy as usual, open crm.kartheekphotography.com, sign in with the email OTP.
5. Settings -> enter UPI ID / bank details / note (used in invoices and payment reminders).

## New / changed files
New:      crm/css/studio.css, crm/js/studio/*, crm/classic.html, functions/_lib/crm-api.js, crm-core.js,
          functions/api/crm/[[path]].js, migrations/0008_crm_settings.sql, tools/crm-dev-server.js, tools/d1-shim.js, tests/crm-api.test.js
Changed:  crm/index.html (new shell), crm/manifest.json (colours), functions/_lib/pdf.js (invoice layout like KP0906-01, discount lines),
          functions/_lib/emailTemplates.js (payment block from Settings), functions/api/crm/workspace.js + leads.js (no 90-day expiry; manual delete)

## Features
Overview, Leads (all sheet columns, filters, edit drawer), Pipeline (drag between stages), Booked couples
(timeline, costs & profit donut, payment schedule, payments, all quotations, invoices, deliverables + Drive-link email,
emails log, notes), editable quotation with flat/% discount (download or email), invoices KPddmm-NN (email or download, stored in D1),
payment-reminder emails, Settings, Ctrl+K search, manual delete (removes from DB; no auto-delete).

## Preview locally
`node tools/crm-dev-server.js` then open http://localhost:8799/crm/ (seeded sample data, emails faked).
`node tests/crm-api.test.js` runs the backend end-to-end check.

Update: payments and payment stages can no longer exceed the agreed total; "Other" costs need a name.
Note: the old test in tests/session-tracking-regression.test.js expects 90-day auto-deletion; that rule was removed on purpose.

## Update: Recycle bin, safer deletes, new dashboard

1. **Run the new migration (required):** `npx wrangler d1 migrations apply kartheek-quotes --remote` (adds `migrations/0009_recycle_bin.sql`).
2. **Recycle bin** (sidebar): every delete (lead, couple, invoice, draft quotation) moves a snapshot to the bin. Filter by type, Select all, Restore, or Delete permanently (type "delete"). Permanent delete removes it from D1 for good.
3. **No 90-day auto-delete:** filters removed from `functions/api/crm/workspace.js` and `functions/api/crm-sync.js`. Quotations stay until you delete them.
4. Delete button on every lead row; status changes (drawer or pipeline drag) ask for confirmation.
5. Lead drawer shows every website quotation with line items, plus negotiated quotations.

## Term sheet (Payment Schedule & Terms)
Run once: `npx.cmd wrangler d1 migrations apply kartheek-quotes --remote` (adds migration 0010, stage wording column), then deploy and hard-refresh.
Booking → Payments tab: **Term sheet PDF**, **Email term sheet**, **Apply standard schedule** (case 1: 10/15/10/50/10/5, case 2: 10/15/55/15/5, case 3: 10/65/15/10). Each stage's wording is editable ("Term wording", use {amount} and {pct}).

## Latest batch
- **Newer website quote**: booking page shows a banner "Use this quote" → Replace / Add / Separate booking. Nothing is deleted (removed events are marked cancelled).
- **Booking an enquiry whose phone already has a booking** asks: add to it, replace it, or create a new booking.
- **Term sheet Preview** button on the Payments tab; emailed term sheets keep a text record of the stages sent (activity log).
- **Website fixes**: YouTube thumbnails/videos were blocked by the Content-Security-Policy (now allowed); favicon was blocked by the /src/ rule (now public). Redeploy and hard-refresh.
- No auto-deletion anywhere; the old 90-day test now asserts there is none.

## Batch 3
- **Migration 0011** (`npx.cmd wrangler d1 migrations apply kartheek-quotes --remote`): adds `paid_amount` to expenses.
- Costs & profit tab: **Profit left = profit − (received − expenses paid)**, so it starts equal to Profit and reaches 0 when fully paid; "Mark paid" on each cost. Profit itself (total − cost) never changes.
- Deliverables are generated per event (see the Deliverables tab → "Add standard deliverables"; Deliverables page → "Fill standard deliverables").
- Leads on phones: "All details" on each card. Pipeline on phones: "Move" button on each card. OTP screen fits phones.

## Lead interest (Hot / Warm / Cold) + "back on website" flag
- New migration `0012_lead_interest.sql` (adds `interest`, `interest_note` to `lead_crm`). Apply: `npx.cmd wrangler d1 migrations apply kartheek-quotes --remote`. Until applied, everything still loads; only saving an interest returns "migration_needed".
- Set Interest (+ optional reason) in the lead drawer. Shown as a coloured tag on Leads, Pipeline cards and the drawer; filter row "Interest" on Leads.
- "Back on website" = lead in Contacted / Follow-up / Negotiation / Lost with website activity in the last 48 h that is after the last-contacted date. Such leads (and Hot leads) appear at the top of Overview > Needs attention.

## Phone notifications (installable app)

New leads, "lead is back on the website", daily digest (9 AM IST: follow-ups, shoots, payments due) and a "tomorrow's shoots" heads-up (6 PM IST) are pushed to your phone. Everything also lands in the bell inbox in the app.

One-time setup (PowerShell, use `npx.cmd`):

1. Apply the migration: `npx.cmd wrangler d1 migrations apply kartheek-quotes --remote` (adds 0013, plus 0010-0012 if not yet applied).
2. Make your keys: `node tools/gen-vapid.mjs` (prints a public and a private key; do not share the private one).
3. Add them as secrets to the Pages project:
   `npx.cmd wrangler pages secret put VAPID_PUBLIC_KEY --project-name <your-pages-project>` and the same for `VAPID_PRIVATE_KEY`.
4. Add the same two secrets to the cron worker, then redeploy it (it sends the daily reminders):
   `npx.cmd wrangler secret put VAPID_PUBLIC_KEY -c wrangler.cleanup.toml`, same for `VAPID_PRIVATE_KEY`, then `npx.cmd wrangler deploy -c wrangler.cleanup.toml`.
5. Deploy the site: `npx.cmd wrangler pages deploy`.
6. On your phone open Chrome, go to crm.kartheekphotography.com/crm/, sign in, menu, "Install app" (or "Add to Home screen"). Open the installed KP Studio app, go to Settings, "Phone notifications", tap **Enable on this device**, allow notifications, then **Send test**.

Optional: set `VAPID_SUBJECT` (e.g. `mailto:you@example.com`) if you want a different contact address in the push headers.

