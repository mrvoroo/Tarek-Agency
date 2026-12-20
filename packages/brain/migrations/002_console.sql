-- Console (apps/console): users with roles, the human review step, manager flags, HR records, email summaries, agent chat.
-- DSGVO: mail_summaries keeps a summary + metadata, never the full body. Salaries are entered by Tarek; payroll math stays with the accountant.

CREATE TABLE IF NOT EXISTS console_users (
  id          TEXT PRIMARY KEY,
  email       TEXT UNIQUE NOT NULL,
  name        TEXT NOT NULL,
  role        TEXT NOT NULL,               -- owner | admin | reviewer | developer | viewer
  pass_hash   TEXT NOT NULL,               -- scrypt
  active      BOOLEAN NOT NULL DEFAULT true,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- A staff member checks the agent's output before the final yes.
ALTER TABLE approvals ADD COLUMN IF NOT EXISTS reviewed_by TEXT;
ALTER TABLE approvals ADD COLUMN IF NOT EXISTS reviewed_at TIMESTAMPTZ;
ALTER TABLE approvals ADD COLUMN IF NOT EXISTS review_note TEXT;

CREATE TABLE IF NOT EXISTS manager_flags (
  id          TEXT PRIMARY KEY,
  agent       TEXT NOT NULL,
  severity    TEXT NOT NULL,               -- high | medium | low
  reason      TEXT NOT NULL,
  detail      TEXT NOT NULL,
  status      TEXT NOT NULL DEFAULT 'open', -- open | reported | resolved
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS manager_flags_open_idx ON manager_flags (status, agent);

CREATE TABLE IF NOT EXISTS agent_messages (
  id          TEXT PRIMARY KEY,
  agent       TEXT NOT NULL,
  sender      TEXT NOT NULL,               -- console user id or the agent
  body        TEXT NOT NULL,
  task_id     TEXT,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS employees (
  id             TEXT PRIMARY KEY,
  name           TEXT NOT NULL,
  title          TEXT,
  dept           TEXT,
  employment     TEXT NOT NULL,            -- Vollzeit | Teilzeit | Minijob | Werkstudent | Freelancer | Inhaber
  start_date     DATE,
  email          TEXT,
  user_id        TEXT REFERENCES console_users(id),
  gross_monthly  NUMERIC,                  -- entered by Tarek only
  vacation_days  INTEGER NOT NULL DEFAULT 0,
  status         TEXT NOT NULL DEFAULT 'active',
  created_at     TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS leave_requests (
  id           TEXT PRIMARY KEY,
  employee_id  TEXT NOT NULL REFERENCES employees(id),
  kind         TEXT NOT NULL,              -- Urlaub | Krank | Sonderurlaub | Homeoffice
  from_date    DATE NOT NULL,
  to_date      DATE NOT NULL,
  days         NUMERIC NOT NULL,
  status       TEXT NOT NULL DEFAULT 'pending',
  note         TEXT,
  decided_by   TEXT,
  created_at   TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Payslips come from the accountant / DATEV / Lexware as PDF. We only store the numbers they report and the file path.
CREATE TABLE IF NOT EXISTS payslips (
  id           TEXT PRIMARY KEY,
  employee_id  TEXT NOT NULL REFERENCES employees(id),
  month        TEXT NOT NULL,              -- 2027-02
  gross        NUMERIC,
  net          NUMERIC,
  status       TEXT NOT NULL DEFAULT 'waiting_accountant',
  file_path    TEXT,
  created_at   TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (employee_id, month)
);

CREATE TABLE IF NOT EXISTS mail_summaries (
  id           TEXT PRIMARY KEY,
  provider_id  TEXT UNIQUE,                -- Gmail message id
  from_name    TEXT,
  from_email   TEXT,
  subject      TEXT,
  summary      TEXT NOT NULL,
  category     TEXT NOT NULL,              -- lead | client | invoice | official | tools | spam
  priority     INTEGER NOT NULL DEFAULT 3,
  routed_to    TEXT,
  status       TEXT NOT NULL DEFAULT 'new',
  draft        TEXT,                       -- German reply draft (goes through approvals before sending)
  received_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
  created_at   TIMESTAMPTZ NOT NULL DEFAULT now()
);
