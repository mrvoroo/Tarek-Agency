// Shared by the form (instant feedback) and the API route (the check that counts).
export const toLatinDigits = (s: string) =>
  s.replace(/[٠-٩]/g, (d) => String(d.charCodeAt(0) - 0x660)).replace(/[۰-۹]/g, (d) => String(d.charCodeAt(0) - 0x6f0));

/** Accepts local Saudi (05…) and Egyptian (01…) mobiles, Arabic digits, and any +/00 international number. Returns digits or null. */
export function normalizePhone(input: string): string | null {
  let d = toLatinDigits(input).replace(/[\s\-().‎‏]/g, "");
  if (!/^\+?\d+$/.test(d)) return null;
  const intl = d.startsWith("+") || d.startsWith("00");
  d = d.replace(/^\+|^00/, "");
  if (/^05\d{8}$/.test(d)) d = "966" + d.slice(1);
  else if (/^5\d{8}$/.test(d)) d = "966" + d;
  else if (/^01[0125]\d{8}$/.test(d)) d = "20" + d.slice(1);
  else if (!intl && !/^(9665\d{8}|201[0125]\d{8})$/.test(d)) return null;
  if (d.startsWith("966") && !/^9665\d{8}$/.test(d)) return null;
  if (d.startsWith("20") && !/^201[0125]\d{8}$/.test(d)) return null;
  return /^[1-9]\d{7,14}$/.test(d) ? d : null;
}

type W = Window & { dataLayer?: unknown[]; fbq?: (...a: unknown[]) => void };
/** One call for every tool: Google Tag Manager always, Meta Pixel if present. Never send names or phone numbers. */
export function track(event: "cta_click" | "whatsapp_click" | "lead", data: Record<string, string> = {}) {
  const w = window as W;
  (w.dataLayer ??= []).push({ event, ...data });
  if (w.fbq) w.fbq("track", event === "lead" ? "Lead" : event === "whatsapp_click" ? "Contact" : "ViewContent", data);
}
