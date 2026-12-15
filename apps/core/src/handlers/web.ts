import path from "node:path";
import { runAgent } from "@agency/agents";
import { briefSchema, readiness, scaffoldSite, buildSite, qaStaticSite, type Brief } from "@agency/tools";
import type { Ctx } from "../context.js";
import type { Handler } from "../worker.js";

const MAX_REVISIONS = 2;
const siteUrl = (ctx: Ctx, slug: string) => (ctx.config.PREVIEW_BASE_URL ? `${ctx.config.PREVIEW_BASE_URL.replace(/\/$/, "")}/${slug}` : `http://localhost/${slug}`);
const leadEndpoint = (ctx: Ctx, slug: string) => `${ctx.config.PUBLIC_BASE_URL.replace(/\/$/, "")}/forms/site/${slug}`;

/**
 * web-builder:build_site  payload: { brief, project_id?, delivery_id?, revision_notes? }
 * Readiness Gate → (Claude: copywriter fills copy) → scaffold from the skill template → (Claude: refine design) → static build → hand to QA.
 */
export const buildSiteHandler: Handler = async (ctx, task) => {
  const parsed = briefSchema.safeParse(task.payload.brief);
  if (!parsed.success) return { status: "needs_information", result: { missing: parsed.error.issues.map((i) => `${i.path.join(".")}: ${i.message}`) } };
  let brief: Brief = parsed.data;

  const missing = readiness(brief, { canWriteCopy: !ctx.config.mock.claude });
  if (missing.length) return { status: "needs_information", result: { missing } };

  const projectId = String(task.payload.project_id ?? (await ctx.brain.createProject({ type: "landing_page", brief })).id);
  const deliveryId = String(task.payload.delivery_id ?? (await ctx.brain.createDelivery(projectId)));
  await ctx.brain.updateDelivery(deliveryId, { stage: "building" });
  const workspace = path.resolve(ctx.config.WORKSPACES_DIR, brief.slug);

  if (!brief.copy) {
    // Copywriter turn: German copy from the business facts only (no invented claims), returned as JSON.
    const out = await runAgent(ctx.brain, ctx.config, {
      agent: "web-builder", taskId: task.id,
      prompt: `Write the German landing page copy for this business as JSON matching brief.copy in packages/tools/src/brief.ts (title, description, hero, pain[3], how[3], measure, faq, form). Use only these facts, no invented numbers or reviews:\n${JSON.stringify(brief.business, null, 2)}\nReply with the JSON only.`,
    });
    try { brief = briefSchema.parse({ ...brief, copy: JSON.parse(out.text.replace(/^```json|```$/g, "").trim()) }); }
    catch { return { status: "failed", result: { error: "copywriter returned invalid copy JSON", raw: out.text.slice(0, 500) } }; }
  }

  const dir = await scaffoldSite(brief, ctx.config.WORKSPACES_DIR, { siteUrl: siteUrl(ctx, brief.slug), leadEndpoint: leadEndpoint(ctx, brief.slug) });

  if (!ctx.config.mock.claude) {
    // Design turn: make it this client's page (skill rule: two clients never get the same page in other colours).
    await runAgent(ctx.brain, ctx.config, {
      agent: "web-builder", taskId: task.id, workspace: dir,
      prompt: `Workspace: ${dir}\nFollow the agency-premium-web skill, section 2 step 4 ("Make it theirs") for this brief:\n${JSON.stringify(brief.business)}\n${task.payload.revision_notes ? `QA asked for these changes:\n${task.payload.revision_notes}\n` : ""}Edit files only inside the workspace. Keep content/site.ts claims unchanged. Finish with npm run build passing.`,
    });
  }

  // The preview is served at preview.<domain>/<slug>/, so the build gets that sub-path for its assets and links.
  const build = await buildSite(dir, { NEXT_PUBLIC_SITE_URL: siteUrl(ctx, brief.slug), NEXT_PUBLIC_LEAD_ENDPOINT: leadEndpoint(ctx, brief.slug), NEXT_BASE_PATH: `/${brief.slug}` });
  if (!build.ok) return { status: "failed", result: { error: "build failed", log: build.log.slice(-1500), delivery_id: deliveryId } };

  await ctx.brain.saveArtifact({ project_id: projectId, task_id: task.id, kind: "site", path: build.outDir, meta: { slug: brief.slug } });
  await ctx.brain.updateDelivery(deliveryId, { stage: "qa" });
  await ctx.brain.createTask({ owner_agent: "qa-delivery", type: "qa_site", priority: 3, created_by: "web-builder", payload: { delivery_id: deliveryId, project_id: projectId, slug: brief.slug, out_dir: build.outDir, workspace: dir } });
  await ctx.brain.log("web-builder", `بنيت ${brief.business.name} (${deliveryId}) وبعته للـ QA`);
  return { status: "done", result: { delivery_id: deliveryId, out_dir: build.outDir } };
};

