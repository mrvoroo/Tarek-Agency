# Arabic and RTL

- `<html lang="ar" dir="rtl">`. Use logical utilities (`ms- me- ps- pe- start- end- text-start border-s`), never left/right for layout.
- Line height 1.7-1.9 for body and 1.3+ for headings: tight Latin values clip dots and tashkeel. Never use `letter-spacing` on
  Arabic (it breaks the joins) and never animate letter by letter; animate by word or line.
- Text-splitting effects from React Bits, Magic UI and similar split by character: switch them to words for Arabic.
- Gradient text (`bg-clip-text`) clips dots and tails: add `padding-block: .2em`.
- Phone numbers, emails, URLs and code: `dir="ltr"` on the element. Mixed names inside a sentence: wrap in `<bdi>`.
- Mirror arrows, progress and slide direction. Do not mirror logos, media controls, check marks or clocks.
- Marquees, carousels and GSAP `x` values: flip the sign in RTL. Set `direction: ltr` on a marquee track, then fix each item back to RTL.
- Numerals: pick 123 or ١٢٣ once for the page; accept both in inputs.
- Fonts (free, OFL): El Messiri, Cairo, Tajawal, IBM Plex Sans Arabic, Readex Pro. Load only the arabic and latin subsets and the weights in use.
- Bilingual site: routes `/ar` and `/en`, set `lang` and `dir` per locale, add `hreflang` alternates. Translate the meaning, not the words.
