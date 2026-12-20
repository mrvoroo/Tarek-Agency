import { timingSafeEqual } from "node:crypto";
import type { FastifyInstance } from "fastify";
import { z } from "zod";
import { AGENTS } from "@agency/shared";
import type { Ctx } from "./context.js";
import { buildBriefing } from "./briefing.js";

/**
 * Server tools for the ElevenLabs Jarvis agent (agents/jarvis/elevenlabs-tools.json points here).
 * Every call must carry the shared secret header. Jarvis can only act as Tarek.
 */
export function registerJarvisTools(root: FastifyInstance, ctx: Ctx) {
  // Encapsulated scope: the hook belongs to these routes, whatever spelling of the URL reached them (%6Aarvis etc.).
  root.register(async (app) => {
  app.addHook("onRequest", async (req, reply) => {
    const secret = ctx.config.JARVIS_TOOL_SECRET;
    const got = String(req.headers["x-jarvis-secret"] ?? "");
    if (!secret || got.length !== secret.length || !timingSafeEqual(Buffer.from(got), Buffer.from(secret))) {
      return reply.code(401).send({ error: "unauthorized" });
    }
  });

  app.post("/jarvis/tools/get_briefing", async () => ({ briefing: (await buildBriefing(ctx.brain, "tarek")).speech }));

  app.post("/jarvis/tools/create_task", async (req) => {
    const b = z.object({ agent: z.enum(AGENTS), type: z.string().min(1), details: z.string().default(""), priority: z.number().int().min(1).max(9).default(3) }).parse(req.body);
    const t = await ctx.brain.createTask({ owner_agent: b.agent, type: b.type, payload: { details: b.details, via: "voice" }, priority: b.priority, created_by: "tarek" });
    return { ok: true, task_id: t.id };
  });

  app.post("/jarvis/tools/list_approvals", async () => ({
    approvals: (await ctx.brain.pendingApprovals("tarek")).map((a, i) => ({ number: i + 1, id: a.id, summary: a.summary })),
  }));

  app.post("/jarvis/tools/decide", async (req) => {
    const b = z.object({ approval_id: z.string(), decision: z.enum(["approved", "rejected"]) }).parse(req.body);
    return { result: await ctx.approvals.decide(b.approval_id, b.decision, "tarek") };
  });

  app.post("/jarvis/tools/numbers", async () => ctx.brain.snapshot());
  });
}
