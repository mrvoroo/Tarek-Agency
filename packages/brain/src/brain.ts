import { randomUUID } from "node:crypto";
import { requiredApprover, type AgentName, type Approval, type Approver, type Task, type TaskStatus } from "@agency/shared";
import type { Db } from "./db.js";

const id = (p: string) => `${p}_${randomUUID().replace(/-/g, "").slice(0, 12)}`;
const j = (v: unknown) => JSON.stringify(v ?? {});

export interface NewTask {
  owner_agent: AgentName;
  type: string;
  payload?: Record<string, unknown>;
  priority?: number;
  due?: string | null;
  created_by?: string;
}

export interface ConsoleUser { id: string; email: string; name: string; role: string; pass_hash: string; active: boolean; created_at: string }
export interface ManagerFlagRow { id: string; agent: string; severity: "high" | "medium" | "low"; reason: string; detail: string; status: string; created_at: string }

export interface RunRecord {
  agent: string;
  task_id?: string | null;
  model?: string | null;
  mode: "claude" | "mock";
  input_tokens?: number;
  output_tokens?: number;
  cache_read_tokens?: number;
  cost_usd?: number;
  status: "ok" | "error" | "budget_exceeded";
  duration_ms?: number;
  error?: string | null;
}

/** The only way agents and services touch the database. Keeps SQL in one place. */
export class Brain {
  constructor(readonly db: Db) {}

  // ---------- tasks (also the job queue) ----------
  async createTask(t: NewTask): Promise<Task> {
    const [row] = await this.db.query<Task>(
      `INSERT INTO tasks (id, owner_agent, type, payload, priority, due, created_by)
       VALUES ($1,$2,$3,$4::jsonb,$5,$6,$7) RETURNING *`,
      [id("task"), t.owner_agent, t.type, j(t.payload), t.priority ?? 5, t.due ?? null, t.created_by ?? "system"],
    );
    return row;
  }

  /** Atomically takes the most urgent queued task. Safe with several workers on Postgres (SKIP LOCKED). */
  async claimNextTask(agents?: string[]): Promise<Task | null> {
    const filter = agents?.length ? `AND owner_agent = ANY($1::text[])` : "";
    const params = agents?.length ? [agents] : [];
    const rows = await this.db.query<Task>(
      `UPDATE tasks SET status='running', attempts=attempts+1, updated_at=now()
       WHERE id = (SELECT id FROM tasks WHERE status='queued' ${filter}
                   AND (due IS NULL OR due <= now() + interval '1 day')
                   ORDER BY priority, created_at LIMIT 1 FOR UPDATE SKIP LOCKED)
       RETURNING *`,
      params,
    );
    return rows[0] ?? null;
  }

  async finishTask(taskId: string, status: TaskStatus, result?: Record<string, unknown>) {
    await this.db.query(`UPDATE tasks SET status=$2, result=$3::jsonb, updated_at=now() WHERE id=$1`, [taskId, status, j(result)]);
  }

  async requeueTask(taskId: string) {
    await this.db.query(`UPDATE tasks SET status='queued', updated_at=now() WHERE id=$1`, [taskId]);
  }

  /** A human answered a NEEDS_INFORMATION task: store the answer in the payload and queue it again. */
  async answerTask(taskId: string, answer: string, by: string) {
    const rows = await this.db.query<Task>(
      `UPDATE tasks SET payload = payload || jsonb_build_object('answer', $2::text, 'answered_by', $3::text), status='queued', updated_at=now()
       WHERE id=$1 AND status='needs_information' RETURNING *`, [taskId, answer, by]);
    return rows[0] ?? null;
  }

  async getTask(taskId: string) {
    return (await this.db.query<Task>(`SELECT * FROM tasks WHERE id=$1`, [taskId]))[0] ?? null;
  }

  async listTasks(where: { status?: TaskStatus[]; agent?: string; limit?: number } = {}) {
    const conds: string[] = [], params: unknown[] = [];
    if (where.status?.length) { params.push(where.status); conds.push(`status = ANY($${params.length}::text[])`); }
    if (where.agent) { params.push(where.agent); conds.push(`owner_agent = $${params.length}`); }
    params.push(where.limit ?? 50);
    return this.db.query<Task>(
      `SELECT * FROM tasks ${conds.length ? "WHERE " + conds.join(" AND ") : ""} ORDER BY priority, created_at DESC LIMIT $${params.length}`,
      params,
    );
  }

