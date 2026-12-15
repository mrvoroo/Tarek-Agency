# Progress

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
