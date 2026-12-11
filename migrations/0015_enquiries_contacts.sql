-- Enquiries logged by hand (Instagram, WhatsApp, call, referral) and extra contact numbers / emails per lead.
-- channel: where the couple first contacted us. NULL = the website quote builder.
ALTER TABLE lead_crm ADD COLUMN channel TEXT;
-- The number / email WhatsApp, calls, quotes, invoices and the term sheet use. NULL = the one the couple gave first.
ALTER TABLE lead_crm ADD COLUMN main_phone TEXT;
ALTER TABLE lead_crm ADD COLUMN main_email TEXT;
-- Extra numbers and emails (father, groom, a new WhatsApp...). removed_at set = kept under "Previous contacts" (still used to recognise the couple).
CREATE TABLE IF NOT EXISTS lead_contacts (
  id TEXT PRIMARY KEY,
  session_id TEXT NOT NULL,
  kind TEXT NOT NULL CHECK (kind IN ('phone','email')),
  value TEXT NOT NULL,
  who TEXT,
  name TEXT,
  removed_at TEXT,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TEXT
);
CREATE INDEX IF NOT EXISTS idx_lead_contacts_session ON lead_contacts(session_id);
