import type { Role, State } from "./types";

/**
 * What a role may see. The server does the same projection on /console/api/state (console-api.ts),
 * this is the same rule for demo mode and for anything that only lives in the browser.
 * Money = invoices, quotes, prices, payroll, tax/bank data, the finance agent and its work: owner only.
 * AI spend (cost control): owner + developer.
 */
export const SEES_FINANCE: Role[] = ["owner"];
export const SEES_SPEND: Role[] = ["owner", "developer"];
export const seesFinance = (r?: Role) => !!r && SEES_FINANCE.includes(r);
export const seesSpend = (r?: Role) => !!r && SEES_SPEND.includes(r);

const MONEY = /(\d[\d.,]*\s?(€|eur\b|euro|يورو|\$|usd\b))|\biban\b|\bDE\d{2}[\s\d]{10,}|gehalt|lohnabrechnung|rechnung|angebot\s*(nr|nummer|#)|preis\s*:|umsatzsteuer|steuernummer|steuer-id|finanzamt|فاتورة|فواتير|مرتب|راتب|رواتب|ضريب|عرض سعر|عرض السعر|حساب البنك|المالية/i;
export const isMoney = (...parts: unknown[]) => parts.some((x) => x != null && MONEY.test(typeof x === "string" ? x : JSON.stringify(x)));
const FIN_AGENTS = ["finance"];

let cache: { s: State; v: State } | null = null;
/** The state as the signed-in user may see it. Cached per state object. */
export function scoped(s: State): State {
  if (cache?.s === s) return cache.v;
  const role = s.users.find((u) => u.id === s.me)?.role;
  let v = s;
  if (!seesFinance(role)) {
    const taskOk = (t: State["tasks"][number]) => !FIN_AGENTS.includes(t.agent ?? "") && t.kind !== "finance" && !isMoney(t.title, t.needs, t.history.map((h) => h.note));
    const hidden = new Set(s.tasks.filter((t) => !taskOk(t)).map((t) => t.id));
    v = {
      ...s,
      agents: s.agents.filter((a) => !FIN_AGENTS.includes(a.id)).map((a) => (seesSpend(role) ? a : { ...a, costTodayUsd: 0 })),
      tasks: s.tasks.filter(taskOk),
      handoffs: s.handoffs.filter((h) => !hidden.has(h.taskId) && !FIN_AGENTS.includes(h.fromAgent ?? "") && !FIN_AGENTS.includes(h.toAgent ?? "")),
      reviews: s.reviews.filter((r) => r.kind !== "quote" && !FIN_AGENTS.includes(r.preparedBy) && !isMoney(r.title, r.summaryAr, r.contentDe)),
      mails: s.mails.filter((m) => !["invoice", "official"].includes(m.category) && m.routedTo !== "finance" && !isMoney(m.subject, m.summaryAr)),
      // the user's own messages stay visible (else the chat looks dead); everything else with money goes
      chats: s.chats.filter((c) => !FIN_AGENTS.includes(c.agentId) && !(c.taskId && hidden.has(c.taskId)) && ((c.from === "user" && c.by === s.me) || c.safe || !isMoney(c.text))),
      integrations: s.integrations.filter((i) => i.id !== "lexware"),
      flags: s.flags.filter((f) => !FIN_AGENTS.includes(f.agentId) && !isMoney(f.reason, f.detail)),
      payslips: [],
      employees: s.employees.map((e) => ({ ...e, grossMonthly: null })),
      spend: seesSpend(role) ? s.spend : [],
    };
  } else if (!seesSpend(role)) v = { ...s, spend: [] };
  cache = { s, v };
  return v;
}
