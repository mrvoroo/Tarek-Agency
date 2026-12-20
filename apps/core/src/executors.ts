import { cp, lstat, mkdir, rm } from "node:fs/promises";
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
    if (!/^[a-z0-9-]{2,60}$/.test(slug)) throw new Error("slug missing");
    // The source is never taken from the payload: only the slug's own static build can be published.
    const from = path.resolve(ctx.config.WORKSPACES_DIR, slug, "out");
    if (p.build_dir && path.resolve(String(p.build_dir)) !== from) throw new Error("build_dir outside the workspace");
    if (!(await lstat(from).catch(() => null))?.isDirectory()) throw new Error("no build for this slug");
    const to = path.resolve(ctx.config.WORKSPACES_DIR, "_previews", slug);
    await rm(to, { recursive: true, force: true });
    await mkdir(to, { recursive: true });
    // no dotfiles (.env), no symlinks (could point anywhere on the server)
    await cp(from, to, { recursive: true, filter: async (src) => !path.relative(from, src).split(path.sep).some((x) => x.startsWith(".")) && !(await lstat(src)).isSymbolicLink() });
    if (p.delivery_id) {
      const d = await ctx.brain.getDelivery(String(p.delivery_id));
      // a late publish must not reopen a delivery that Tarek already decided
      const open = d && ["building", "qa", "review"].includes(d.stage);
      await ctx.brain.updateDelivery(String(p.delivery_id), { stage: open ? "review" : undefined, preview_url: preview(ctx, slug) });
    }
    return `Preview جاهز: ${preview(ctx, slug)}`;
  });

  // Marks a delivery as approved for the client. Sending it to the client stays a human action for now.
  ctx.approvals.register("approve_delivery", async (p) => {
    const d = await ctx.brain.getDelivery(String(p.delivery_id));
    if (!d) throw new Error("delivery not found");
    if (d.stage !== "review") throw new Error(`delivery is ${d.stage}, not waiting for review`);
    await ctx.brain.updateDelivery(d.id, { stage: "approved" });
    return `التسليم ${d.id} اتعلم عليه approved`;
  });

  // Client email after Tarek's yes. Gmail is not connected yet: the email is queued in the outbox (sent=false)
  // and Tarek is told plainly that it still has to be sent by hand. Nothing leaves the server here.
  ctx.approvals.register("send_client_email", async (p) => {
    const to = String(p.to ?? "");
    const text = String(p.text ?? "");
    if (!text.trim()) throw new Error("empty email");
    if (/\[[^\]]*(link|preis|placeholder|platzhalter)[^\]]*\]/i.test(text)) throw new Error("the email still has a [placeholder]");
    await ctx.brain.outbox("email", to || "(no recipient)", text, { subject: p.subject ?? null, delivery_id: p.delivery_id ?? null }, false);
    return "الإيميل اتحفظ في الـ outbox. Gmail لسه مش متوصل، فابعته بإيدك من Gmail دلوقتي.";
  });
}

const preview = (ctx: Ctx, slug: string) => (ctx.config.PREVIEW_BASE_URL ? `${ctx.config.PREVIEW_BASE_URL.replace(/\/$/, "")}/${slug}/` : `(local) workspaces/_previews/${slug}`);
