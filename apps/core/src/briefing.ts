import type { Brain } from "@agency/brain";
import { FINANCE_ACTION, type Approver } from "@agency/shared";

const AGENT_AR: Record<string, string> = {
  jarvis: "جارفيس", inbox: "الإيميل", sales: "المبيعات", "web-builder": "بناء المواقع", marketing: "الإعلانات",
  "qa-delivery": "الجودة والتسليم", finance: "الحسابات", "client-success": "خدمة العملاء",
};

/**
 * The 1-2-3 morning briefing, built from the Brain with plain code (costs nothing).
 * 3 urgent things · 3 numbers · decisions waiting for this person.
 */
export async function buildBriefing(brain: Brain, forWhom: Approver = "tarek") {
  const s = await brain.snapshot();
  const all = await brain.listTasks({ status: ["needs_information", "failed", "queued"], limit: 20 });
  // money work stays Tarek's: Ahmad's briefing leaves finance tasks out
  const urgent = forWhom === "tarek" ? all : all.filter((t) => t.owner_agent !== "finance" && !FINANCE_ACTION.test(t.type));
  const approvals = await brain.pendingApprovals(forWhom);
  const done = await brain.todaysLog();

  const top = urgent
    .sort((a, b) => rank(a.status) - rank(b.status) || a.priority - b.priority)
    .slice(0, 3)
    .map((t) => `${AGENT_AR[t.owner_agent] ?? t.owner_agent}: ${label(t.status)} (${t.type})`);

  const lines = [
    `صباح الخير يا ${forWhom === "tarek" ? "طارق" : "أحمد"} ☀️`,
    "",
    "<b>النهارده عندنا 3 حاجات:</b>",
    ...(top.length ? top.map((t, i) => `${i + 1}) ${t}`) : ["مفيش حاجة عاجلة 👌"]),
    "",
    "<b>3 أرقام:</b>",
    `1) ليدز جديدة آخر 7 أيام: ${s.newLeads7d}`,
    `2) تاسكات مفتوحة: ${s.openTasks} · مستنية معلومات: ${s.needsInfo}`,
    `3) صرف الـ AI النهارده: $${s.spendTodayUsd.toFixed(2)} · آخر 30 يوم: $${s.spend30dUsd.toFixed(2)}`,
    "",
    approvals.length ? `<b>محتاج قرارك في ${approvals.length}:</b>` : "<b>مفيش موافقات مستنياك.</b>",
    ...approvals.slice(0, 5).map((a, i) => `${i + 1}) ${a.summary}`),
  ];
  if (done.length) lines.push("", `<b>اتعمل امبارح/النهارده:</b> ${done.slice(-5).map((d) => d.summary).join(" · ")}`);

  // Plain version for text-to-speech (no HTML, no emoji).
  const speech = lines.join("\n").replace(/<[^>]+>/g, "").replace(/[☀️👌]/gu, "").trim();
  return { text: lines.join("\n"), speech, approvals };
}

const rank = (s: string) => (s === "needs_information" ? 0 : s === "failed" ? 1 : 2);
const label = (s: string) => (s === "needs_information" ? "مستني معلومة منك" : s === "failed" ? "فشل ومحتاج نظرة" : "في الطابور");