/**
 * qa-delivery:qa_site  payload: { delivery_id, project_id, slug, out_dir, workspace }
 * Automated checks → (Claude: visual review) → PASS: ask Ahmad to publish the preview · REVISE: back to builder (max 2) · else human review.
 */
export const qaSiteHandler: Handler = async (ctx, task) => {
  const p = task.payload as { delivery_id: string; project_id: string; slug: string; out_dir: string; workspace: string };
  const report = await qaStaticSite(p.out_dir, path.join(p.workspace, "qa"), ctx.config.BROWSER_EXECUTABLE, `/${p.slug}`);
  let verdict: "PASS" | "REVISE" | "HUMAN_REVIEW" = report.status === "FAIL" ? "REVISE" : report.status;
  let notes = report.checks.filter((c) => !c.ok).map((c) => `${c.id}: ${c.detail}`).join("\n");

  if (report.status !== "FAIL" && !ctx.config.mock.claude) {
    const project = await ctx.brain.getProject(p.project_id);
    const out = await runAgent(ctx.brain, ctx.config, {
      agent: "qa-delivery", taskId: task.id, workspace: p.workspace,
      prompt: `Review this landing page against its brief. Look at the screenshots: ${report.screenshots.join(", ")}.\nBrief: ${JSON.stringify(project?.brief).slice(0, 4000)}\nAutomated QA: ${JSON.stringify(report.checks.filter((c) => !c.ok))}\nFirst line: PASS, REVISE or HUMAN_REVIEW. Then at most 6 concrete notes.`,
    });
    const first = out.text.trim().split(/\s/)[0]?.toUpperCase();
    if (first === "PASS" || first === "REVISE" || first === "HUMAN_REVIEW") { verdict = first; notes = out.text.split("\n").slice(1).join("\n").trim() || notes; }
  }

  const delivery = await ctx.brain.getDelivery(p.delivery_id);
  await ctx.brain.updateDelivery(p.delivery_id, { qa_status: verdict, qa_report: report });

  if (verdict === "REVISE" && (delivery?.revision_count ?? 0) < MAX_REVISIONS && !ctx.config.mock.claude) {
    const project = await ctx.brain.getProject(p.project_id);
    await ctx.brain.updateDelivery(p.delivery_id, { stage: "building", bumpRevision: true });
    await ctx.brain.createTask({ owner_agent: "web-builder", type: "build_site", priority: 3, created_by: "qa-delivery", payload: { brief: project?.brief, project_id: p.project_id, delivery_id: p.delivery_id, revision_notes: notes } });
    return { status: "done", result: { verdict, notes } };
  }

  // Whatever the verdict, the delivery now waits for a human on the console's preview page (screenshots + checks).
  // Hard failures stay visible there and block "approve"; PASS/HUMAN_REVIEW also ask Ahmad to publish the noindex preview.
  await ctx.brain.updateDelivery(p.delivery_id, { stage: "review" });
  if (verdict !== "REVISE") {
    await ctx.approvals.request({
      action: "publish_preview", approver: "ahmad", requested_by: "qa-delivery", task_id: null,
      summary: verdict === "PASS" ? `${p.delivery_id} عدّى الـ QA. أنشر الـ Preview (${p.slug})؟` : `${p.delivery_id} محتاج مراجعة بشرية (${p.slug}). أنشر الـ Preview عشان طارق يشوفه؟`,
      payload: { slug: p.slug, delivery_id: p.delivery_id },
    });
  }
  if (verdict !== "PASS") {
    await ctx.notifier.send("ahmad", `🔎 ${p.delivery_id} (${p.slug}) محتاج مراجعة منك: ${verdict}\n${notes.slice(0, 800)}\nالصور في ${path.join(p.workspace, "qa")}`);
  }
  await ctx.brain.log("qa-delivery", `${p.delivery_id}: ${verdict}`);
  return { status: "done", result: { verdict, notes, checks: report.checks.length } };
};
