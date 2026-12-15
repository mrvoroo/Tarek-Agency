import { set, get, liveHooks, logout } from "./store";
import { seedState } from "./seed";
import { tx } from "../i18n";
import type { Task, ReviewItem, DeptId, Delivery, QaCheck } from "./types";
import type { DeliveryDecision } from "./store";

// Live mode: when the console is served by agency-core, it reads the real Brain through /console/api.
// Anything without a backend yet (HR, mail) stays on the local demo data and says so in the UI.
const BASE = (import.meta.env.VITE_API_BASE as string | undefined) ?? "api";
let token = sessionStorage.getItem("console-token");

async function call<T>(path: string, init?: RequestInit): Promise<T> {
  const r = await fetch(`${BASE}/${path}`, { ...init, headers: { "content-type": "application/json", ...(token ? { authorization: `Bearer ${token}` } : {}), ...init?.headers } });
  // session gone (expired, server restarted, user deactivated): back to the login screen, never a fake "logged in" view
  if (r.status === 401 && path !== "login") { forget(); logout(); throw new Error(tx("سجّل دخول تاني.")); }
  if (!r.ok) throw new Error(tx((await r.json().catch(() => ({}))).error ?? `HTTP ${r.status}`));
  return r.json() as Promise<T>;
}
function forget() { token = null; sessionStorage.removeItem("console-token"); }

export async function detectLive(): Promise<boolean> {
  try {
    const ctl = new AbortController(); const t = setTimeout(() => ctl.abort(), 1500);
    const r = await fetch(`${BASE}/health`, { signal: ctl.signal }); clearTimeout(t);
    if (!r.ok) return false;
    const j = await r.json(); return j?.console === true;
  } catch { return false; }
}

export async function liveLogin(email: string, password: string) {
  const r = await call<{ token: string; user: { id: string; name: string; role: string; email: string } }>("login", { method: "POST", body: JSON.stringify({ email, password }) });
  token = r.token; sessionStorage.setItem("console-token", r.token);
  set((s) => {
    // live starts empty: no demo tasks, hand-offs, reviews or deliveries pretending to be real
    const seed = seedState();
    s.tasks = []; s.handoffs = []; s.reviews = []; s.deliveries = []; s.flags = []; s.chats = seed.chats.slice(0, 0); s.spend = [];
    for (const a of s.agents) { a.tasksDone = 0; a.tasksFailed = 0; a.score = 100; a.costTodayUsd = 0; a.currentTaskId = null; }
    s.mode = "live"; s.settings.simOn = false;
    if (!s.users.some((u) => u.id === r.user.id)) s.users.push({ id: r.user.id, name: r.user.name, role: r.user.role as never, email: r.user.email, title: "", color: "#67e8f9", active: true });
    s.me = r.user.id;
  });
  await pull();
}

interface LiveState {
  tasks: { id: string; owner_agent: string; type: string; status: string; priority: number; payload: Record<string, unknown>; result?: Record<string, unknown> | null; created_at: string; updated_at: string }[];
  approvals: { id: string; action: string; summary: string; requested_by: string; approver: string; status: string; payload: Record<string, unknown>; created_at: string; reviewed_by: string | null }[];
  spendByAgent: { agent: string; runs: number; cost: number }[];
  flags: { agent: string; severity: "high" | "medium" | "low"; reason: string; detail: string }[];
  deliveries?: { id: string; project_id: string; stage: string; qa_status: string | null; checks: QaCheck[] | null; shots: number[]; revision_count: number; preview_url: string | null; updated_at: string; slug: string | null; client: string | null }[];
}

const AGENT_DEPT: Record<string, DeptId> = { jarvis: "exec", manager: "exec", finance: "exec", inbox: "sales", sales: "sales", "web-builder": "dev", marketing: "marketing", "qa-delivery": "qa", "client-success": "delivery" };
const STAGE: Record<string, Task["stage"]> = { queued: "queued", running: "running", done: "done", failed: "failed", needs_information: "needs_info", waiting_approval: "review" };

