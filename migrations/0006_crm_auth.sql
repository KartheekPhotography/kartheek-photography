-- CRM authentication tables
CREATE TABLE auth_otps (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  email TEXT NOT NULL,
  code_hash TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  expires_at TEXT NOT NULL,
  attempts INTEGER NOT NULL DEFAULT 0,
  used_at TEXT,
  ip_hash TEXT
);
CREATE INDEX IF NOT EXISTS idx_auth_otps_email ON auth_otps(email, expires_at);

CREATE TABLE auth_sessions (
  id TEXT PRIMARY KEY,          -- SHA-256 of the cookie token
  email TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  last_seen_at TEXT NOT NULL,
  expires_at TEXT NOT NULL,
  ip_hash TEXT,
  user_agent TEXT,
  revoked_at TEXT
);
CREATE INDEX IF NOT EXISTS idx_auth_sessions_email ON auth_sessions(email);

CREATE TABLE auth_rate_limits (
  key TEXT PRIMARY KEY,         -- "req:<ip>" or "enter:<ip>" or "api:<ip>"
  count INTEGER NOT NULL,
  window_start TEXT NOT NULL,
  blocked_until TEXT
);

CREATE TABLE audit_log (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  actor TEXT,                   -- email or 'system'
  action TEXT NOT NULL,         -- login_send, login_verify, logout, delete_lead, delete_client, send_quotation, send_invoice, send_reminder, send_drive_link
  entity TEXT,                  -- lead, client, booking, quotation, invoice, etc.
  entity_id TEXT,
  detail_json TEXT              -- JSON with counts, etc. (no PII)
);
CREATE INDEX IF NOT EXISTS idx_audit_log_at ON audit_log(at);
CREATE INDEX IF NOT EXISTS idx_audit_log_actor ON audit_log(actor);