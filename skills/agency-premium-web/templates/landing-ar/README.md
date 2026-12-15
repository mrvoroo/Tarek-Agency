# Arabic lead-generation landing page (Next.js, Tailwind v4, Motion)

1. `npm ci`
2. Copy `.env.example` to `.env.local` and fill it in. Lead storage: `integrations/google-sheets.gs`.
3. `npm run dev`, then open http://localhost:3000

Edit words in `content/site.ts`, colours in `app/globals.css` (`@theme`). Sections live in `app/page.tsx`.
Deploy to any Node host that runs Next.js (the form needs the server route, so a static export will not work).
Before launch: real domain, WhatsApp number, privacy text reviewed, one test lead received, share image `app/opengraph-image.png` (1200x630).
Fonts: Cairo and El Messiri, SIL Open Font License.
