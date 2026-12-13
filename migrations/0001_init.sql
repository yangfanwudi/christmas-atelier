-- Cloudflare D1 migration: Anonymous Christmas Tree & Fireplace Stocking Wall
CREATE TABLE IF NOT EXISTS trees (
  id TEXT PRIMARY KEY,
  owner_name TEXT NOT NULL,
  title TEXT NOT NULL,
  theme TEXT NOT NULL DEFAULT 'pine',
  unlock_at TEXT NOT NULL,
  owner_token_hash TEXT NOT NULL,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS ornaments (
  id TEXT PRIMARY KEY,
  tree_id TEXT NOT NULL,
  ornament_type TEXT NOT NULL,
  sender_name TEXT NOT NULL,
  is_anonymous INTEGER NOT NULL DEFAULT 1,
  hint TEXT NOT NULL DEFAULT '',
  message TEXT NOT NULL,
  melody TEXT NOT NULL DEFAULT 'silent_night',
  reply_tree_id TEXT NOT NULL DEFAULT '',
  is_public_after_unlock INTEGER NOT NULL DEFAULT 0,
  slot_index INTEGER NOT NULL,
  peeked_at TEXT,
  ip_hash TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL,
  FOREIGN KEY (tree_id) REFERENCES trees(id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_ornaments_tree_slot ON ornaments(tree_id, slot_index);
CREATE INDEX IF NOT EXISTS idx_ornaments_ip_time ON ornaments(ip_hash, created_at);
