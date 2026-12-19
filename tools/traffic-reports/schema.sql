-- Keep delivery guards and a single health check, never individual HTTP requests.
CREATE TABLE IF NOT EXISTS reports (
  kind TEXT PRIMARY KEY,
  next_at INTEGER NOT NULL,
  completed INTEGER,
  status TEXT NOT NULL
);
