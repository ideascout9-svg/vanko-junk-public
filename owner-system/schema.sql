-- VANKO owner-system D1 schema. quotes: one row per website quote (customer, items, price, photo keys, email status).
CREATE TABLE IF NOT EXISTS quotes(
 id TEXT PRIMARY KEY, created_at TEXT NOT NULL, status TEXT NOT NULL DEFAULT 'new',
 name TEXT, mobile TEXT, email TEXT, city TEXT, building TEXT, floor TEXT,
 elevator TEXT, stairs_floors INTEGER, parking TEXT, carry_distance TEXT,
 preferred_date TEXT, urgency TEXT, items TEXT, price_status TEXT,
 total_cents INTEGER, quote_code TEXT, hazards TEXT, manual_review_items TEXT,
 message TEXT, photo_keys TEXT NOT NULL DEFAULT '[]', email_status TEXT NOT NULL DEFAULT 'pending'
);
-- Newest-first listing index for owner app.
CREATE INDEX IF NOT EXISTS idx_quotes_created ON quotes(created_at DESC);
-- rate_limits: per-IP hourly submission counters.
CREATE TABLE IF NOT EXISTS rate_limits(bucket TEXT PRIMARY KEY, count INTEGER NOT NULL, reset_at INTEGER NOT NULL);
