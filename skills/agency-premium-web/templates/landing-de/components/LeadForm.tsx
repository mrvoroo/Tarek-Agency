"use client";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { site } from "@/content/site";
import { normalizeContact, track } from "@/lib/lead";
import { WhatsApp } from "./Cta";

export default function LeadForm() {
  const f = site.form;
  const [state, setState] = useState<"idle" | "sending" | "done">("idle");
  const [err, setErr] = useState<{ field?: string; msg: string } | null>(null);
  const form = useRef<HTMLFormElement>(null), done = useRef<HTMLDivElement>(null), source = useRef("");

  useEffect(() => { // which ad or post brought this visitor
    const q = new URLSearchParams(location.search);
    const keep = ["utm_source", "utm_medium", "utm_campaign", "utm_content"].filter((k) => q.get(k)).map((k) => `${k.slice(4)}=${q.get(k)}`);
    source.current = keep.join(" ") || (document.referrer ? new URL(document.referrer).hostname : "direct");
  }, []);
  useEffect(() => { if (state === "done") done.current?.focus(); }, [state]);

  const fail = (msg: string, field?: string) => { setErr({ msg, field }); setState("idle"); if (field) (form.current?.querySelector(`[name="${field}"]`) as HTMLElement | null)?.focus(); };
  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const d = new FormData(e.currentTarget);
    if (String(d.get("name")).trim().length < 2) return fail("Bitte geben Sie Ihren Namen ein.", "name");
    if (!normalizeContact(String(d.get("phone")))) return fail("Bitte eine gültige Telefonnummer oder E-Mail-Adresse angeben.", "phone");
    if (!d.get("need")) return fail("Bitte wählen Sie eine Antwort.", "need");
    if (!d.get("consent")) return fail("Bitte stimmen Sie der Kontaktaufnahme zu.", "consent");
    setErr(null); setState("sending");
    try {
      const r = await fetch(process.env.NEXT_PUBLIC_LEAD_ENDPOINT || "/api/lead", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ name: d.get("name"), phone: d.get("phone"), need: d.get("need"), website: d.get("website"), consent: true, source: source.current }) });
      const out = await r.json().catch(() => ({}));
      if (!r.ok) return fail(out.error || "Senden fehlgeschlagen. Bitte versuchen Sie es erneut.", out.field);
      track("lead"); setState("done");
    } catch { fail("Keine Verbindung. Bitte prüfen Sie Ihr Internet und versuchen Sie es erneut."); }
  }

  if (state === "done") return (
    <div ref={done} tabIndex={-1} role="status" className="rounded-card bg-white p-8 text-ink outline-none">
      <h3 className="text-3xl">{f.successTitle}</h3><p className="mt-2 mb-6 text-muted">{f.successText}</p><WhatsApp place="success" />
    </div>
  );
  const bad = (k: string) => ({ "aria-invalid": err?.field === k || undefined, "aria-describedby": err?.field === k ? "form-error" : undefined });
  return (
    <form ref={form} onSubmit={submit} noValidate className="grid gap-5 rounded-card bg-white p-6 text-ink sm:p-8">
      <label className="grid gap-1 font-extrabold">Name<input className="field font-normal" name="name" autoComplete="name" maxLength={80} {...bad("name")} /></label>
      <label className="grid gap-1 font-extrabold">Telefon oder E-Mail<input className="field font-normal" name="phone" type="text" autoComplete="tel" placeholder="0171 1234567 oder name@firma.de" maxLength={120} {...bad("phone")} /></label>
      <label className="grid gap-1 font-extrabold">{f.question}<select className="field font-normal" name="need" defaultValue="" {...bad("need")}><option value="" disabled>Bitte wählen</option>{f.options.map((o) => <option key={o}>{o}</option>)}</select></label>
      <div className="absolute -z-10 h-0 w-0 overflow-hidden" aria-hidden><input name="website" tabIndex={-1} autoComplete="off" /></div>
      <label className="flex items-start gap-3 text-sm"><input type="checkbox" name="consent" className="mt-1 size-5 shrink-0 accent-glow" {...bad("consent")} /><span>{f.consent} <Link className="underline" href="/datenschutz">Datenschutzerklärung</Link></span></label>
      <p id="form-error" role="alert" className="min-h-6 text-sm font-extrabold text-[#b3261e]">{err?.msg}</p>
      <button className="btn bg-deep text-white disabled:opacity-60" disabled={state === "sending"}>{state === "sending" ? "Wird gesendet…" : f.submit}</button>
    </form>
  );
}
