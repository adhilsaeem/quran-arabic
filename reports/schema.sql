-- One row per problem report sent from a lesson card.
CREATE TABLE IF NOT EXISTS reports (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  created INTEGER NOT NULL,          -- ms since epoch
  updated INTEGER NOT NULL,
  status TEXT NOT NULL DEFAULT 'open', -- open | doing | fixed | dismissed
  reason TEXT NOT NULL,              -- meaning | arabic | audio | translation | answer | other
  message TEXT NOT NULL DEFAULT '',
  card TEXT NOT NULL,                -- JSON snapshot of the card (type, Arabic, meaning, verse ref, word ids…)
  place TEXT NOT NULL DEFAULT '',    -- play | practice
  lesson TEXT NOT NULL DEFAULT '',   -- lesson id(s) of the set
  lang TEXT NOT NULL DEFAULT '',     -- en | ml
  app TEXT NOT NULL DEFAULT '',      -- build id of the app
  ua TEXT NOT NULL DEFAULT '',
  origin TEXT NOT NULL DEFAULT '',
  who TEXT NOT NULL DEFAULT '',      -- sha-256 of IP + day (rate limit only; not reversible to a person)
  note TEXT NOT NULL DEFAULT ''      -- admin's note
);
CREATE INDEX IF NOT EXISTS reports_status ON reports (status, created);
CREATE INDEX IF NOT EXISTS reports_who ON reports (who, created);
-- Switches the admin controls (e.g. reports_enabled = "1" / "0").
CREATE TABLE IF NOT EXISTS settings (key TEXT PRIMARY KEY, value TEXT NOT NULL);
-- The admin's devices that get a notification for each new report.
CREATE TABLE IF NOT EXISTS admin_subs (
  id TEXT PRIMARY KEY,               -- sha-256 of the endpoint
  sub TEXT NOT NULL,                 -- PushSubscription JSON
  label TEXT NOT NULL DEFAULT '',    -- e.g. "Firefox on Linux"
  created INTEGER NOT NULL
);