  // ---------- approvals (the gate in front of every external action) ----------
  async requestApproval(a: { action: string; payload: Record<string, unknown>; summary: string; requested_by: string; approver: Approver; task_id?: string | null }): Promise<Approval> {
    const [row] = await this.db.query<Approval>(
      `INSERT INTO approvals (id, action, payload, summary, requested_by, approver, task_id)
       VALUES ($1,$2,$3::jsonb,$4,$5,$6,$7) RETURNING *`,
      [id("apr"), a.action, j(a.payload), a.summary, a.requested_by, requiredApprover(a.action, a.approver), a.task_id ?? null],
    );
    return row;
  }

  /** Reviewer edited the client text before the final yes. Only while pending. */
  async editApprovalText(approvalId: string, text: string) {
    const rows = await this.db.query<Approval>(`UPDATE approvals SET payload = payload || jsonb_build_object('text', $2::text) WHERE id=$1 AND status='pending' RETURNING *`, [approvalId, text]);
    return rows[0] ?? null;
  }

  /** Returns the approval only if it was still pending (prevents double execution from two button presses). */
  async decideApproval(approvalId: string, decision: "approved" | "rejected", decidedBy: string): Promise<Approval | null> {
    const rows = await this.db.query<Approval>(
      `UPDATE approvals SET status=$2, decided_by=$3, decided_at=now() WHERE id=$1 AND status='pending' RETURNING *`,
      [approvalId, decision, decidedBy],
    );
    return rows[0] ?? null;
  }

  async markApproval(approvalId: string, status: "executed" | "failed", error?: string) {
    await this.db.query(`UPDATE approvals SET status=$2, error=$3 WHERE id=$1`, [approvalId, status, error ?? null]);
  }

  async getApproval(approvalId: string) {
    return (await this.db.query<Approval>(`SELECT * FROM approvals WHERE id=$1`, [approvalId]))[0] ?? null;
  }

  async pendingApprovals(approver?: Approver) {
    return approver
      ? this.db.query<Approval>(`SELECT * FROM approvals WHERE status='pending' AND approver=$1 ORDER BY created_at`, [approver])
      : this.db.query<Approval>(`SELECT * FROM approvals WHERE status='pending' ORDER BY created_at`);
  }

  // ---------- agent runs + spend ----------
  async recordRun(r: RunRecord) {
    await this.db.query(
      `INSERT INTO agent_runs (id, agent, task_id, model, mode, input_tokens, output_tokens, cache_read_tokens, cost_usd, status, duration_ms, error)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12)`,
      [id("run"), r.agent, r.task_id ?? null, r.model ?? null, r.mode, r.input_tokens ?? 0, r.output_tokens ?? 0, r.cache_read_tokens ?? 0, r.cost_usd ?? 0, r.status, r.duration_ms ?? 0, r.error ?? null],
    );
  }

  async spendTodayUsd(): Promise<number> {
    const [r] = await this.db.query<{ s: string | number | null }>(`SELECT COALESCE(SUM(cost_usd),0) AS s FROM agent_runs WHERE created_at >= date_trunc('day', now())`);
    return Number(r?.s ?? 0);
  }

  async spendByAgent(days = 30) {
    return this.db.query<{ agent: string; runs: number; cost: number }>(
      `SELECT agent, COUNT(*)::int AS runs, COALESCE(SUM(cost_usd),0)::float AS cost FROM agent_runs
       WHERE created_at >= now() - ($1::int * interval '1 day') GROUP BY agent ORDER BY cost DESC`,
      [days],
    );
  }

  // ---------- log + outbox ----------
  async log(agent: string, summary: string) {
    await this.db.query(`INSERT INTO daily_log (id, agent, summary) VALUES ($1,$2,$3)`, [id("log"), agent, summary]);
  }

  async todaysLog() {
    return this.db.query<{ agent: string; summary: string }>(`SELECT agent, summary FROM daily_log WHERE day = CURRENT_DATE ORDER BY created_at`);
  }

  async outbox(channel: string, recipient: string, body: string, meta: Record<string, unknown> = {}, sent = false) {
    await this.db.query(`INSERT INTO outbox (id, channel, recipient, body, meta, sent) VALUES ($1,$2,$3,$4,$5::jsonb,$6)`, [id("msg"), channel, recipient, body, j(meta), sent]);
  }

  // ---------- projects + deliveries ----------
  async nextNumber(name: string): Promise<number> {
    const [r] = await this.db.query<{ value: number }>(
      `INSERT INTO counters (name, value) VALUES ($1, 1) ON CONFLICT (name) DO UPDATE SET value = counters.value + 1 RETURNING value`,
      [name],
    );
    return r.value;
  }

