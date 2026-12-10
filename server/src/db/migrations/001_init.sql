-- Schema. Timestamps are ISO-8601 UTC strings as produced by Date.prototype.toISOString()
-- (for example 2026-11-24T15:20:00.000Z). Money is stored as integer cents.

CREATE TABLE users (
  id    INTEGER PRIMARY KEY,
  name  TEXT NOT NULL,
  email TEXT NOT NULL UNIQUE
);

CREATE TABLE companies (
  id       INTEGER PRIMARY KEY,
  name     TEXT NOT NULL,
  industry TEXT NOT NULL,
  website  TEXT
);

CREATE TABLE contacts (
  id         INTEGER PRIMARY KEY,
  company_id INTEGER NOT NULL REFERENCES companies (id),
  name       TEXT NOT NULL,
  title      TEXT,
  email      TEXT
);

CREATE TABLE stages (
  id          INTEGER PRIMARY KEY,
  name        TEXT NOT NULL UNIQUE,
  position    INTEGER NOT NULL UNIQUE,
  probability INTEGER NOT NULL CHECK (probability BETWEEN 0 AND 100),
  kind        TEXT NOT NULL CHECK (kind IN ('open', 'won', 'lost'))
);

CREATE TABLE deals (
  id                  INTEGER PRIMARY KEY,
  title               TEXT NOT NULL,
  company_id          INTEGER NOT NULL REFERENCES companies (id),
  contact_id          INTEGER REFERENCES contacts (id),
  owner_id            INTEGER NOT NULL REFERENCES users (id),
  stage_id            INTEGER NOT NULL REFERENCES stages (id),
  amount_cents        INTEGER NOT NULL CHECK (amount_cents >= 0),
  expected_close_date TEXT CHECK (expected_close_date IS NULL OR expected_close_date GLOB '[0-9][0-9][0-9][0-9]-[0-9][0-9]-[0-9][0-9]'),
  stage_entered_at    TEXT NOT NULL CHECK (stage_entered_at GLOB '????-??-??T??:??:??.???Z'),
  closed_at           TEXT CHECK (closed_at IS NULL OR closed_at GLOB '????-??-??T??:??:??.???Z'),
  created_at          TEXT NOT NULL CHECK (created_at GLOB '????-??-??T??:??:??.???Z'),
  updated_at          TEXT NOT NULL CHECK (updated_at GLOB '????-??-??T??:??:??.???Z')
);

CREATE TABLE activities (
  id          INTEGER PRIMARY KEY,
  deal_id     INTEGER NOT NULL REFERENCES deals (id),
  user_id     INTEGER NOT NULL REFERENCES users (id),
  type        TEXT NOT NULL CHECK (type IN ('note', 'call', 'email', 'meeting')),
  body        TEXT NOT NULL,
  occurred_at TEXT NOT NULL CHECK (occurred_at GLOB '????-??-??T??:??:??.???Z'),
  created_at  TEXT NOT NULL CHECK (created_at GLOB '????-??-??T??:??:??.???Z')
);

CREATE INDEX deals_stage_id_idx ON deals (stage_id);
CREATE INDEX deals_owner_id_idx ON deals (owner_id);
CREATE INDEX deals_company_id_idx ON deals (company_id);
CREATE INDEX activities_deal_id_idx ON activities (deal_id);
