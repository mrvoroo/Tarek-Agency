"use client";
import { useEffect, useState } from "react";
import { site } from "@/content/site";
import { CtaLink, WhatsApp } from "./Cta";

/** Phones only: appears after the hero button scrolls away and hides while the form is on screen, so it never covers a field. */
export default function StickyBar() {
  const [show, setShow] = useState(false);
  useEffect(() => {
    const update = () => { const b = document.getElementById("book")!.getBoundingClientRect(); setShow(scrollY > innerHeight * 0.7 && b.top > innerHeight * 0.85); };
    update(); addEventListener("scroll", update, { passive: true });
    return () => removeEventListener("scroll", update);
  }, []);
  return (
    <div inert={!show} className={`fixed inset-x-0 bottom-0 z-30 flex gap-3 border-t border-line bg-paper p-3 pb-[max(.75rem,env(safe-area-inset-bottom))] transition-transform duration-300 md:hidden ${show ? "" : "translate-y-full"}`}>
      <CtaLink place="sticky" className="flex-1 bg-deep text-white">{site.hero.cta}</CtaLink><WhatsApp place="sticky" className="text-ink" />
    </div>
  );
}