  async createProject(p: { client_id?: string | null; type: string; package?: string; brief: Record<string, unknown> }) {
    const [row] = await this.db.query<{ id: string }>(
      `INSERT INTO projects (id, client_id, type, package, brief) VALUES ($1,$2,$3,$4,$5::jsonb) RETURNING *`,
      [id("prj"), p.client_id ?? null, p.type, p.package ?? null, j(p.brief)],
    );
    return row;
  }

  async getProject(projectId: string) {
    return (await this.db.query<{ id: string; type: string; brief: Record<string, unknown>; status: string }>(`SELECT * FROM projects WHERE id=$1`, [projectId]))[0] ?? null;
  }

  async createDelivery(projectId: string) {
    const n = await this.nextNumber("delivery");
    const did = `DEL-${String(n).padStart(3, "0")}`;
    await this.db.query(`INSERT INTO deliveries (id, project_id) VALUES ($1,$2)`, [did, projectId]);
    return did;
  }

  async updateDelivery(deliveryId: string, patch: { stage?: string; qa_status?: string; qa_report?: unknown; preview_url?: string; bumpRevision?: boolean }) {
    await this.db.query(
      `UPDATE deliveries SET stage=COALESCE($2,stage), qa_status=COALESCE($3,qa_status), qa_report=COALESCE($4::jsonb,qa_report),
       preview_url=COALESCE($5,preview_url), revision_count=revision_count + $6, updated_at=now() WHERE id=$1`,
      [deliveryId, patch.stage ?? null, patch.qa_status ?? null, patch.qa_report === undefined ? null : j(patch.qa_report), patch.preview_url ?? null, patch.bumpRevision ? 1 : 0],
    );
  }

  async getDelivery(deliveryId: string) {
    return (await this.db.query<{ id: string; project_id: string; stage: string; qa_status: string | null; revision_count: number; preview_url: string | null }>(`SELECT * FROM deliveries WHERE id=$1`, [deliveryId]))[0] ?? null;
  }

  /** Deliveries for the console's preview page: QA checks and the screenshot widths, not the whole report. */
  async listDeliveries(limit = 50) {
    return this.db.query<{ id: string; project_id: string; stage: string; qa_status: string | null; checks: unknown[] | null; shots: string[] | null; revision_count: number; preview_url: string | null; updated_at: string; slug: string | null; client: string | null }>(
      `SELECT d.id, d.project_id, d.stage, d.qa_status, d.qa_report->'checks' AS checks, d.qa_report->'screenshots' AS shots, d.revision_count, d.preview_url, d.updated_at,
              p.brief->>'slug' AS slug, p.brief->'business'->>'name' AS client
       FROM deliveries d LEFT JOIN projects p ON p.id = d.project_id ORDER BY d.updated_at DESC LIMIT $1`, [limit]);
  }

  async saveArtifact(a: { project_id?: string | null; task_id?: string | null; kind: string; path: string; meta?: Record<string, unknown> }) {
    await this.db.query(`INSERT INTO artifacts (id, project_id, task_id, kind, path, meta) VALUES ($1,$2,$3,$4,$5,$6::jsonb)`, [id("art"), a.project_id ?? null, a.task_id ?? null, a.kind, a.path, j(a.meta)]);
  }

  // ---------- console: users, human review, manager flags, agent chat ----------
  async createConsoleUser(u: { email: string; name: string; role: string; pass_hash: string }) {
    const [row] = await this.db.query<ConsoleUser>(
      `INSERT INTO console_users (id, email, name, role, pass_hash) VALUES ($1,lower($2),$3,$4,$5) RETURNING *`,
      [id("usr"), u.email, u.name, u.role, u.pass_hash],
    );
    return row;
  }
  async consoleUserByEmail(email: string) {
    return (await this.db.query<ConsoleUser>(`SELECT * FROM console_users WHERE email=lower($1)`, [email]))[0] ?? null;
  }
  async consoleUser(userId: string) {
    return (await this.db.query<ConsoleUser>(`SELECT * FROM console_users WHERE id=$1`, [userId]))[0] ?? null;
  }
  async countConsoleUsers() {
    return Number((await this.db.query<{ n: number }>(`SELECT COUNT(*)::int AS n FROM console_users`))[0]?.n ?? 0);
  }

  /** A staff reviewer checked the output. Only pending approvals can be checked. */
  async markReviewed(approvalId: string, by: string, note?: string) {
    const rows = await this.db.query<Approval>(`UPDATE approvals SET reviewed_by=$2, reviewed_at=now(), review_note=$3 WHERE id=$1 AND status='pending' RETURNING *`, [approvalId, by, note ?? null]);
    return rows[0] ?? null;
  }

