import { AGENTS, FINANCE_ACTION, logger, type AgentName } from "@agency/shared";
import { runAgent } from "@agency/agents";
import type { Ctx } from "./context.js";
import { buildBriefing } from "./briefing.js";
import { esc } from "./telegram.js";

const log = logger("bot");

export interface TgUpdate {
  update_id: number;
  message?: { message_id: number; chat: { id: number }; text?: string };
  callback_query?: { id: string; data?: string; from?: { id: number }; message?: { message_id: number; chat: { id: number } } };
}

const HELP = [
  "<b>أوامر جارفيس</b>",
  "/brief: بريفينج دلوقتي",
  "/tasks: التاسكات المفتوحة",
  "/approvals: الموافقات المستنياك",
  "/spend: صرف الـ AI",
  "/new &lt;agent&gt; &lt;type&gt; &lt;تفاصيل&gt;: تاسك جديد",
  `الـ agents: ${AGENTS.join(", ")}`,
  "أو اكتب أي طلب عادي وأنا أحوله لتاسك.",
].join("\n");

/** Handles one Telegram update. Only Tarek's and Ahmad's chats are served; everyone else gets their chat id only. */
export async function handleUpdate(ctx: Ctx, u: TgUpdate): Promise<void> {
  if (u.callback_query) {
    const cq = u.callback_query, chatId = cq.message?.chat.id ?? 0;
    // the person who pressed must be the approver themselves (protects against group chats), not just the chat
    const who = ctx.notifier.whoIs(chatId);
    if (who && cq.from && ctx.notifier.whoIs(cq.from.id) !== who) { await ctx.notifier.answerCallback(cq.id, "مش مسموح"); return; }
    const [kind, yesNo, id] = (cq.data ?? "").split(":");
    if (!who || kind !== "apr" || !id) { await ctx.notifier.answerCallback(cq.id, "مش مسموح"); return; }
    const msg = await ctx.approvals.decide(id, yesNo === "yes" ? "approved" : "rejected", who);
    await ctx.notifier.answerCallback(cq.id, msg.slice(0, 190));
    if (cq.message) await ctx.notifier.editMessage(chatId, cq.message.message_id, esc(msg));
    return;
  }

  const m = u.message;
  if (!m?.text) return;
  const who = ctx.notifier.whoIs(m.chat.id);
  if (!who) {
    // First-time setup: tells you which id to put in TELEGRAM_OWNER_CHAT_ID / TELEGRAM_DEV_CHAT_ID.
    if (m.text.startsWith("/start")) await ctx.notifier.api("sendMessage", { chat_id: m.chat.id, text: `Chat ID: ${m.chat.id}` }).catch(() => {});
    log.warn("message from unknown chat ignored", { chat: m.chat.id });
    return;
  }
  await ctx.notifier.send(who, await reply(ctx, who, m.text.trim()));
}

/** Pure command logic (also used by tests and by the local demo). */
export async function reply(ctx: Ctx, who: "tarek" | "ahmad", text: string): Promise<string> {
  const [cmd, ...rest] = text.split(/\s+/);
  switch (cmd) {
    case "/start": case "/help": return HELP;
    case "/brief": return (await buildBriefing(ctx.brain, who)).text;
    case "/tasks": {
      const all = await ctx.brain.listTasks({ status: ["queued", "running", "needs_information", "waiting_approval"], limit: 15 });
      const t = who === "tarek" ? all : all.filter((x) => x.owner_agent !== "finance" && !FINANCE_ACTION.test(x.type));
      return t.length ? t.map((x) => `• ${x.owner_agent} · ${x.type} · ${x.status}`).join("\n") : "مفيش تاسكات مفتوحة.";
    }
    case "/approvals": {
      const a = await ctx.brain.pendingApprovals(who);
      for (const x of a) await ctx.approvals.announce(x);
      return a.length ? `بعتلك ${a.length} موافقة فوق 👆` : "مفيش موافقات مستنياك.";
    }
    case "/spend": {
      const rows = await ctx.brain.spendByAgent(30);
      const total = rows.reduce((s, r) => s + Number(r.cost), 0);
      return [`<b>صرف آخر 30 يوم: $${total.toFixed(2)}</b>`, ...rows.map((r) => `• ${r.agent}: ${r.runs} run · $${Number(r.cost).toFixed(2)}`)].join("\n");
    }
    case "/new": {
      const [agent, type, ...details] = rest;
      if (!AGENTS.includes(agent as AgentName) || !type) return "الشكل: /new web-builder build_site تفاصيل الطلب";
      if (who !== "tarek" && (agent === "finance" || FINANCE_ACTION.test(type))) return "الحاجات المالية لطارق بس.";
      const t = await ctx.brain.createTask({ owner_agent: agent as AgentName, type, payload: { details: details.join(" ") }, created_by: who, priority: 3 });
      return `تمام ✅ اتعمل تاسك لـ ${agent} (${t.id})`;
    }
    default: {
      // Free text → Jarvis turns it into a task (cheap model). In mock mode it goes to Jarvis' queue as-is.
      if (ctx.config.mock.claude) {
        const t = await ctx.brain.createTask({ owner_agent: "jarvis", type: "instruction", payload: { text }, created_by: who, priority: 3 });
        return `سجلت طلبك (${t.id}). لما الـ Claude key يتحط هفهمه وأوزعه على الـ agent المناسب. دلوقتي استخدم /new.`;
      }
      const out = await runAgent(ctx.brain, ctx.config, {
        agent: "jarvis",
        prompt: `رسالة من ${who === "tarek" ? "طارق" : "أحمد"}:\n${text}\n\nحوّلها لتاسك (أو أكتر) بأداة create_task، أو جاوب لو سؤال. كرر الأمر في سطر واحد بالمصري.`,
      });
      return out.status === "ok" ? out.text || "تمام." : `مقدرتش أفهم الطلب دلوقتي (${out.error}).`;
    }
  }
}
