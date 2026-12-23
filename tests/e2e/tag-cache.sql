-- OpenNext creates this table during a deploy, but its local preview does so only in the default folder.
CREATE TABLE revalidations (
  tag TEXT NOT NULL,
  revalidatedAt INTEGER NOT NULL,
  stale INTEGER,
  expire INTEGER DEFAULT NULL,
  UNIQUE (tag) ON CONFLICT REPLACE
);
