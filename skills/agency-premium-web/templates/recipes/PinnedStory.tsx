"use client";
// npm i gsap @gsap/react   Scroll story: the section pins and its panels swap. Phones and reduced motion get a plain stacked list.
import { useRef } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";

gsap.registerPlugin(useGSAP, ScrollTrigger);

export default function PinnedStory({ panels }: { panels: { title: string; text: string }[] }) {
  const root = useRef<HTMLElement>(null);
  useGSAP(() => {
    const mm = gsap.matchMedia();
    mm.add("(min-width: 768px) and (prefers-reduced-motion: no-preference)", () => {
      const els = gsap.utils.toArray<HTMLElement>(".panel", root.current);
      gsap.set(els, { position: "absolute", inset: 0 }); gsap.set(els.slice(1), { autoAlpha: 0, yPercent: 12 });
      const tl = gsap.timeline({ scrollTrigger: { trigger: root.current, start: "top top", end: () => `+=${els.length * 70}%`, pin: true, scrub: 0.6 } });
      els.slice(1).forEach((el, i) => tl.to(els[i], { autoAlpha: 0, yPercent: -12 }, "+=0.5").to(el, { autoAlpha: 1, yPercent: 0 }, "<0.2"));
      tl.to({}, { duration: 0.5 });
    });
  }, { scope: root }); // useGSAP reverts pins and timelines on unmount
  return (
    <section ref={root} className="relative md:h-svh">
      {panels.map((p) => <div key={p.title} className="panel grid content-center p-8 md:p-20"><h2 className="text-4xl md:text-7xl">{p.title}</h2><p className="mt-4 max-w-xl text-lg">{p.text}</p></div>)}
    </section>
  );
}
