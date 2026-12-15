import Link from "next/link";
import { site } from "@/content/site";
import HeroArt from "@/components/HeroArt";
import LeadForm from "@/components/LeadForm";
import Reveal from "@/components/Reveal";
import { CtaLink, WhatsApp } from "@/components/Cta";
import StickyBar from "@/components/StickyBar";

export default function Page() {
  const s = site;
  const faqLd = { "@context": "https://schema.org", "@type": "FAQPage", mainEntity: s.faq.items.map((i) => ({ "@type": "Question", name: i.q, acceptedAnswer: { "@type": "Answer", text: i.a } })) };
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faqLd).replace(/</g, "\\u003c") }} />
      <header className="on-dark absolute inset-x-0 top-0 z-20 text-white">
        <div className="wrap flex items-center justify-between py-5">
          <a href="#main" className="font-display text-2xl font-bold">{s.name}</a>
          <nav aria-label="Hauptnavigation" className="hidden gap-8 md:flex">{s.nav.map((n) => <a key={n.href} href={n.href} className="hover:text-accent">{n.label}</a>)}</nav>
        </div>
      </header>

      <main id="main">
        <section className="on-dark relative isolate flex min-h-[92svh] items-end bg-deep text-white md:items-center">
          <HeroArt className="!absolute inset-0 -z-20" />
          <div className="absolute inset-0 -z-10 bg-linear-to-t from-deep via-deep/75 to-deep/30 md:bg-linear-to-r md:via-deep/70 md:to-transparent" />
          <div className="wrap pt-32 pb-16">
            <div className="max-w-2xl">
              <h1 className="text-[clamp(2.7rem,7vw,5.5rem)] leading-tight">{s.hero.title}<span className="block text-accent">{s.hero.accent}</span></h1>
              <p className="mt-6 max-w-xl text-lg text-white/90 md:text-xl">{s.hero.text}</p>
              <div className="mt-8 flex flex-col gap-3 sm:flex-row"><CtaLink place="hero">{s.hero.cta}</CtaLink><WhatsApp place="hero" /></div>
              <p className="mt-4 text-sm text-white/80">{s.hero.note}</p>
            </div>
          </div>
        </section>

        <section className="wrap py-20 md:py-28">
          <Reveal><h2 className="max-w-3xl text-3xl md:text-5xl">{s.pain.title}</h2></Reveal>
          <ul className="mt-12 border-t border-line">{s.pain.items.map((p, i) => (
            <li key={p.title} className="border-b border-line"><Reveal delay={i * 0.06} className="grid gap-1 py-7 md:grid-cols-[1fr_1.4fr] md:items-baseline md:gap-8"><h3 className="text-2xl">{p.title}</h3><p className="text-lg text-muted">{p.text}</p></Reveal></li>))}
          </ul>
        </section>

        <section id="how" className="bg-white py-20 md:py-28"><div className="wrap">
          <Reveal><h2 className="max-w-3xl text-3xl md:text-5xl">{s.how.title}</h2></Reveal>
          <ol className="mt-14 grid gap-10 md:grid-cols-3 md:gap-8">{s.how.steps.map((p, i) => (
            <li key={p.title} className="border-t-4 border-glow pt-5"><Reveal delay={i * 0.12}><span className="font-display text-5xl text-glow" aria-hidden>{i + 1}</span><h3 className="mt-3 text-2xl">{p.title}</h3><p className="mt-2 text-muted">{p.text}</p></Reveal></li>))}
          </ol>
        </div></section>

        <section id="measure" className="wrap grid gap-10 py-20 md:grid-cols-2 md:items-center md:py-28">
          <Reveal><h2 className="text-3xl md:text-5xl">{s.measure.title}</h2><p className="mt-4 text-lg text-muted">{s.measure.text}</p></Reveal>
          <ul className="grid gap-3">{s.measure.items.map((m, i) => (
            <li key={m}><Reveal delay={i * 0.08} className="flex items-center gap-4 rounded-card bg-white p-5 text-xl font-extrabold"><svg viewBox="0 0 24 24" className="size-7 shrink-0 text-glow" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="M4 12.5l5.5 5.5L20 6.5" /></svg>{m}</Reveal></li>))}
          </ul>
        </section>

        {s.proof.length > 0 && <section className="bg-white py-20"><div className="wrap grid gap-8 md:grid-cols-2">{s.proof.map((p) => <figure key={p.name} className="border-s-4 border-glow ps-6"><blockquote className="text-xl">{p.quote}</blockquote><figcaption className="mt-3 text-muted">{p.name}, {p.role}</figcaption></figure>)}</div></section>}

        <section id="faq" className="border-t border-line"><div className="wrap grid gap-8 py-20 md:grid-cols-[1fr_1.6fr] md:py-28">
          <h2 className="text-3xl md:text-5xl">{s.faq.title}</h2>
          <div className="border-t border-line">{s.faq.items.map((i) => (
            <details key={i.q} className="border-b border-line"><summary className="flex min-h-16 items-center justify-between gap-4 text-xl font-extrabold">{i.q}<span className="plus text-3xl font-normal text-glow" aria-hidden>+</span></summary><p className="pb-6 text-lg text-muted">{i.a}</p></details>))}
          </div>
        </div></section>

        <section id="book" className="on-dark bg-deep py-20 text-white md:py-28"><div className="wrap grid gap-10 md:grid-cols-2 md:items-center">
          <div><h2 className="text-4xl md:text-6xl">{s.form.title}</h2><p className="mt-4 mb-8 text-lg text-white/85">{s.form.text}</p><WhatsApp place="form" /></div>
          <div className="relative isolate"><LeadForm /></div>
        </div></section>
      </main>

      <footer className="on-dark bg-deep pb-8 text-white/80"><div className="wrap flex flex-wrap justify-between gap-4 border-t border-white/15 pt-6 text-sm"><span>© {s.name}</span><span className="flex gap-6"><Link href="/impressum" className="underline">Impressum</Link><Link href="/datenschutz" className="underline">{s.privacy.title}</Link></span></div></footer>
      <StickyBar />
    </>
  );
}
