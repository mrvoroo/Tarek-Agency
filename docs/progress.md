# Progress

## 20.12.2026: deploy from the repo
- The server deploys `main` by itself every 2 minutes (`infra/deploy.sh`, systemd timer): build, health check, automatic rollback.
- CI on every PR: tests, typecheck, console build, Docker image, Caddyfile, compose.
- Fixed: Caddy didn't start when `ACME_EMAIL` was empty; `set-telegram-webhook.sh` broke on `BRIEFING_CRON`.
- Bootstrap now creates Tarek's console login and `CONSOLE_SECRET`.
- Checked here: agency-core on real Postgres 16 (migrations, console login, state). Waiting on Tarek: server, domain, keys (`docs/06-go-live.md`).

## 15.12.2026 (evening): the console (agency OS) + the interactive office

**Built and tested (21 tests pass, console builds, live login checked against agency-core)**
- `apps/console`: dashboard, office (reference art cleaned and upscaled, live overlays, zoom per department, moving agents, ops TV), Jarvis chat, chat with any agent, review gate, email portal (summaries only), departments in workflow order, tasks, Manager page, employees, leave, payroll records (no tax math), users and roles, integrations with a slot for every missing key, step-by-step guide with screenshots.
- `apps/core`: `/console/api/*` (login, state, review check → final approval, instructions as tasks, manager report), serves the built console at `/console/`, Manager checks every 15 minutes.
- `packages/brain`: migration `002_console.sql` (console users, reviewed_by on approvals, manager flags, agent messages, employees, leave, payslips, mail summaries).
- Docker builds the console; Caddy serves it on `app.<domain>`.

**Next (phase 2)**: Gmail into the email portal, HR saved to the DB from the console, user management from the screen, 4K art per department.

## 15.12.2026 (afternoon): the system runs locally without any keys

**Built and tested (15 tests pass, `npm run demo` passes)**
- `packages/brain`: tables + task queue + approvals. Postgres in production, embedded PGlite on the laptop.
- `packages/agents`: Claude Agent SDK runner (model per agent, per-run and daily budgets, workspace-only writes, allow-listed shell), brain MCP tools (`create_task`, `request_approval`, `needs_information`, `log`, `save_artifact`).
- `apps/core`: API, worker, 08:00 briefing (Telegram text + ElevenLabs voice note), Telegram bot (`/brief`, `/tasks`, `/approvals`, `/spend`, `/new`, ✅/❌ buttons), Jarvis server tools, lead form endpoints.
- `packages/tools`: brief + Readiness Gate, site scaffold from the skill template, static build, Playwright QA.
- Pipeline: brief → Web Builder → build → QA → approval → preview. Ran it on the dentist demo: QA PASS, preview published.
- `Dockerfile` + `docker-compose.yml` + `infra/bootstrap-hetzner.sh` (one command on a new server).
- `agents/*/CLAUDE.md` + `skills.json`, `npm run sync-skills`.
- `docs/03-costs.md`: lean plan.

**Untested (needs keys)**
- Real runs with the Claude key (copy, design, visual QA review).
- Real Telegram (the token + both chat IDs).
- ElevenLabs voice.
- Docker on a real server (Docker isn't installed on the laptop).

**Waiting on Tarek** (reminder 16.12, 9 AM)
- The accounts.
- The agency name and domain.
- Impressum data.
- Jarvis: Telegram only, or calls to his German number.

**Next**
- Inbox Agent (Gmail).
- Marketing Agent (Campaign Package + CSV), once Ahmad sends the ads skills.
- Redesign the agency site's hero.
- The skills marked "احنا" in `skills/README.md`.
