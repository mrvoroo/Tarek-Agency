import Fastify, { type FastifyReply } from "fastify";
import { z } from "zod";
import { logger } from "@agency/shared";
import type { Ctx } from "./context.js";
import { handleUpdate, type TgUpdate } from "./bot.js";
import { registerJarvisTools } from "./jarvis-tools.js";
import { registerConsole } from "./console-api.js";

const log = logger("server");

// Static sites live on other origins (preview.<domain>, client domains). Only the form endpoint is open to them.
const cors = (reply: FastifyReply) => reply.header("Access-Control-Allow-Origin", "*").header("Access-Control-Allow-Methods", "POST, OPTIONS").header("Access-Control-Allow-Headers", "Content-Type");

export function buildServer(ctx: Ctx) {
  const app = Fastify({ logger: false, bodyLimit: 256 * 1024 });

  app.get("/health", async () => ({ ok: true, db: ctx.brain.db.kind, mock: ctx.config.mock }));

  // Telegram webhook (production). Telegram sends the secret in this header.
  app.post("/telegram/webhook", async (req, reply) => {
    if (!ctx.config.TELEGRAM_WEBHOOK_SECRET || req.headers["x-telegram-bot-api-secret-token"] !== ctx.config.TELEGRAM_WEBHOOK_SECRET) return reply.code(401).send();
    handleUpdate(ctx, req.body as TgUpdate).catch((e) => log.error("update failed", { e: String(e) }));
    return { ok: true };
  });

  // Lead form of the agency site (and later client sites). Stores the lead and tells Tarek. No full personal data in logs.
  app.post("/forms/lead", async (req, reply) => {
    const b = z.object({ secret: z.string().optional(), name: z.string().max(80), phone: z.string().max(120), need: z.string().max(120), source: z.string().max(400).optional(), site: z.string().max(80).default("agency") }).safeParse(req.body);
    if (!b.success) return reply.code(400).send({ ok: false });
    if (!ctx.config.FORMS_WEBHOOK_SECRET || b.data.secret !== ctx.config.FORMS_WEBHOOK_SECRET) return reply.code(401).send({ ok: false });
    const t = await ctx.brain.createTask({ owner_agent: "sales", type: "inbound_lead", payload: { name: b.data.name, contact: b.data.phone, need: b.data.need, source: b.data.source, site: b.data.site }, priority: 2, created_by: "form" });
    await ctx.notifier.send("tarek", `📥 طلب جديد من موقع ${b.data.site}: ${b.data.need}\nاتسجل كتاسك ${t.id}. التفاصيل في /tasks.`);
    return { ok: true };
  });

  // Public endpoint for static sites (STATIC_EXPORT=1). No secret possible in browser code, so: CORS, honeypot, rate limit, strict validation.
  const hits = new Map<string, number[]>();
  app.options("/forms/site/:slug", async (_req, reply) => cors(reply).code(204).send());
  app.post("/forms/site/:slug", async (req, reply) => {
    cors(reply);
    const slug = String((req.params as { slug: string }).slug);
    if (!/^[a-z0-9-]{2,60}$/.test(slug)) return reply.code(404).send({ error: "Unbekanntes Formular." });
    const ip = String(req.headers["x-forwarded-for"] ?? req.ip).split(",")[0].trim();
    const now = Date.now(), recent = (hits.get(ip) ?? []).filter((t) => now - t < 600_000);
    if (recent.length >= 8) return reply.code(429).send({ error: "Zu viele Versuche. Bitte später erneut versuchen." });
    if (hits.size > 5000) hits.clear();
    hits.set(ip, [...recent, now]);
    const b = z.object({ name: z.string().trim().min(2).max(80), phone: z.string().trim().min(5).max(120), need: z.string().trim().min(1).max(120), consent: z.literal(true), website: z.string().max(100).optional(), source: z.string().max(400).optional() }).safeParse(req.body);
    if (!b.success) return reply.code(422).send({ error: "Bitte prüfen Sie Ihre Angaben." });
    if (b.data.website) return { ok: true }; // honeypot: bots only
    const t = await ctx.brain.createTask({ owner_agent: "client-success", type: "site_lead", payload: { site: slug, name: b.data.name, contact: b.data.phone, need: b.data.need, source: b.data.source }, priority: 2, created_by: "form" });
    await ctx.notifier.send("tarek", `📥 طلب جديد من موقع <b>${slug}</b>: ${b.data.need}\nتاسك ${t.id}`);
    return { ok: true };
  });

  registerJarvisTools(app, ctx);
  registerConsole(app, ctx);
  return app;
}
