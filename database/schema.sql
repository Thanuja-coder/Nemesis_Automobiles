PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS users (
    role TEXT PRIMARY KEY,
    salt TEXT NOT NULL,
    digest TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS suppliers (
    id INTEGER PRIMARY KEY,
    reg TEXT UNIQUE NOT NULL,
    data TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS history (
    id INTEGER PRIMARY KEY,
    sid INTEGER REFERENCES suppliers(id),
    at TEXT NOT NULL,
    snapshot TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS supplier_events ON history(sid, id);
