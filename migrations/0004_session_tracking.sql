-- One CRM record per browser session, with individual quote IDs linked to it.
ALTER TABLE quotes ADD COLUMN session_id TEXT;

CREATE TABLE IF NOT EXISTS quote_sessions (
  session_id TEXT PRIMARY KEY,
  customer_name TEXT NOT NULL,
  customer_phone TEXT NOT NULL,
  event_location TEXT NOT NULL,
  first_seen_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  last_activity_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  quote_count INTEGER NOT NULL DEFAULT 0,
  build_count INTEGER NOT NULL DEFAULT 0,
  download_count INTEGER NOT NULL DEFAULT 0,
  inactivity_count INTEGER NOT NULL DEFAULT 0,
  quote_ids_json TEXT NOT NULL DEFAULT '[]',
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS quote_session_events (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  session_id TEXT NOT NULL,
  quote_id TEXT NOT NULL,
  event_type TEXT NOT NULL CHECK (event_type IN ('build','download','inactive')),
  revision INTEGER NOT NULL DEFAULT 1,
  amount INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (session_id) REFERENCES quote_sessions(session_id) ON DELETE CASCADE
);
CREATE INDEX IF NOT EXISTS idx_quote_sessions_last_activity ON quote_sessions(last_activity_at);
CREATE INDEX IF NOT EXISTS idx_quote_session_events_session ON quote_session_events(session_id, created_at);
CREATE INDEX IF NOT EXISTS idx_quotes_session_id ON quotes(session_id);
