-- CRM core tables (section 7 of spec)
CREATE TABLE lead_crm (
  -- replaces the manual columns of the Google Sheet
  session_id TEXT PRIMARY KEY,
  lead_status TEXT NOT NULL DEFAULT 'New'
    CHECK (lead_status IN ('New','Contacted','Follow-up','Negotiation','Booked','Lost','Not Interested')),
  next_follow_up TEXT,
  next_contact_date TEXT,
  last_contacted_date TEXT,
  follow_up_count INTEGER DEFAULT 0,
  follow_up_notes TEXT,
  booking_value INTEGER,
  lost_reason TEXT,
  client_id TEXT,
  updated_at TEXT
);

CREATE TABLE clients (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  partner_name TEXT,
  phone TEXT,
  email TEXT,
  city TEXT,
  source_session_id TEXT,
  notes TEXT,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TEXT
);

CREATE TABLE bookings (
  id TEXT PRIMARY KEY,
  client_id TEXT NOT NULL REFERENCES clients(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  event_type TEXT DEFAULT 'Wedding',
  status TEXT NOT NULL DEFAULT 'booked' CHECK (status IN ('booked','in_progress','completed','cancelled')),
  booked_on TEXT,
  final_quote_id TEXT,
  agreed_total INTEGER NOT NULL DEFAULT 0,
  discount_total INTEGER DEFAULT 0,
  notes TEXT,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TEXT
);
CREATE INDEX IF NOT EXISTS idx_bookings_client ON bookings(client_id);

CREATE TABLE crm_quotes (
  id TEXT PRIMARY KEY,
  client_id TEXT,
  booking_id TEXT,
  session_id TEXT,
  source_quote_id TEXT,
  version INTEGER NOT NULL DEFAULT 1,
  status TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft','sent','accepted','rejected','superseded')),
  event_date TEXT,
  lines_json TEXT NOT NULL,
  subtotal INTEGER NOT NULL,
  discount_type TEXT DEFAULT 'none' CHECK (discount_type IN ('none','flat','percent')),
  discount_value INTEGER DEFAULT 0,
  discount_amount INTEGER DEFAULT 0,
  discount_reason TEXT,
  total INTEGER NOT NULL,
  notes TEXT,
  pdf_key TEXT,
  sent_at TEXT,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TEXT
);
CREATE INDEX IF NOT EXISTS idx_crm_quotes_client ON crm_quotes(client_id);
CREATE INDEX IF NOT EXISTS idx_crm_quotes_booking ON crm_quotes(booking_id);
CREATE INDEX IF NOT EXISTS idx_crm_quotes_session ON crm_quotes(session_id);

CREATE TABLE booking_events (
  id TEXT PRIMARY KEY,
  booking_id TEXT NOT NULL REFERENCES bookings(id) ON DELETE CASCADE,
  event_key TEXT,
  title TEXT NOT NULL,
  event_date TEXT,
  start_time TEXT,
  venue TEXT,
  city TEXT,
  team_notes TEXT,
  status TEXT DEFAULT 'planned' CHECK (status IN ('planned','done','cancelled')),
  sort_order INTEGER DEFAULT 0
);
CREATE INDEX IF NOT EXISTS idx_booking_events_booking ON booking_events(booking_id);

CREATE TABLE booking_costs (
  id TEXT PRIMARY KEY,
  booking_id TEXT NOT NULL REFERENCES bookings(id) ON DELETE CASCADE,
  event_id TEXT,
  component TEXT NOT NULL CHECK (component IN
    ('albums','primary_team','secondary_team','travelling','live','led_screens','editing','other')),
  label TEXT,
  planned_amount INTEGER DEFAULT 0,
  actual_amount INTEGER,
  payee TEXT,
  paid_on TEXT,
  notes TEXT
);
CREATE INDEX IF NOT EXISTS idx_booking_costs_booking ON booking_costs(booking_id);

CREATE TABLE payment_milestones (
  id TEXT PRIMARY KEY,
  booking_id TEXT NOT NULL REFERENCES bookings(id) ON DELETE CASCADE,
  label TEXT NOT NULL,
  due_date TEXT,
  amount INTEGER NOT NULL,
  sort_order INTEGER DEFAULT 0
);
CREATE INDEX IF NOT EXISTS idx_payment_milestones_booking ON payment_milestones(booking_id);

CREATE TABLE payments (
  id TEXT PRIMARY KEY,
  booking_id TEXT NOT NULL REFERENCES bookings(id) ON DELETE CASCADE,
  milestone_id TEXT,
  received_on TEXT NOT NULL,
  amount INTEGER NOT NULL,
  mode TEXT,
  reference TEXT,
  note TEXT,
  invoice_id TEXT,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS idx_payments_booking ON payments(booking_id);

CREATE TABLE invoice_counters (
  day TEXT PRIMARY KEY,      -- DDMM of invoice date
  last_seq INTEGER NOT NULL
);

CREATE TABLE invoices (
  id TEXT PRIMARY KEY,
  number TEXT NOT NULL UNIQUE,  -- e.g. KP0906-01
  booking_id TEXT,
  client_id TEXT,
  issued_on TEXT NOT NULL,
  due_date TEXT,
  event_label TEXT,
  billed_name TEXT NOT NULL,
  billed_city TEXT,
  billed_phone TEXT,
  billed_email TEXT,
  total_amount INTEGER NOT NULL,
  discount_amount INTEGER DEFAULT 0,
  paid_amount INTEGER NOT NULL DEFAULT 0,
  amount_due INTEGER NOT NULL,
  invoice_amount INTEGER NOT NULL,
  notes TEXT,
  status TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft','sent','paid','void')),
  snapshot_json TEXT NOT NULL,
  pdf_key TEXT,
  sent_at TEXT,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TEXT
);
CREATE INDEX IF NOT EXISTS idx_invoices_booking ON invoices(booking_id);
CREATE INDEX IF NOT EXISTS idx_invoices_client ON invoices(client_id);
CREATE INDEX IF NOT EXISTS idx_invoices_status ON invoices(status);
CREATE INDEX IF NOT EXISTS idx_invoices_issued ON invoices(issued_on);

CREATE TABLE deliverables (
  id TEXT PRIMARY KEY,
  booking_id TEXT NOT NULL REFERENCES bookings(id) ON DELETE CASCADE,
  event_id TEXT,
  kind TEXT,
  title TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','in_progress','ready','delivered')),
  due_date TEXT,
  delivered_on TEXT,
  link_url TEXT,
  assignee TEXT,
  notes TEXT,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TEXT
);
CREATE INDEX IF NOT EXISTS idx_deliverables_booking ON deliverables(booking_id);

CREATE TABLE email_log (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  to_email TEXT NOT NULL,
  kind TEXT NOT NULL,
  subject TEXT,
  related_type TEXT,
  related_id TEXT,
  resend_id TEXT,
  status TEXT NOT NULL CHECK (status IN ('sent','failed')),
  error TEXT,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS idx_email_log_related ON email_log(related_type, related_id);

CREATE TABLE crm_notes (
  id TEXT PRIMARY KEY,
  entity_type TEXT NOT NULL,
  entity_id TEXT NOT NULL,
  body TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS idx_crm_notes_entity ON crm_notes(entity_type, entity_id);