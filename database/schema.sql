CREATE TABLE IF NOT EXISTS config (
    key TEXT PRIMARY KEY,
    value TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS interns (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    email TEXT,
    pin_hash TEXT NOT NULL,
    department TEXT,
    status TEXT DEFAULT 'ACTIVE', -- 'ACTIVE', 'LEAVE'
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    synced INTEGER DEFAULT 0
);

CREATE TABLE IF NOT EXISTS attendance (
    id TEXT PRIMARY KEY,
    intern_id TEXT NOT NULL,
    type TEXT NOT NULL CHECK (type IN ('CLOCK_IN', 'CLOCK_OUT')),
    timestamp DATETIME DEFAULT CURRENT_TIMESTAMP,
    status TEXT NOT NULL, -- e.g., 'ON_TIME', 'LATE', 'EARLY'
    manual INTEGER DEFAULT 0, -- 0 for terminal, 1 for manual entry
    synced INTEGER DEFAULT 0,
    FOREIGN KEY (intern_id) REFERENCES interns(id)
);

CREATE TABLE IF NOT EXISTS logs (
    id TEXT PRIMARY KEY,
    timestamp DATETIME DEFAULT CURRENT_TIMESTAMP,
    event_type TEXT NOT NULL,
    details TEXT,
    previous_hash TEXT,
    current_hash TEXT NOT NULL,
    synced INTEGER DEFAULT 0
);

CREATE TABLE IF NOT EXISTS email_queue (
    id TEXT PRIMARY KEY,
    to_email TEXT NOT NULL,
    subject TEXT NOT NULL,
    body TEXT NOT NULL,
    status TEXT DEFAULT 'PENDING',
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    attempts INTEGER DEFAULT 0
);
