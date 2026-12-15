export const AGENTS = ["jarvis", "inbox", "sales", "web-builder", "marketing", "qa-delivery", "finance", "client-success"] as const;
export type AgentName = (typeof AGENTS)[number];

export type TaskStatus = "queued" | "running" | "done" | "failed" | "needs_information" | "waiting_approval";
export type ApprovalStatus = "pending" | "approved" | "rejected" | "executed" | "failed";
/** tarek = business/client/money/legal. ahmad = technical. */
export type Approver = "tarek" | "ahmad";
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
