-- Accounts (username + name, no password), their saved progress, sign-in sessions and failed-attempt counts.
CREATE TABLE IF NOT EXISTS users (
  username TEXT PRIMARY KEY,        -- lowercase, 3-20 of a-z 0-9 _ .
  name TEXT NOT NULL,               -- as typed, shown back
  name_key TEXT NOT NULL,           -- normalised name, checked at sign in
  created INTEGER NOT NULL,
  state TEXT,                       -- progress JSON (null until first save)
  rev INTEGER NOT NULL DEFAULT 0,   -- bumps on every save; a save names the rev it was based on
  updated INTEGER NOT NULL DEFAULT 0
);
CREATE TABLE IF NOT EXISTS sessions (
  token_hash TEXT PRIMARY KEY,      -- SHA-256 of the token the device keeps
  username TEXT NOT NULL,
  created INTEGER NOT NULL,
  seen INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS sessions_user ON sessions(username);
CREATE TABLE IF NOT EXISTS attempts (
  k TEXT NOT NULL,                  -- 'ip:<hash>', 'user:<name>' or 'reg:<hash>'
  at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS attempts_k ON attempts(k, at);
