import { cp, mkdir } from "node:fs/promises";
import path from "node:path";
import type { Ctx } from "./context.js";

/**
 * What happens AFTER a human presses ✅. Each action is plain code, never an agent.
 * Add new external actions here (send_email_draft, publish_production, ...) and nowhere else.
 */
export function registerExecutors(ctx: Ctx) {
  // Copies a QA-passed static build into the preview folder that Caddy serves at PREVIEW_BASE_URL/<slug>/.
  ctx.approvals.register("publish_preview", async (p) => {
    const slug = String(p.slug ?? "");
    const from = String(p.build_dir ?? "");
    if (!/^[a-z0-9-]{2,60}$/.test(slug) || !from) throw new Error("slug/build_dir missing");
    const to = path.resolve(ctx.config.WORKSPACES_DIR, "_previews", slug);
    await mkdir(to, { recursive: true });
    await cp(from, to, { recursive: true });
    if (p.delivery_id) await ctx.brain.updateDelivery(String(p.delivery_id), { stage: "review", preview_url: preview(ctx, slug) });
    return `Preview جاهز: ${preview(ctx, slug)}`;
  });

  // Marks a delivery as approved for the client. Sending it to the client stays a human action for now.
  ctx.approvals.register("approve_delivery", async (p) => {
    await ctx.brain.updateDelivery(String(p.delivery_id), { stage: "approved" });
    return `التسليم ${p.delivery_id} اتعلم عليه approved`;
  });
}

const preview = (ctx: Ctx, slug: string) => (ctx.config.PREVIEW_BASE_URL ? `${ctx.config.PREVIEW_BASE_URL.replace(/\/$/, "")}/${slug}/` : `(local) workspaces/_previews/${slug}`);
