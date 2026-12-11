-- One row per push subscription (a browser or installed app on one device).
CREATE TABLE IF NOT EXISTS subs (
  id TEXT PRIMARY KEY,          -- sha-256 of the endpoint
  sub TEXT NOT NULL,            -- PushSubscription JSON (endpoint + keys)
  tz TEXT NOT NULL,             -- IANA time zone of the device
  practice TEXT,                -- "HH:MM" local, or NULL when off
  morning TEXT,
  evening TEXT,
  goal_day TEXT,                -- local date the daily goal was met (skip practice reminder)
  sent TEXT NOT NULL DEFAULT '{}', -- {"practice":"YYYY-MM-DD", ...} last sent local date per kind
  fails INTEGER NOT NULL DEFAULT 0,
  updated INTEGER NOT NULL
);
