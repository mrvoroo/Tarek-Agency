import { NextResponse } from "next/server";
import { normalizePhone } from "@/lib/lead";
import { site } from "@/content/site";

const hits = new Map<string, number[]>(); // best effort, per server instance; add a platform rate limit for heavy ad traffic
const text = (v: unknown, max: number) => (typeof v === "string" ? v.trim().slice(0, max) : "");

export async function POST(req: Request) {
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0].trim() || "local";
  const now = Date.now();
  const recent = (hits.get(ip) || []).filter((t) => now - t < 600_000);
  if (recent.length >= 8) return NextResponse.json({ error: "محاولات كثيرة. جرّب بعد قليل." }, { status: 429 });
  if (hits.size > 5000) hits.clear();
  hits.set(ip, [...recent, now]);

  let b: Record<string, unknown>;
  try { b = await req.json(); } catch { return NextResponse.json({ error: "طلب غير صالح." }, { status: 400 }); }
  if (!b || typeof b !== "object") return NextResponse.json({ error: "طلب غير صالح." }, { status: 400 });
  if (text(b.website, 100)) return NextResponse.json({ ok: true }); // honeypot: only bots fill it

  const name = text(b.name, 80), phone = normalizePhone(text(b.phone, 30)), need = text(b.need, 120);
  if (name.length < 2) return NextResponse.json({ error: "اكتب اسمك.", field: "name" }, { status: 422 });
  if (!phone) return NextResponse.json({ error: "تأكد من رقم الجوال.", field: "phone" }, { status: 422 });
  if (!site.form.options.includes(need)) return NextResponse.json({ error: "اختر إجابة.", field: "need" }, { status: 422 });
  if (b.consent !== true) return NextResponse.json({ error: "نحتاج موافقتك على التواصل.", field: "consent" }, { status: 422 });

  // A lead that was not stored must never look like a success.
  const hook = process.env.LEADS_WEBHOOK_URL;
  const failed = NextResponse.json({ error: "تعذر إرسال الطلب. حاول مرة أخرى بعد قليل." }, { status: 503 });
  if (!hook) { console.error("LEADS_WEBHOOK_URL is not set: lead was NOT saved"); return failed; }
  try {
    const r = await fetch(hook, {
      method: "POST", headers: { "Content-Type": "application/json" }, signal: AbortSignal.timeout(12_000),
      body: JSON.stringify({ secret: process.env.LEADS_WEBHOOK_SECRET || "", at: new Date().toISOString(), name, phone, need, source: text(b.source, 400) }),
    });
    const out = await r.json().catch(() => ({}));
    if (!r.ok || out.ok === false) throw new Error(`webhook answered ${r.status}`);
  } catch (e) { console.error("lead webhook failed:", e instanceof Error ? e.message : e); return failed; }
  return NextResponse.json({ ok: true });
}