/** Replaces the demo tasks/approvals/spend with the Brain's. */
export async function pull() {
  const l = await call<LiveState>("state");
  set((s) => {
    s.tasks = l.tasks.map((t) => {
      const dept = AGENT_DEPT[t.owner_agent] ?? "sales";
      return { id: t.id, title: String(t.payload.title ?? t.payload.details ?? t.type), client: String(t.payload.client ?? "—"), kind: "internal", dept, agent: t.owner_agent, stage: STAGE[t.status] ?? "queued", priority: Math.min(5, Math.max(1, t.priority)) as Task["priority"], progress: t.status === "done" ? 100 : t.status === "running" ? 50 : 0, pipeline: [dept], step: 0, createdAt: t.created_at, updatedAt: t.updated_at, history: [], createdBy: "brain", needs: t.status === "needs_information" ? missingText(t.result?.missing ?? t.payload.missing ?? t.result?.question) : undefined };
    });
    s.reviews = l.approvals.map((a): ReviewItem => ({ id: a.id, taskId: null, kind: a.action.includes("publish") ? "publish" : a.action.includes("quote") ? "quote" : a.action.includes("email") ? "email" : "preview", title: a.summary, client: String(a.payload.client ?? "—"), preparedBy: a.requested_by, summaryAr: a.summary, contentDe: String(a.payload.text ?? a.payload.body ?? JSON.stringify(a.payload, null, 2)), checklist: [], status: a.status === "pending" ? (a.reviewed_by ? "checked" : "pending") : a.status === "executed" ? "sent" : (a.status as ReviewItem["status"]), needsOwner: a.approver === "tarek", createdAt: a.created_at, log: [], to: a.payload.to ? String(a.payload.to) : undefined }));
    for (const a of s.agents) { const sp = l.spendByAgent.find((x) => x.agent === a.id); a.costTodayUsd = sp?.cost ?? 0; a.status = s.tasks.some((t) => t.agent === a.id && t.stage === "running") ? "working" : a.kind === "planned" ? "planned" : "idle"; a.currentTaskId = s.tasks.find((t) => t.agent === a.id && t.stage === "running")?.id ?? null; }
    if (l.deliveries) s.deliveries = l.deliveries.map((d): Delivery => ({
      id: d.id, projectId: d.project_id, title: `Landing Page: ${d.client ?? d.slug ?? d.id}`, client: d.client ?? "—", slug: d.slug ?? "",
      stage: (["building", "qa", "review", "approved", "rejected", "delivered"].includes(d.stage) ? d.stage : "building") as Delivery["stage"],
      qaStatus: (d.qa_status as Delivery["qaStatus"]) ?? null, checks: d.checks ?? [], revision: d.revision_count, previewUrl: d.preview_url && /^https?:/.test(d.preview_url) ? d.preview_url : null,
      shots: d.shots.map((w) => ({ w, src: `${BASE}/deliveries/${d.id}/shots/${w}` })), updatedAt: d.updated_at, log: [],
    }));
    s.flags = l.flags.map((f, i) => ({ id: `LF-${i}`, agentId: f.agent, severity: f.severity, reason: f.reason, detail: f.detail, at: new Date().toISOString(), status: "open" }));
  });
}

export async function liveDecide(id: string, decision: "check" | "approve" | "reject" | "changes", note?: string) {
  await call(`approvals/${id}`, { method: "POST", body: JSON.stringify({ decision, note }) });
  await pull();
}
export async function liveEdit(id: string, text: string) {
  await call(`approvals/${id}`, { method: "POST", body: JSON.stringify({ decision: "edit", text }) });
  await pull();
}
export async function liveAnswer(taskId: string, answer: string) {
  await call(`tasks/${taskId}/answer`, { method: "POST", body: JSON.stringify({ answer }) });
  await pull();
}
const missingText = (m: unknown) => (Array.isArray(m) ? m.join(" · ") : m == null ? "" : String(m));

export async function liveDeliver(id: string, decision: DeliveryDecision, note?: string, confirmWarnings?: boolean) {
  await call(`deliveries/${id}`, { method: "POST", body: JSON.stringify({ decision, note, confirm_warnings: confirmWarnings }) });
  await pull();
}

/** Images behind the session token (QA screenshots): fetched with the header, shown as a blob URL. */
export async function authedSrc(src: string) {
  const r = await fetch(src, { headers: token ? { authorization: `Bearer ${token}` } : {} });
  if (!r.ok) throw new Error(`HTTP ${r.status}`);
  return URL.createObjectURL(await r.blob());
}

export async function liveInstruct(agent: string, text: string) {
  await call("instruct", { method: "POST", body: JSON.stringify({ agent, text }) });
  await pull();
}

export const isLive = () => get().mode === "live";

liveHooks.decide = liveDecide;
liveHooks.instruct = liveInstruct;
liveHooks.deliver = liveDeliver;
liveHooks.edit = liveEdit;
liveHooks.answer = liveAnswer;
liveHooks.logout = forget;
