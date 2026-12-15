export const AGENTS = ["jarvis", "inbox", "sales", "web-builder", "marketing", "qa-delivery", "finance", "client-success"] as const;
export type AgentName = (typeof AGENTS)[number];

export type TaskStatus = "queued" | "running" | "done" | "failed" | "needs_information" | "waiting_approval";
export type ApprovalStatus = "pending" | "approved" | "rejected" | "executed" | "failed";
/** tarek = business/client/money/legal. ahmad = technical. */
export type Approver = "tarek" | "ahmad";
/**
 * Who must approve an action, whatever the requester asked for. Client-facing, money and legal = Tarek; technical = Ahmad.
 * Unknown actions default to Tarek. Enforced when the approval is created AND when it is decided.
 */
export const REQUIRED_APPROVER: Record<string, Approver> = {
  publish_preview: "ahmad",
  approve_delivery: "tarek", send_client_email: "tarek", send_email: "tarek", send_preview_link: "tarek",
  publish_production: "tarek", launch_ads: "tarek", send_quote: "tarek", pay_invoice: "tarek",
};
export const requiredApprover = (action: string, asked?: Approver): Approver => REQUIRED_APPROVER[action] ?? (asked === "ahmad" && /^(tech_|deploy_|config_)/.test(action) ? "ahmad" : "tarek");
/** Actions about money (hidden from reviewers/viewers). */
export const FINANCE_ACTION = /(quote|angebot|invoice|rechnung|pay|payroll|salary|gehalt|budget|price|preis)/i;
/** 🟢 auto · 🟡 AI + human review · 🔴 human decision */
export type Tier = "auto" | "review" | "human";

export interface Task {
  id: string;
  owner_agent: AgentName;
  type: string;
  payload: Record<string, unknown>;
  priority: number;
  due: string | null;
  status: TaskStatus;
  result: Record<string, unknown> | null;
  created_by: string;
  attempts: number;
  created_at: string;
  updated_at: string;
}

export interface Approval {
  id: string;
  action: string;
  payload: Record<string, unknown>;
  summary: string;
  requested_by: string;
  approver: Approver;
  status: ApprovalStatus;
  decided_by: string | null;
  decided_at: string | null;
  task_id: string | null;
  created_at: string;
}
