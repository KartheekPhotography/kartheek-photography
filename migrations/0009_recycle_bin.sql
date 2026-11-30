-- Recycle bin: deleted leads, couples, invoices and quotations are kept here (as a snapshot) until you delete them permanently.
CREATE TABLE IF NOT EXISTS recycle_bin (
  id TEXT PRIMARY KEY,
  kind TEXT NOT NULL,            -- lead | couple | invoice | quotation
  label TEXT NOT NULL,
  sub TEXT,
  item_count INTEGER NOT NULL DEFAULT 1,
  data TEXT NOT NULL,            -- JSON snapshot {table: [rows]}
  deleted_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS idx_recycle_bin_kind ON recycle_bin (kind, deleted_at);
