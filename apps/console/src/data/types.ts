// Data model of the console. Mirrors the Brain tables where they exist (tasks, approvals, agent_runs)
// and adds the console-only parts (users, HR, email summaries, chat). See docs/05-console.md.

export type Role = "owner" | "admin" | "reviewer" | "developer" | "viewer";

export interface User {
  id: string;
  name: string;
  role: Role;
  email: string;
  title: string;
  color: string;
  active: boolean;
  demo?: boolean;
}

export type DeptId = "exec" | "sales" | "uiux" | "dev" | "marketing" | "qa" | "delivery" | "lounge" | "brain";

export interface Rect { x: number; y: number; w: number; h: number } // percent of the office image
export interface Pt { x: number; y: number }

export interface Department {
  id: DeptId;
  order: number;          // position in the workflow, 1 = the Director
  name: string;           // Arabic
  nameEn: string;
  short: string;
  description: string;
  color: string;          // accent, hex
  icon: string;           // lucide icon name
  hotspot: Rect;          // where the room is on the office image
  label: Pt;              // where its leader line ends (the label sits here)
  labelSide: "left" | "right" | "top" | "bottom";
  seats: Pt[];            // desk positions of agents in the room
  screen?: Pt;            // a wall screen that shows live data when zoomed in
}

export type AgentStatus = "working" | "idle" | "waiting" | "error" | "offline" | "planned";

export interface Agent {
  id: string;
  name: string;           // Arabic display name
  codename: string;       // English id-like name
  dept: DeptId;
  role: string;           // what it does, one line
  kind: "agent" | "subagent" | "planned";
  model: string;
  status: AgentStatus;
  currentTaskId: string | null;
  seat: number;
  score: number;          // 0..100, computed by the Manager
  tasksDone: number;
  tasksFailed: number;
  costTodayUsd: number;
  avgMinutes: number;
  skills: string[];
  waitingFor?: string;    // what a planned agent is waiting for
  color: string;
}

export type TaskStage = "queued" | "running" | "needs_info" | "review" | "approved" | "done" | "failed";

export interface TaskEvent { at: string; dept: DeptId; agent: string; note: string }

export interface Task {
  id: string;
  title: string;
  client: string;
  kind: "landing_page" | "ads" | "email" | "lead" | "finance" | "report" | "internal";
  dept: DeptId;
  agent: string | null;
  stage: TaskStage;
  priority: 1 | 2 | 3 | 4 | 5;
  progress: number;       // 0..100 inside the current step
  pipeline: DeptId[];     // the departments it passes through, in order
  step: number;           // index into pipeline
  createdAt: string;
  updatedAt: string;
  due?: string;
  needs?: string;         // NEEDS_INFORMATION: what is missing
  history: TaskEvent[];
  createdBy: string;
  deliveryId?: string;    // a revision of a website delivery: comes back to the preview page when done
}

export interface Handoff {
  id: string;
  at: string;
  taskId: string;
  title: string;
  from: DeptId;
  to: DeptId;
  fromAgent: string;
  toAgent: string | null;
}

export type ReviewKind = "email" | "preview" | "campaign" | "quote" | "publish" | "report";
export type ReviewStatus = "pending" | "checked" | "changes" | "approved" | "rejected" | "sent" | "failed";

export interface ReviewItem {
  id: string;
  taskId: string | null;
  kind: ReviewKind;
  title: string;
  client: string;
  to?: string;               // recipient (email)
  preparedBy: string;        // agent id
  contentDe: string;         // the client-facing German text
  summaryAr: string;         // what it is, for the reviewer
  checklist: { label: string; ok: boolean | null }[];
  status: ReviewStatus;
  needsOwner: boolean;       // money / production / legal: Tarek must give the final yes
  checkedBy?: string;
  decidedBy?: string;
  createdAt: string;
  log: { at: string; by: string; text: string }[];
  link?: string;
  mailId?: string;           // the mail thread this reply answers
}

export type MailCategory = "lead" | "client" | "invoice" | "official" | "tools" | "spam";

