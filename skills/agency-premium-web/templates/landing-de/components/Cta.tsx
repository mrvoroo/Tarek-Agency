"use client";
import { track } from "@/lib/lead";
import { waLink } from "@/content/site";

export function CtaLink({ children, place, className = "bg-accent text-ink" }: { children: React.ReactNode; place: string; className?: string }) {
  return <a href="#book" className={`btn ${className}`} onClick={() => track("cta_click", { place })}>{children}</a>;
}
export function WhatsApp({ place, className = "" }: { place: string; className?: string }) {
  if (!waLink) return null;
  return <a href={waLink} target="_blank" rel="noopener" className={`btn border border-current ${className}`} onClick={() => track("whatsapp_click", { place })}>Per WhatsApp schreiben</a>;
}
