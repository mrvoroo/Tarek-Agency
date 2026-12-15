import { z } from "zod";

const item = z.object({ title: z.string().min(1), text: z.string().min(1) });
const hex = z.string().regex(/^#[0-9a-fA-F]{6}$/);

/**
 * What the Web Builder needs from a client. `business` is mandatory facts (never invented).
 * `copy` is the German page text: written by the copywriter agent when a Claude key exists,
 * or supplied by hand (demo fixtures) in mock mode.
 */
export const briefSchema = z.object({
  slug: z.string().regex(/^[a-z0-9-]{2,60}$/),
  language: z.enum(["de", "ar"]).default("de"),
  framework: z.enum(["next-landing", "next-showcase", "astro-site", "next-cms", "shopify"]).default("next-landing"),
  business: z.object({
    name: z.string().min(2),
    niche: z.string().min(2),
    city: z.string().min(2),
    offer: z.string().min(5),
    goal: z.string().min(3).describe("the one action: call, booking, form"),
    phone: z.string().optional(),
    email: z.string().email().optional(),
    whatsapp: z.string().regex(/^\d{8,15}$/).optional(),
    impressum: z.array(z.string()).optional(),
  }),
  colors: z.object({ deep: hex, accent: hex, glow: hex, paper: hex.optional(), ink: hex.optional() }).optional(),
  copy: z.object({
    title: z.string(), description: z.string(),
    hero: z.object({ title: z.string(), accent: z.string(), text: z.string(), cta: z.string(), note: z.string() }),
    pain: z.object({ title: z.string(), items: z.array(item).length(3) }),
    how: z.object({ title: z.string(), steps: z.array(item).length(3) }),
    measure: z.object({ title: z.string(), text: z.string(), items: z.array(z.string()).min(2).max(4) }),
    faq: z.object({ title: z.string(), items: z.array(z.object({ q: z.string(), a: z.string() })).min(2).max(6) }),
    form: z.object({ title: z.string(), text: z.string(), question: z.string(), options: z.array(z.string()).min(2).max(5), submit: z.string() }),
  }).optional(),
});

export type Brief = z.infer<typeof briefSchema>;

/** Delivery Readiness Gate (course page 15): what is missing before any build starts. */
export function readiness(brief: Brief, opts: { canWriteCopy: boolean }): string[] {
  const missing: string[] = [];
  if (!brief.copy && !opts.canWriteCopy) missing.push("copy (German page text): needs the Claude key or text supplied by hand");
  if (!brief.business.phone && !brief.business.email && !brief.business.whatsapp) missing.push("a contact: phone, email or WhatsApp");
  if (brief.framework !== "next-landing") missing.push(`framework "${brief.framework}" has no template yet (slot in frameworks.md)`);
  if (brief.language !== "de") missing.push("only the German template is wired into the builder so far");
  return missing;
}
