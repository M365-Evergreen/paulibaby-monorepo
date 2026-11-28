CREATE TABLE IF NOT EXISTS packages (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL UNIQUE,
  version TEXT NOT NULL,
  path TEXT NOT NULL,
  description TEXT,
  private INTEGER NOT NULL DEFAULT 1 CHECK (private IN (0, 1)),
  dependencies TEXT NOT NULL DEFAULT '{}' CHECK (json_valid(dependencies)),
  synced_at TEXT NOT NULL DEFAULT (datetime('now')),
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now')),
  created_by TEXT,
  updated_by TEXT
);

CREATE INDEX IF NOT EXISTS idx_packages_name ON packages(name);

CREATE TRIGGER IF NOT EXISTS trg_packages_updated_at
AFTER UPDATE ON packages
FOR EACH ROW
WHEN NEW.updated_at = OLD.updated_at
BEGIN
  UPDATE packages SET updated_at = datetime('now') WHERE id = NEW.id;
END;
