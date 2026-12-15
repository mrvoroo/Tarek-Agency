import { logger } from "@agency/shared";
import type { Brain, ManagerFlagRow } from "@agency/brain";
import type { Ctx } from "./context.js";

const log = logger("manager");

/**
 * The Manager ("company brain"): plain code, no LLM, so it costs nothing and can't be talked out of its rules.
 * It watches every agent through the Brain and flags the ones that fail, get stuck or burn budget.
 * Assignment itself already happens in the queue (owner_agent + priority); the Manager checks the result.
 * The console's demo simulation (apps/console/src/data/store.ts) follows the same rules.
 */
export interface Flag { agent: string; severity: "high" | "medium" | "low"; reason: string; detail: string }

export function rules(facts: Awaited<ReturnType<Brain["agentFacts"]>>, dailyBudgetUsd: number): Flag[] {
  const out: Flag[] = [];
  for (const f of facts.failed) if (f.n > 0) out.push({ agent: f.agent, severity: f.n >= 2 ? "high" : "medium", reason: "فشل في تاسك", detail: `${f.n} تاسك فشلوا آخر 24 ساعة.` });
  for (const s of facts.stuck) out.push({ agent: s.agent, severity: "medium", reason: "متأخر", detail: `${s.id} (${s.type}) واقف بقاله ${Math.floor(s.hours)} ساعة.` });
  for (const r of facts.runs) {
    if (r.total >= 3 && r.errors / r.total > 0.3) out.push({ agent: r.agent, severity: "high", reason: "أخطاء كتير", detail: `${r.errors} من ${r.total} run فشلوا آخر 24 ساعة.` });
  }
  if (facts.spendToday >= dailyBudgetUsd * 0.8) {
    const top = [...facts.runs].sort((a, b) => b.cost - a.cost)[0];
    if (top) out.push({ agent: top.agent, severity: facts.spendToday >= dailyBudgetUsd ? "high" : "medium", reason: "قرب من سقف الصرف", detail: `الصرف النهارده $${facts.spendToday.toFixed(2)} من $${dailyBudgetUsd}. أكتر واحد صرف: ${top.agent} ($${top.cost.toFixed(2)}).` });
  }
  for (const n of facts.needsInfo) if (n.n > 0) out.push({ agent: n.agent, severity: "low", reason: "ناقص معلومات", detail: `${n.n} تاسك واقفين على معلومة من طارق.` });
  return out;
}

/** Runs the rules, stores new flags, and tells Tarek right away about new high-severity ones. */
export async function managerCheck(ctx: Ctx): Promise<ManagerFlagRow[]> {
  const flags = rules(await ctx.brain.agentFacts(), ctx.config.DAILY_BUDGET_USD);
  const fresh: ManagerFlagRow[] = [];
  for (const f of flags) { const row = await ctx.brain.raiseFlag(f); if (row) fresh.push(row); }
  const urgent = fresh.filter((f) => f.severity === "high");
  if (urgent.length) {
    await ctx.notifier.send("tarek", `⚠️ <b>المدير</b>: ${urgent.map((f) => `${f.agent}: ${f.reason}. ${f.detail}`).join("\n")}`);
    for (const f of urgent) await ctx.brain.setFlagStatus(f.id, "reported");
  }
  if (fresh.length) log.info("new flags", { n: fresh.length });
  return fresh;
}

/** One block of text for the morning briefing and the console's "send report" button. */
export async function managerReport(brain: Brain): Promise<string> {
  const open = await brain.openFlags();
  if (!open.length) return "🟢 المدير: كل الإيجنتس شغالين كويس.";
  return ["⚠️ <b>تقرير المدير</b>", ...open.map((f) => `• ${f.agent}: ${f.reason}. ${f.detail}`)].join("\n");
}
