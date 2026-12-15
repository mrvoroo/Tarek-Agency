import { runAgent } from "@agency/agents";
import { handlers } from "../worker.js";
import { buildSiteHandler, qaSiteHandler } from "./web.js";

/** Code handlers for task types that need more than one agent turn. Filled in as agents get built. */
export function registerHandlers() {
  handlers.set("web-builder:build_site", buildSiteHandler);
  handlers.set("qa-delivery:qa_site", qaSiteHandler);

  // Free-text instructions to Jarvis. Without a Claude key they wait as needs_information.
  handlers.set("jarvis:instruction", async (ctx, task) => {
    if (ctx.config.mock.claude) return { status: "needs_information", result: { missing: ["ANTHROPIC_API_KEY"], text: task.payload.text ?? task.payload.details } };
    const out = await runAgent(ctx.brain, ctx.config, {
      agent: "jarvis", taskId: task.id,
      prompt: `تعليمات من ${task.created_by}: ${String(task.payload.text ?? task.payload.details ?? "")}\nحوّلها لتاسكات بأداة create_task.`,
    });
    return out.status === "ok" ? { status: "done", result: { text: out.text } } : { status: "failed", result: { error: out.error } };
  });
}
