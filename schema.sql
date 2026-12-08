-- Stoked Coffee database (Cloudflare D1)
-- Run once: npx wrangler d1 execute stoked-db --remote --file=schema.sql

-- Everything the admin edits: menu items, ingredients, orders, expenses, pop-ups, settings.
CREATE TABLE IF NOT EXISTS docs (
  col     TEXT    NOT NULL,
  id      TEXT    NOT NULL,
  data    TEXT    NOT NULL,
  updated INTEGER NOT NULL,
  deleted INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (col, id)
);
CREATE INDEX IF NOT EXISTS docs_updated ON docs (updated);

-- People who want to know where the next pop-up lands.
CREATE TABLE IF NOT EXISTS signups (
  email   TEXT PRIMARY KEY,
  ig      TEXT,
  created INTEGER NOT NULL
);

-- "Host us" requests from cafes, events and brands.
CREATE TABLE IF NOT EXISTS inquiries (
  id      TEXT PRIMARY KEY,
  data    TEXT NOT NULL,
  created INTEGER NOT NULL,
  status  TEXT NOT NULL DEFAULT 'new'
);
