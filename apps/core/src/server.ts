import Fastify from "fastify";
import { z } from "zod";
import { logger } from "@agency/shared";
import type { Ctx } from "./context.js";
import { handleUpdate, type TgUpdate } from "./bot.js";
import { registerJarvisTools } from "./jarvis-tools.js";

const log = logger("server");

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

  registerJarvisTools(app, ctx);
  return app;
}
