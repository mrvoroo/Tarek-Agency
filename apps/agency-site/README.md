# German lead-generation landing page (Next.js, Tailwind v4, Motion)

Same engine as `landing-ar`, switched to German, LTR and German legal basics: Impressum + Datenschutz pages,
self-hosted fonts, no tracking without consent, phone-or-email form with German number handling.

1. `npm install` (then commit the lock file)
2. Copy `.env.example` to `.env.local` and fill it in. Lead storage: `integrations/google-sheets.gs` or the agency webhook.
3. `npm run dev`, then open http://localhost:3000

Edit words in `content/site.ts`, colours in `app/globals.css` (`@theme`). Sections live in `app/page.tsx`.
Before launch: real Impressum data and a checked Datenschutzerklärung (from the owner), real domain, one test lead received.
Fonts: Inter and Instrument Serif, SIL Open Font License.
