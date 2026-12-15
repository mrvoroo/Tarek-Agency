# One framework per project type

Ahmad's rule: several frameworks, each matched to a project type. Pick from this table and write the choice and the
reason in `clients/<slug>/delivery.md`. Rows marked "slot" wait for a dedicated skill from Ahmad.

| Project type | Framework | Why | Hosting | Status |
|---|---|---|---|---|
| Lead / ads landing page (1 page, form) | **Next.js + Tailwind v4 + Motion** (`templates/landing-de`) | Server route for the form, fast, tested template | Node host (agency server) | ready |
| Brand showcase, 3D product, scroll story | **Next.js + R3F/drei + GSAP + Lenis** (`templates/recipes/`) | One signature 3D/scroll moment | Node host | ready (recipes) |
| Small business site, 3–10 pages, mostly static, SEO, cheap hosting | **Astro + Tailwind** (React islands for the form) | Ships almost no JS, Lighthouse 95+, static hosting | Static (agency server / any CDN in the EU) | slot |
| Site the client edits himself (blog, news, team) | **Next.js + headless CMS** (Payload self-hosted, or Sanity) | Editing without us, still custom design | Node + DB | slot |
| Online shop | **Shopify** (theme or Hydrogen) / WooCommerce for small budgets | Payments, tax and shipping are solved problems | Platform | slot |
| Dashboard / web app / client portal | **Next.js + shadcn/ui** | Accessible primitives, auth, data | Node + DB | ready (section 1) |

Rules
- Default to the simplest row that fits. A 1-page lead page never needs a CMS.
- Same design rules (sections 4–5 of SKILL.md) and the same German legal rules for every row.
- Large client sites may get their own server later (decision by Tarek); build so the site can move hosts without code changes.
