-- CRM settings (payment details used in invoices and reminder emails) and quotation terms storage.
CREATE TABLE IF NOT EXISTS crm_settings (
  key TEXT PRIMARY KEY,
  value TEXT NOT NULL DEFAULT '',
  updated_at TEXT
);
-- Helpful indexes for the CRM lists
CREATE INDEX IF NOT EXISTS idx_clients_source ON clients(source_session_id);
CREATE INDEX IF NOT EXISTS idx_payments_received ON payments(received_on);
CREATE INDEX IF NOT EXISTS idx_booking_events_date ON booking_events(event_date);