export interface MailThread {
  id: string;
  fromName: string;
  fromEmail: string;
  subject: string;
  summaryAr: string;     // DSGVO: we store the summary, not the full body
  category: MailCategory;
  receivedAt: string;
  status: "new" | "routed" | "draft_ready" | "in_review" | "replied" | "archived";
  routedTo?: string;     // agent or person
  draftDe?: string;
  unread: boolean;
  priority: 1 | 2 | 3;
  client?: string;
  sent?: boolean;
}

export interface Employee {
  id: string;
  name: string;
  title: string;
  dept: DeptId | "management";
  type: "Inhaber" | "Vollzeit" | "Teilzeit" | "Minijob" | "Werkstudent" | "Freelancer";
  start: string;
  email: string;
  userId?: string;
  grossMonthly: number | null;   // entered by Tarek, never invented
  vacationDays: number;
  vacationUsed: number;
  status: "active" | "onboarding" | "open_position";
  demo?: boolean;
}

export interface LeaveRequest {
  id: string;
  employeeId: string;
  from: string;
  to: string;
  days: number;
  type: "Urlaub" | "Krank" | "Sonderurlaub" | "Homeoffice";
  status: "pending" | "approved" | "rejected";
  note?: string;
  decidedBy?: string;
}

export interface Payslip {
  id: string;
  employeeId: string;
  month: string;          // 2026-11
  gross: number | null;
  net: number | null;     // comes from the accountant / DATEV / Lexware, never calculated here
  status: "waiting_accountant" | "received" | "paid";
  fileName?: string;
}

export interface ChatMsg { id: string; agentId: string; from: "user" | "agent" | "system"; by?: string; text: string; at: string; taskId?: string; /** refusal note: may name money words, shows no money */ safe?: boolean }

export interface ManagerFlag {
  id: string;
  agentId: string;
  severity: "high" | "medium" | "low";
  reason: string;
  detail: string;
  at: string;
  status: "open" | "reported" | "resolved";
}

export interface Integration {
  id: string;
  name: string;
  what: string;            // what it unlocks, Arabic
  env: string[];
  status: "mock" | "connected" | "planned" | "waiting";
  owner: "tarek" | "ahmad";
  phase: 1 | 2 | 3;
}

// A built website waiting for a human: preview, QA result, and the three decisions (approve / changes / reject).
export type DeliveryStage = "building" | "qa" | "review" | "approved" | "rejected" | "delivered";
export interface QaCheck { id: string; ok: boolean; level: "fail" | "warn"; detail: string }
export interface Delivery {
  id: string;                 // DEL-001
  projectId: string;
  title: string;
  client: string;
  slug: string;
  stage: DeliveryStage;
  qaStatus: "PASS" | "REVISE" | "HUMAN_REVIEW" | null;
  checks: QaCheck[];
  revision: number;
  previewUrl: string | null;  // https://preview.<domain>/<slug>/ once Ahmad published it
  shots: { w: number; src: string }[]; // full-page QA screenshots (360 / 768 / 1280)
  updatedAt: string;
  log: { at: string; by: string; text: string }[];
  demo?: boolean;
  clientEmail?: string;
}

export interface Settings {
  reviewerCanSend: boolean;   // false: reviewer checks, Tarek gives the final yes (CLAUDE.md rule today)
  simSpeed: number;           // demo simulation speed
  simOn: boolean;
  dailyBudgetUsd: number;
}

export interface State {
  version: number;
  mode: "demo" | "live";
  me: string | null;          // user id
  users: User[];
  agents: Agent[];
  tasks: Task[];
  handoffs: Handoff[];
  reviews: ReviewItem[];
  deliveries: Delivery[];
  mails: MailThread[];
  employees: Employee[];
  leaves: LeaveRequest[];
  payslips: Payslip[];
  chats: ChatMsg[];
  flags: ManagerFlag[];
  integrations: Integration[];
  spend: { day: string; usd: number }[];
  settings: Settings;
  tick: number;
}
