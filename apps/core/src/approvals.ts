import { logger, requiredApprover, type Approval, type Approver } from "@agency/shared";
import type { Brain } from "@agency/brain";
import { esc, type Notifier } from "./telegram.js";

const log = logger("approvals");

/** Code that runs ONLY after a human approved. Agents can never call these directly. */
export type Executor = (payload: Record<string, unknown>, approval: Approval) => Promise<string>;

export class Approvals {
  private executors = new Map<string, Executor>();
  constructor(private brain: Brain, private notifier: Notifier) {}

  register(action: string, fn: Executor) { this.executors.set(action, fn); }

  /** Creates the approval and sends the Telegram card with ✅ / ❌ buttons to the right person. */
  async request(a: { action: string; payload: Record<string, unknown>; summary: string; requested_by: string; approver: Approver; task_id?: string | null }) {
    const row = await this.brain.requestApproval(a); // approver is forced per action (requiredApprover)
    await this.announce(row);
    return row;
  }

  async announce(row: Approval) {
    await this.notifier.send(row.approver,
      `🔐 <b>محتاج موافقتك</b>\n${esc(row.summary)}\n\n<i>${esc(row.action)} · من ${esc(row.requested_by)}</i>`,
      [[{ text: "✅ موافق", data: `apr:yes:${row.id}` }, { text: "❌ رفض", data: `apr:no:${row.id}` }]]);
  }

  /** Called from a Telegram button or a Jarvis voice command. Only the assigned approver may decide. */
  async decide(approvalId: string, decision: "approved" | "rejected", by: Approver): Promise<string> {
    return (await this.decideResult(approvalId, decision, by)).message;
  }

  /** Same as decide, with a code the console maps to an HTTP status. */
  async decideResult(approvalId: string, decision: "approved" | "rejected", by: Approver, note?: string): Promise<{ ok: boolean; code: "ok" | "not_found" | "wrong_approver" | "decided" | "failed"; message: string }> {
    const current = await this.brain.getApproval(approvalId);
    if (!current) return { ok: false, code: "not_found", message: "الطلب ده مش موجود." };
    const must = requiredApprover(current.action, current.approver);
    if (current.approver !== by || must !== by) return { ok: false, code: "wrong_approver", message: `الموافقة دي لـ ${must === "tarek" ? "طارق" : "أحمد"}.` };
    const row = await this.brain.decideApproval(approvalId, decision, by);
    if (!row) return { ok: false, code: "decided", message: "الطلب ده اتقرر قبل كده." };
    if (decision === "rejected") {
      if (row.task_id) await this.brain.finishTask(row.task_id, "failed", { rejected_by: by, note });
      return { ok: true, code: "ok", message: "تمام، اترفض." };
    }
    const fn = this.executors.get(row.action);
    if (!fn) { await this.brain.markApproval(row.id, "failed", "no executor"); return { ok: false, code: "failed", message: `اتوافق عليه، بس مفيش كود بينفذ "${row.action}" لسه.` }; }
    try {
      const msg = await fn(row.payload, row);
      await this.brain.markApproval(row.id, "executed");
      if (row.task_id) await this.brain.finishTask(row.task_id, "done", { executed: row.action });
      return { ok: true, code: "ok", message: `✅ اتنفذ: ${msg}` };
    } catch (e) {
      const err = e instanceof Error ? e.message : String(e);
      log.error("executor failed", { action: row.action, err });
      await this.brain.markApproval(row.id, "failed", err);
      return { ok: false, code: "failed", message: `⚠️ اتوافق عليه بس التنفيذ فشل: ${err}` };
    }
  }
}