  async recentApprovals(limit = 50) {
    return this.db.query<Approval & { reviewed_by: string | null }>(`SELECT * FROM approvals ORDER BY created_at DESC LIMIT $1`, [limit]);
  }

  async recentTasks(limit = 100) {
    return this.db.query<Task>(`SELECT * FROM tasks ORDER BY updated_at DESC LIMIT $1`, [limit]);
  }

  /** Raw numbers per agent for the Manager's rules (apps/core/src/manager.ts). */
  async agentFacts() {
    const failed = await this.db.query<{ agent: string; n: number }>(`SELECT owner_agent AS agent, COUNT(*)::int AS n FROM tasks WHERE status='failed' AND updated_at >= now() - interval '1 day' GROUP BY owner_agent`);
    const stuck = await this.db.query<{ agent: string; id: string; type: string; hours: number }>(`SELECT owner_agent AS agent, id, type, EXTRACT(EPOCH FROM (now() - updated_at))::float / 3600 AS hours FROM tasks WHERE status='running' AND updated_at < now() - interval '3 hours'`);
    const needsInfo = await this.db.query<{ agent: string; n: number }>(`SELECT owner_agent AS agent, COUNT(*)::int AS n FROM tasks WHERE status='needs_information' GROUP BY owner_agent`);
    const runs = await this.db.query<{ agent: string; total: number; errors: number; cost: number }>(`SELECT agent, COUNT(*)::int AS total, COUNT(*) FILTER (WHERE status <> 'ok')::int AS errors, COALESCE(SUM(cost_usd),0)::float AS cost FROM agent_runs WHERE created_at >= now() - interval '1 day' GROUP BY agent`);
    return { failed, stuck, needsInfo, runs, spendToday: await this.spendTodayUsd() };
  }

  async openFlags() {
    return this.db.query<ManagerFlagRow>(`SELECT * FROM manager_flags WHERE status <> 'resolved' ORDER BY created_at DESC`);
  }
  /** Adds a flag unless the same agent already has an open one with the same reason. Returns it only when new. */
  async raiseFlag(f: { agent: string; severity: string; reason: string; detail: string }) {
    const dup = await this.db.query(`SELECT id FROM manager_flags WHERE agent=$1 AND reason=$2 AND status <> 'resolved'`, [f.agent, f.reason]);
    if (dup.length) return null;
    const [row] = await this.db.query<ManagerFlagRow>(`INSERT INTO manager_flags (id, agent, severity, reason, detail) VALUES ($1,$2,$3,$4,$5) RETURNING *`, [id("flg"), f.agent, f.severity, f.reason, f.detail]);
    return row;
  }
  async setFlagStatus(flagId: string, status: "reported" | "resolved") {
    await this.db.query(`UPDATE manager_flags SET status=$2 WHERE id=$1`, [flagId, status]);
  }

  async addAgentMessage(m: { agent: string; sender: string; body: string; task_id?: string | null }) {
    await this.db.query(`INSERT INTO agent_messages (id, agent, sender, body, task_id) VALUES ($1,$2,$3,$4,$5)`, [id("amsg"), m.agent, m.sender, m.body, m.task_id ?? null]);
  }

  // ---------- numbers for the briefing ----------
  async snapshot() {
    const one = async (sql: string) => Number((await this.db.query<{ n: number }>(sql))[0]?.n ?? 0);
    return {
      newLeads7d: await one(`SELECT COUNT(*)::int AS n FROM leads WHERE created_at >= now() - interval '7 days'`),
      openTasks: await one(`SELECT COUNT(*)::int AS n FROM tasks WHERE status IN ('queued','running')`),
      failedTasks24h: await one(`SELECT COUNT(*)::int AS n FROM tasks WHERE status='failed' AND updated_at >= now() - interval '1 day'`),
      needsInfo: await one(`SELECT COUNT(*)::int AS n FROM tasks WHERE status='needs_information'`),
      pendingApprovals: await one(`SELECT COUNT(*)::int AS n FROM approvals WHERE status='pending'`),
      deliveriesInQa: await one(`SELECT COUNT(*)::int AS n FROM deliveries WHERE stage IN ('qa','review')`),
      spendTodayUsd: await this.spendTodayUsd(),
      spend30dUsd: Number((await this.db.query<{ s: number }>(`SELECT COALESCE(SUM(cost_usd),0)::float AS s FROM agent_runs WHERE created_at >= now() - interval '30 days'`))[0]?.s ?? 0),
    };
  }
}
