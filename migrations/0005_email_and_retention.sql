-- Add email columns to existing tables and remove 90-day retention (D4)
ALTER TABLE quotes ADD COLUMN customer_email TEXT;
ALTER TABLE quote_sessions ADD COLUMN customer_email TEXT;

-- Remove retention: set expires_at to far future for existing and new rows
UPDATE quotes SET expires_at = '9999-12-31 00:00:00' WHERE expires_at IS NOT NULL;
-- The +90 days logic in quote.js will be removed in the code change.
-- cleanup-worker.js cleanupExpired() will be made a no-op (kept for inactivity cron).

-- Index for email lookups
CREATE INDEX IF NOT EXISTS idx_quotes_customer_email ON quotes(customer_email);
CREATE INDEX IF NOT EXISTS idx_quote_sessions_customer_email ON quote_sessions(customer_email);