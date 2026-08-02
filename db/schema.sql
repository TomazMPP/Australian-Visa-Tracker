-- Australian Visa Tracker — SQLite schema
-- Applied idempotently on every connection open (see lib/db.ts) and by
-- scripts/migrate.mjs. IDs match the legacy Supabase database so that
-- existing /visa/:id and /category/:id URLs keep working.

PRAGMA journal_mode = WAL;

CREATE TABLE IF NOT EXISTS visa_categories (
    id          INTEGER PRIMARY KEY,
    name        TEXT NOT NULL UNIQUE,
    slug        TEXT NOT NULL UNIQUE,
    description TEXT NOT NULL DEFAULT '',
    sort_order  INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS visa_types (
    id          INTEGER PRIMARY KEY,
    code        TEXT NOT NULL,
    name        TEXT NOT NULL,
    category_id INTEGER NOT NULL REFERENCES visa_categories(id),
    UNIQUE (code, name)
);

CREATE INDEX IF NOT EXISTS idx_visa_types_category ON visa_types (category_id);

CREATE TABLE IF NOT EXISTS visa_streams (
    id           INTEGER PRIMARY KEY,
    visa_type_id INTEGER NOT NULL REFERENCES visa_types(id),
    name         TEXT NOT NULL,
    UNIQUE (visa_type_id, name)
);

CREATE TABLE IF NOT EXISTS processing_times (
    id             INTEGER PRIMARY KEY,
    visa_type_id   INTEGER NOT NULL REFERENCES visa_types(id),
    visa_stream_id INTEGER REFERENCES visa_streams(id),
    percent_50     INTEGER NOT NULL,
    percent_90     INTEGER NOT NULL,
    -- Quartiles the Home Affairs API also publishes; the legacy scraper
    -- discarded them, so rows imported from the old database are NULL here.
    percent_25     INTEGER,
    percent_75     INTEGER,
    collected_at   TEXT NOT NULL -- ISO 8601, UTC
);

CREATE INDEX IF NOT EXISTS idx_pt_lookup
    ON processing_times (visa_type_id, visa_stream_id, collected_at DESC);

CREATE INDEX IF NOT EXISTS idx_pt_collected ON processing_times (collected_at);
