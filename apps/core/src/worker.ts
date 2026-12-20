import { logger, FINANCE_ACTION, type Task, type TaskStatus } from "@agency/shared";
import { runAgent } from "@agency/agents";
import type { Ctx } from "./context.js";

const log = logger("worker");

export type HandlerResult = { status: TaskStatus; result?: Record<string, unknown> };
export type Handler = (ctx: Ctx, task: Task) => Promise<HandlerResult>;

/** `agent:type` → code. Anything without a handler runs as a plain agent turn with the task as the prompt. */
export const handlers = new Map<string, Handler>();

const defaultHandler: Handler = async (ctx, task) => {
  const out = await runAgent(ctx.brain, ctx.config, {
    agent: task.owner_agent, taskId: task.id,
    prompt: `Task ${task.id} (${task.type}). Payload:\n${JSON.stringify(task.payload, null, 2)}\n\nDo the task. Use request_approval for any external action and needs_information if facts are missing.`,
  });
  // the agent may already have closed the task itself (needs_information)
  const now = await ctx.brain.getTask(task.id);
  if (now?.status === "needs_information") return { status: "needs_information", result: now.result ?? {} };
  return out.status === "ok" ? { status: "done", result: { text: out.text, mode: out.mode } } : { status: "failed", result: { error: out.error } };
};

export async function processOne(ctx: Ctx, agents?: string[]): Promise<Task | null> {
  const task = await ctx.brain.claimNextTask(agents);
  if (!task) return null;
  const h = handlers.get(`${task.owner_agent}:${task.type}`) ?? defaultHandler;
  try {
    const r = await h(ctx, task);
    await ctx.brain.finishTask(task.id, r.status, r.result);
    // finance work never goes to Ahmad: money is Tarek's only
    const tech = task.owner_agent === "finance" || FINANCE_ACTION.test(task.type) ? "tarek" : "ahmad";
    if (r.status === "failed") await ctx.notifier.send(tech, `⚠️ تاسك فشل: ${task.owner_agent} · ${task.type}\n${String(r.result?.error ?? "").slice(0, 300)}`);
    if (r.status === "needs_information") await ctx.notifier.send(task.created_by === "ahmad" ? "ahmad" : "tarek", `❓ ${task.owner_agent} محتاج معلومة: ${JSON.stringify(r.result).slice(0, 400)}`);
  } catch (e) {
    const error = e instanceof Error ? e.message : String(e);
    log.error("handler crashed", { task: task.id, error });
    if (task.attempts < 3) await ctx.brain.requeueTask(task.id);
    else { await ctx.brain.finishTask(task.id, "failed", { error }); await ctx.notifier.send(task.owner_agent === "finance" || FINANCE_ACTION.test(task.type) ? "tarek" : "ahmad", `🛑 تاسك وقع 3 مرات: ${task.id}\n${error.slice(0, 300)}`); }
  }
  return task;
}

/** Polls the queue. One task at a time keeps costs and CPU predictable on a small server. */
export function startWorker(ctx: Ctx, everyMs = 3000) {
  let stopped = false, busy = false;
  const tick = async () => {
    if (stopped || busy) return;
    busy = true;
    try { while (!stopped && (await processOne(ctx))) { /* drain */ } } finally { busy = false; }
  };
  const timer = setInterval(tick, everyMs);
  void tick();
  return () => { stopped = true; clearInterval(timer); };
}
