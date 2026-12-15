---
name: agency-premium-web
description: "Agency premium websites for any client niche. Use when the Web Builder agent builds or improves a website, landing page or lead-generation page for a German client (German, LTR, DSGVO) or an Arabic one (RTL) in React/Next.js: modern design, animation, 3D, shadcn, Tailwind, GSAP, Lenis, R3F, lead forms, WhatsApp, tracking. Includes ready German and Arabic landing templates, a framework matrix per project type, and a QA script."
---

# Agency Premium Web UI Playbook

> Adapted for Tarek Agency from Ahmad's premium web skill. Same engine, motion rules and QA; new: German template,
> German legal rules (section 0), a framework matrix per project type, and generic (not niche-specific) examples.

Goal: sites that look custom and alive, load fast, are legally clean in Germany, and bring the owner real leads.
Client-facing text: German (Sie-Form) unless the client's audience is Arabic. Notes to Ahmad: Egyptian Arabic.

## 0. Agency rules (Germany)

Read `references/germany-dsgvo.md` before any German site. Short version, all mandatory:
- Impressum page (§5 DDG) and Datenschutzerklärung, linked from every page footer. Real data comes from the owner (Tarek).
- Fonts self-hosted (fontsource). No Google Fonts CDN, no external icon CDNs.
- No analytics, pixels or embeds (YouTube, Maps) before consent. Add a consent banner first if tracking is needed.
- WCAG 2.1 AA (the hard rules in section 5 cover most of it).
- Licensed images only; AI-generated images marked as such (EU AI Act Art. 50).
- Nothing is published without the owner's approval (`approvals` table, see `docs/01-architecture.md`).

Pick the framework with `references/frameworks.md` (one framework per project type).

## 1. Choose the path

| Request | Path |
|---|---|
| Landing page, ads page, booking or lead page | Start from `templates/landing-de/` (German) or `templates/landing-ar/` (Arabic), section 2, and read `references/conversion.md` |
| Company site, portfolio, product showcase | Copy the same template for its foundation (fonts, RTL, SEO, form), then add pages and design new sections |
| Dashboard or web app | Fresh `create-next-app` + shadcn/ui; sections 3, 5 and 6 still apply |
| Improving an existing site | Keep its stack. Run `scripts/qa.py` first, fix what fails, then restyle |

Any Arabic page: read `references/arabic-rtl.md`. Choosing a component library: read `references/libraries.md`.

## 2. The landing template

A working Next.js + Tailwind v4 + Motion page: animated hero with no 3D library, pain, steps, verification, optional proof,
FAQ, validated form, WhatsApp, sticky phone button, ad-source capture, tracking events, SEO files and a privacy page.

1. Copy `templates/landing-de` (or `landing-ar`) into the project folder and run `npm install` (`npm ci` for `landing-ar`).
2. Rewrite `content/site.ts` for this business. The example text (a trade business / a showroom) is only an example. Ask for the real facts; never fill a gap with an invented claim.
3. Set brand colours in `@theme` in `app/globals.css` (the hero reads them too). Update `app/icon.svg` and `themeColor`.
4. **Make it theirs.** Two clients must not receive the same page in different colours: change the hero art or use real photos of
   the business, choose fonts that fit, and redesign at least two sections around this business's own material.
5. Connect leads: the agency webhook (agency-core `/forms/lead`), `integrations/google-sheets.gs`, or any CRM webhook through `.env.local`. Without it the form
   reports failure on purpose, because a fake success loses real customers.
6. Run the checks in section 6, then send one test lead and confirm the owner received it.

This Next.js version may be newer than your knowledge: before using an API you are unsure of, read `node_modules/next/dist/docs/`.

## 3. Stack: one engine per job

- Next.js App Router, TypeScript, Tailwind v4 tokens, shadcn/ui for accessible primitives.
- Motion: component entrances, hover, layout changes.
- GSAP + ScrollTrigger: pinned scroll stories and timelines only.
- Lenis: smooth scroll for showcase sites; leave it out of lead pages.
- React Three Fiber + drei: only when there is a real 3D object to show. For atmosphere use a small shader, like the template's hero.

Tested starting points in `templates/recipes/` (install lines are at the top of each file):
`SmoothScroll.tsx` (Lenis + GSAP on one clock), `PinnedStory.tsx` (pinned panels), `Hero3D.tsx` (GLB model on a lit stage).

## 4. Design process

1. Collect: goal, audience, languages, brand assets, real photos, two sites they like and what they like in them.
2. Write the words first. Layout follows content.
3. Choose one direction that comes from the subject itself (its materials, places, tools) and say it in a sentence. Avoid the
   defaults that make pages look generated: purple gradients on black, glass cards everywhere, emoji icons, three identical
   icon cards, centred everything.
4. Set tokens: colours, two fonts, radius, spacing. Spend boldness in one place, the signature moment, and keep the rest quiet.
5. Show the user the hero on phone and desktop. Get approval, then build the remaining sections.
6. Add motion in this order: feedback (hover, press, focus), section entrances, the signature moment. One heavy effect per page.

## 5. Hard rules

- Content is visible without JavaScript and without scrolling; motion only enhances it. Honour `prefers-reduced-motion`.
- Animate `transform` and `opacity` only. Clean up GSAP (`useGSAP`), Lenis, observers and WebGL on unmount.
- 3D/WebGL: lazy-load, cap dpr at 1.5, pause offscreen, show a static poster on weak devices or data saver.
- In R3F, mutate refs inside `useFrame`; never call setState there.
- `'use client'` only on the interactive leaves. `next/image` with sizes; self-hosted fonts with only the needed subsets.
- Text contrast 4.5:1 (3:1 for large text), visible focus, labels on every field, touch targets 44px or more.
- Validate forms on the server. Secrets stay in environment variables, never in client code or the repo.
- No invented testimonials, numbers, logos or fake urgency.

## 6. Check before delivery

`npm run build && npx next start`, then `python3 scripts/qa.py http://localhost:3000`.
It checks four screen sizes, sideways scroll, console errors, contrast on solid backgrounds, labels, touch targets, RTL, reduced
motion and no-JavaScript. Then open the screenshots and judge them yourself: the script cannot see ugly, and it cannot judge
text over images.

- [ ] qa.py passes, and the phone screenshots look designed rather than squeezed
- [ ] Test lead received by the owner; WhatsApp opens the right number
- [ ] Every claim confirmed by the owner; privacy text reviewed
- [ ] Real domain set, share image added, tracking events seen once
- [ ] Performance checked on the live URL with PageSpeed Insights, mobile tab
- [ ] Licences of any paid or Commons Clause components confirmed
- [ ] Owner told how to change text, number and colours, and what hosting costs

Tell the user plainly what they must supply: logo, photos, number, domain, hosting account, and who will answer the leads.
