# German sites: legal and technical checklist

Not legal advice. Final texts (Impressum, Datenschutz, AGB) come from the owner (Tarek) via eRecht24 or a lawyer.
The agent builds the pages and checks the technical side; it never writes final legal text on its own.

## Must have on every German site
- **Impressum** page, one click from every page (footer). Data: name/company, address, contact, VAT ID if any (§5 DDG).
- **Datenschutzerklärung** page, one click from every page. Lists the form data, hosting provider, any third parties.
- **Form consent**: an unticked checkbox linked to the privacy page; store only what the first contact needs.
- **Fonts self-hosted** (`@fontsource/*`). Loading Google Fonts from Google's servers led to warning letters (LG München, 2022).
- **No tracking before consent** (TDDDG §25): no GTM, Meta pixel, Hotjar, YouTube or Google Maps embeds until the visitor
  agrees. Use a consent tool, or a click-to-load placeholder for videos and maps.
- **Accessibility**: WCAG 2.1 AA. Required by law (BFSG) for many consumer services; good practice for all.
- **Images**: licensed or own photos; AI images labelled "KI-generiert" where people could take them as real.

## Copy rules
- Sie-Form, clear and concrete. Long German words: allow `hyphens: auto` on headings and test at 360px.
- No superlatives you cannot prove ("bester Zahnarzt"), no fake urgency, no invented reviews (UWG).
- Health niches (Zahnarzt, Physio, Kosmetik): no promised results, no before/after claims (Heilmittelwerbegesetz).
- Prices: say whether they include VAT (inkl./zzgl. MwSt.) when the audience is consumers.

## QA additions (on top of `scripts/qa.py`)
- No request to `fonts.googleapis.com`, `fonts.gstatic.com`, `googletagmanager.com` or `connect.facebook.net` on first load.
- `/impressum` and `/datenschutz` return 200 and are linked in the footer.
- `<html lang="de">`.
