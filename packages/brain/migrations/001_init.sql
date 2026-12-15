-- Agency Brain v1. Works on Postgres 16 and on PGlite (embedded, for local dev).
-- Rule: store summaries and metadata, not full email bodies (DSGVO data minimisation).

CREATE TABLE IF NOT EXISTS clients (
  id          TEXT PRIMARY KEY,
  slug        TEXT UNIQUE NOT NULL,
  name        TEXT NOT NULL,
  contact     JSONB NOT NULL DEFAULT '{}',
  language    TEXT NOT NULL DEFAULT 'de',
  status      TEXT NOT NULL DEFAULT 'active',
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS leads (
  id          TEXT PRIMARY KEY,
  place_id    TEXT UNIQUE,
  name        TEXT NOT NULL,
  website     TEXT,
  niche       TEXT,
  city        TEXT,
  score       INTEGER,
  audit       JSONB,
  stage       TEXT NOT NULL DEFAULT 'new', -- new | audited | contacted | meeting | proposal | won | lost
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS projects (
  id          TEXT PRIMARY KEY,
  client_id   TEXT REFERENCES clients(id),
  type        TEXT NOT NULL,             -- landing_page | ads | video
  package     TEXT,
  status      TEXT NOT NULL DEFAULT 'planned',
  brief       JSONB NOT NULL DEFAULT '{}',
  budget_eur  NUMERIC,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS deliveries (
  id              TEXT PRIMARY KEY,       -- DEL-001
  project_id      TEXT REFERENCES projects(id),
  stage           TEXT NOT NULL DEFAULT 'input', -- input | building | qa | review | approved | delivered
  qa_status       TEXT,                    -- PASS | REVISE | HUMAN_REVIEW
  qa_report       JSONB,
  revision_count  INTEGER NOT NULL DEFAULT 0,
  preview_url     TEXT,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at      TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS tasks (
  id           TEXT PRIMARY KEY,
  owner_agent  TEXT NOT NULL,
  type         TEXT NOT NULL,
  payload      JSONB NOT NULL DEFAULT '{}',
  priority     INTEGER NOT NULL DEFAULT 5,  -- 1 = most urgent
  due          TIMESTAMPTZ,
  status       TEXT NOT NULL DEFAULT 'queued',
  result       JSONB,
  created_by   TEXT NOT NULL DEFAULT 'system',
  attempts     INTEGER NOT NULL DEFAULT 0,
  created_at   TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at   TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS tasks_queue_idx ON tasks (status, priority, created_at);

CREATE TABLE IF NOT EXISTS approvals (
  id            TEXT PRIMARY KEY,
  action        TEXT NOT NULL,
  payload       JSONB NOT NULL DEFAULT '{}',
  summary       TEXT NOT NULL,
  requested_by  TEXT NOT NULL,
  approver      TEXT NOT NULL,              -- tarek | ahmad
  status        TEXT NOT NULL DEFAULT 'pending',
  decided_by    TEXT,
  decided_at    TIMESTAMPTZ,
  task_id       TEXT,
  error         TEXT,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS artifacts (
  id          TEXT PRIMARY KEY,
  project_id  TEXT,
  task_id     TEXT,
  kind        TEXT NOT NULL,               -- copy | screenshot | pdf | csv | site | report
  path        TEXT NOT NULL,
  version     INTEGER NOT NULL DEFAULT 1,
  meta        JSONB NOT NULL DEFAULT '{}',
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS agent_runs (
  id             TEXT PRIMARY KEY,
  agent          TEXT NOT NULL,
  task_id        TEXT,
  model          TEXT,
  mode           TEXT NOT NULL,            -- claude | mock
  input_tokens   INTEGER NOT NULL DEFAULT 0,
  output_tokens  INTEGER NOT NULL DEFAULT 0,
  cache_read_tokens INTEGER NOT NULL DEFAULT 0,
  cost_usd       NUMERIC NOT NULL DEFAULT 0,
  status         TEXT NOT NULL,            -- ok | error | budget_exceeded
  duration_ms    INTEGER NOT NULL DEFAULT 0,
  error          TEXT,
  created_at     TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS daily_log (
  id          TEXT PRIMARY KEY,
  day         DATE NOT NULL DEFAULT CURRENT_DATE,
  agent       TEXT NOT NULL,
  summary     TEXT NOT NULL,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Messages the system sent (Telegram/voice). In mock mode this is the only place they go.
CREATE TABLE IF NOT EXISTS outbox (
  id          TEXT PRIMARY KEY,
  channel     TEXT NOT NULL,               -- telegram | voice
  recipient   TEXT NOT NULL,               -- tarek | ahmad
  body        TEXT NOT NULL,
  meta        JSONB NOT NULL DEFAULT '{}',
  sent        BOOLEAN NOT NULL DEFAULT false,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS counters (
  name   TEXT PRIMARY KEY,
  value  INTEGER NOT NULL
);
