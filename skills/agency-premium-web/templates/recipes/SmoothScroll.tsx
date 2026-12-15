"use client";
// npm i lenis gsap @gsap/react   Wrap page content with it. Skip it on lead-gen pages: native scroll converts and performs better.
import { useEffect, useRef } from "react";
import { ReactLenis, type LenisRef } from "lenis/react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import "lenis/dist/lenis.css";

gsap.registerPlugin(ScrollTrigger);

export default function SmoothScroll({ children }: { children: React.ReactNode }) {
  const ref = useRef<LenisRef>(null);
  useEffect(() => {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) { ref.current?.lenis?.destroy(); return; }
    const raf = (t: number) => ref.current?.lenis?.raf(t * 1000); // GSAP's clock drives Lenis, so pins never jitter
    const off = ref.current?.lenis?.on("scroll", ScrollTrigger.update);
    gsap.ticker.add(raf); gsap.ticker.lagSmoothing(0);
    return () => { gsap.ticker.remove(raf); off?.(); };
  }, []);
  return <ReactLenis root ref={ref} options={{ autoRaf: false, anchors: true }}>{children}</ReactLenis>;
}
