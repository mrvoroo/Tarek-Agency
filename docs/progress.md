# Progress

## 15.12.2026: stopped here (Ahmad closed the laptop)

**Done**
- Planning docs `docs/00`–`04`, plus Ahmad's answers in `docs/04`.
- Skills adapted for the agency: `skills/agency-premium-web` (German template `landing-de`, German legal rules, one framework per project type) and `skills/agency-pro-video` (German and Arabic examples, Whisper word timing).
- Agency site `apps/agency-site`: German, placeholder name "Agenturname". TypeScript and `npm run build` pass. Checked on mobile and desktop: no sideways scroll, footer links to Impressum and Datenschutz, no external requests.

**Not done or open**
- `qa.py` was not run because Python Playwright is not installed on this machine.
- The site has the template's hero and sections. Next step: redesign the hero and at least two sections so it doesn't look like the template.
- Waiting on: agency name and domain, Impressum data and privacy text (Tarek), the lead webhook URL, a decision on Jarvis (Telegram or Tarek's German number), and more web and ads skills from Ahmad.

**Next (plan day 16.12)**
- Open the accounts (list in `docs/04`).
- Set up the Hetzner server with Docker Compose (Postgres, Caddy, core).
- Scaffold the repo: pnpm workspace, `apps/core`, `packages/brain`.
