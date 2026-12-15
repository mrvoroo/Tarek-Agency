"use client";
import { useEffect, useRef } from "react";
import { animate } from "motion/mini";
import { inView } from "motion";

/** Content is visible in the HTML; it only animates if JS runs, it is still below the fold, and motion is allowed. */
export default function Reveal({ children, delay = 0, className }: { children: React.ReactNode; delay?: number; className?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el || matchMedia("(prefers-reduced-motion: reduce)").matches || el.getBoundingClientRect().top < innerHeight) return;
    el.style.opacity = "0";
    const stop = inView(el, () => { animate(el, { opacity: [0, 1], transform: ["translateY(28px)", "translateY(0px)"] }, { duration: 0.6, delay, ease: [0.2, 0.8, 0.2, 1] }); }, { margin: "0px 0px -10% 0px" });
    return () => { stop(); el.style.opacity = ""; };
  }, [delay]);
  return <div ref={ref} className={className}>{children}</div>;
}
