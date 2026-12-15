import { createHmac, randomBytes, scrypt as _scrypt, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";
import { readFile, stat } from "node:fs/promises";
import path from "node:path";
import type { FastifyInstance, FastifyReply, FastifyRequest } from "fastify";
import { z } from "zod";
import { AGENTS, FINANCE_ACTION, logger, requiredApprover, type AgentName, type Approver } from "@agency/shared";
import type { ConsoleUser } from "@agency/brain";
import type { Ctx } from "./context.js";
import { managerCheck, managerReport } from "./manager.js";

const log = logger("console");
const scrypt = promisify(_scrypt) as (pw: string, salt: string, len: number) => Promise<Buffer>;

export type Role = "owner" | "admin" | "reviewer" | "developer" | "viewer";
const ROLES: Role[] = ["owner", "admin", "reviewer", "developer", "viewer"];
/** Who gives the final yes on an approval. Same split as Telegram: Tarek = business, Ahmad = technical. */
const APPROVER_OF: Partial<Record<Role, Approver>> = { owner: "tarek", developer: "ahmad" };
const CAN_REVIEW: Role[] = ["owner", "admin", "reviewer", "developer"];
const SHOT_W = [360, 768, 1280];
/** Money (invoices, quotes, prices, payroll, tax/bank data): owner only. AI spend: owner + developer (cost control). */
export const SEES_FINANCE: Role[] = ["owner"];
export const SEES_SPEND: Role[] = ["owner", "developer"];
const MONEY = /(\d[\d.,]*\s?(€|eur\b|euro|يورو|\$|usd\b))|\biban\b|\bDE\d{2}[\s\d]{10,}|gehalt|lohnabrechnung|rechnung|angebot\s*(nr|nummer|#)|preis\s*:|umsatzsteuer|steuernummer|steuer-id|finanzamt|فاتورة|فواتير|مرتب|راتب|رواتب|ضريب|عرض سعر|عرض السعر|حساب البنك|[€]\s?\d|\binvoice|\bsalar(y|ies)|payroll|payslip|\bmwst\b|zzgl|\bnetto\b|\bbrutto\b|\d\s?(€|eur\b)\s?(pro|\/)\s?(monat|month)/i;
/** AI spend wording (manager flags, budget): owner + developer only. */
const SPEND = /سقف|الصرف|صرف|budget|spend|\$\s?\d|\d\s?\$|\busd\b|kosten|cost/i;
const isSpend = (...parts: unknown[]) => parts.some((x) => x != null && SPEND.test(typeof x === "string" ? x : JSON.stringify(x)));
export const isMoney = (...parts: unknown[]) => parts.some((x) => x != null && MONEY.test(typeof x === "string" ? x : JSON.stringify(x)));
const FINANCE_AGENTS = ["finance"];
const CAN_INSTRUCT: Role[] = ["owner", "admin", "reviewer", "developer"];

export async function hashPassword(pw: string) {
  const salt = randomBytes(16).toString("hex");
  return `scrypt$${salt}$${(await scrypt(pw, salt, 64)).toString("hex")}`;
}
export async function checkPassword(pw: string, stored: string) {
  const [kind, salt, hash] = stored.split("$");
  if (kind !== "scrypt" || !salt || !hash) return false;
  const got = await scrypt(pw, salt, 64), want = Buffer.from(hash, "hex");
  return got.length === want.length && timingSafeEqual(got, want);
}

/** Stateless signed session: userId.expiry.signature. 12 hours. */
export function sessionSigner(secret: string) {
  const sign = (s: string) => createHmac("sha256", secret).update(s).digest("base64url");
  return {
    issue(userId: string, ttlMs = 12 * 3600_000) { const body = `${userId}.${Date.now() + ttlMs}`; return `${body}.${sign(body)}`; },
    verify(token: string | undefined): string | null {
      if (!token) return null;
      const i = token.lastIndexOf("."); if (i < 0) return null;
      const body = token.slice(0, i), sig = Buffer.from(token.slice(i + 1)), want = Buffer.from(sign(body));
      if (sig.length !== want.length || !timingSafeEqual(sig, want)) return null;
      const [uid, exp] = body.split(".");
      return Number(exp) > Date.now() ? uid : null;
    },
  };
}

const MIME: Record<string, string> = { ".html": "text/html; charset=utf-8", ".js": "text/javascript", ".css": "text/css", ".webp": "image/webp", ".png": "image/png", ".svg": "image/svg+xml", ".woff2": "font/woff2", ".woff": "font/woff", ".json": "application/json", ".ico": "image/x-icon" };

export function registerConsole(app: FastifyInstance, ctx: Ctx) {
  const signer = sessionSigner(ctx.config.CONSOLE_SECRET ?? randomBytes(32).toString("hex"));
  if (!ctx.config.CONSOLE_SECRET) log.warn("CONSOLE_SECRET not set: console sessions end when the server restarts");

  // First start: Tarek's owner account from env (never hard-coded).
  const bootstrap = (async () => {
    const { CONSOLE_OWNER_EMAIL: email, CONSOLE_OWNER_PASSWORD: pw } = ctx.config;
    if (email && pw && (await ctx.brain.countConsoleUsers()) === 0) {
      await ctx.brain.createConsoleUser({ email, name: "طارق", role: "owner", pass_hash: await hashPassword(pw) });
      log.info("owner console account created");
    }
  })().catch((e) => log.error("console bootstrap failed", { e: String(e) }));

  const auth = async (req: FastifyRequest, reply: FastifyReply): Promise<ConsoleUser | null> => {
    const uid = signer.verify(String(req.headers.authorization ?? "").replace(/^Bearer /, ""));
    const user = uid ? await ctx.brain.consoleUser(uid) : null;
    if (!user || !user.active) { reply.code(401).send({ error: "سجّل دخول تاني." }); return null; }
    return user;
  };

  const tries = new Map<string, number[]>();
  const DUMMY_HASH = "scrypt$" + "0".repeat(32) + "$" + "0".repeat(128);
  app.get("/console/api/health", async () => ({ ok: true, console: true }));

  app.post("/console/api/login", async (req, reply) => {
    await bootstrap;
    // req.ip honours TRUST_PROXY (Caddy) only; a client-sent X-Forwarded-For is ignored otherwise.
    const ip = req.ip;
    const b = z.object({ email: z.string().email().max(200), password: z.string().min(1).max(200) }).safeParse(req.body);
    if (!b.success) return reply.code(400).send({ error: "الإيميل أو الباسورد مش مظبوط." });
    const acct = `acct:${b.data.email.toLowerCase()}|${ip}`, now = Date.now();
    const recent = (k: string) => (tries.get(k) ?? []).filter((t) => now - t < 900_000);
    if (recent(ip).length >= 10 || recent(acct).length >= 5) return reply.code(429).send({ error: "محاولات كتير. استنى ربع ساعة." });
    const u = await ctx.brain.consoleUserByEmail(b.data.email);
    // always run scrypt, so the response time doesn't tell which emails exist
    const good = await checkPassword(b.data.password, u?.pass_hash ?? DUMMY_HASH);
    if (!u || !u.active || !good) {
      if (tries.size > 10_000) for (const [k, v] of tries) if (!v.some((t) => now - t < 900_000)) tries.delete(k);
      tries.set(ip, [...recent(ip), now]); tries.set(acct, [...recent(acct), now]);
      log.warn("console login failed", { ip });
      return reply.code(401).send({ error: "الإيميل أو الباسورد مش مظبوط." });
    }
    tries.set(acct, []);
    return { token: signer.issue(u.id), user: { id: u.id, name: u.name, role: u.role, email: u.email } };
  });

  app.get("/console/api/state", async (req, reply) => {
    const user = await auth(req, reply); if (!user) return;
    await managerCheck(ctx).catch(() => []);
    const [tasks, approvals, spendByAgent, flags, snap, dels] = await Promise.all([ctx.brain.recentTasks(150), ctx.brain.recentApprovals(80), ctx.brain.spendByAgent(1), ctx.brain.openFlags(), ctx.brain.snapshot(), ctx.brain.listDeliveries(50)]);
    const deliveries = dels.map(({ shots, ...d }) => ({ ...d, shots: (shots ?? []).map((f) => Number(path.basename(f, ".jpg"))).filter((w) => SHOT_W.includes(w)) }));
    const role = user.role as Role, money = SEES_FINANCE.includes(role), spend = SEES_SPEND.includes(role);
    // Server-side projection: what a role must not see never leaves the server (hiding it in the UI is not the protection).
    const vis = {
      tasks: money ? tasks : tasks.filter((t) => !FINANCE_AGENTS.includes(t.owner_agent) && !FINANCE_ACTION.test(t.type) && !isMoney(t.payload, (t as { result?: unknown }).result)),
      approvals: money ? approvals : approvals.filter((a) => !FINANCE_ACTION.test(a.action) && !isMoney(a.summary, a.payload)),
      spendByAgent: spend ? spendByAgent : [],
      flags: flags.filter((f) => (spend || !isSpend(f.reason, f.detail)) && (money || (!FINANCE_AGENTS.includes(f.agent) && (isSpend(f.reason, f.detail) || !isMoney(f.reason, f.detail))))),
      snapshot: spend ? { ...snap } : Object.fromEntries(Object.entries(snap).filter(([k]) => !/spend|usd|cost|budget/i.test(k))) as Partial<typeof snap>,
    };
    if (!money) {
      // counts must not reveal hidden finance rows either
      const hidT = tasks.filter((t) => !vis.tasks.includes(t)), hidA = approvals.filter((a) => !vis.approvals.includes(a));
      const n = (xs: { status: string }[], st: string[]) => xs.filter((x) => st.includes(x.status)).length;
      const s = vis.snapshot as Record<string, number>;
      s.openTasks = Math.max(0, snap.openTasks - n(hidT, ["queued", "running"]));
      s.failedTasks24h = Math.max(0, snap.failedTasks24h - n(hidT, ["failed"]));
      s.needsInfo = Math.max(0, snap.needsInfo - n(hidT, ["needs_information"]));
      s.pendingApprovals = Math.max(0, snap.pendingApprovals - n(hidA, ["pending"]));
    }
    return { ...vis, deliveries, can: { finance: money, spend }, me: { id: user.id, name: user.name, role: user.role } };
  });

  // Review gate: reviewer "check" / "changes" / edits the text → owner/developer final "approve" (runs the executor) or "reject".
  const STATUS: Record<string, number> = { ok: 200, not_found: 404, wrong_approver: 403, decided: 409, failed: 422 };
  app.post("/console/api/approvals/:id", async (req, reply) => {
    const user = await auth(req, reply); if (!user) return;
    const role = user.role as Role;
    const b = z.object({ decision: z.enum(["check", "approve", "reject", "changes", "edit"]), note: z.string().trim().max(1000).optional(), text: z.string().max(20_000).optional() }).safeParse(req.body);
    if (!b.success) return reply.code(400).send({ error: "طلب مش مفهوم." });
    const id = String((req.params as { id: string }).id);
    const a = await ctx.brain.getApproval(id);
    if (!a) return reply.code(404).send({ error: "الطلب ده مش موجود." });
    // money approvals don't exist for roles that may not see money
    if (!SEES_FINANCE.includes(role) && (FINANCE_ACTION.test(a.action) || isMoney(a.summary, a.payload))) return reply.code(404).send({ error: "الطلب ده مش موجود." });
    const { decision, note = "" } = b.data;
    if (decision === "check" || decision === "changes" || decision === "edit") {
      if (!CAN_REVIEW.includes(role)) return reply.code(403).send({ error: "صلاحيتك مش بتسمح بالمراجعة." });
      if (a.status !== "pending") return reply.code(409).send({ error: "الطلب ده اتقرر قبل كده." });
      if (decision === "check") {
        const row = await ctx.brain.markReviewed(id, user.id, note);
        return row ? { ok: true, message: "اتراجع." } : reply.code(409).send({ error: "الطلب ده اتقرر قبل كده." });
      }
      if (decision === "edit") {
        if (!b.data.text?.trim()) return reply.code(400).send({ error: "النص فاضي." });
        await ctx.brain.editApprovalText(id, b.data.text);
        await ctx.brain.log("console", `${id}: النص اتعدل من ${user.name}`);
        return { ok: true, message: "النص اتحفظ." };
      }
      // changes: close this request and give the work back to the agent that prepared it, with the note
      if (!note) return reply.code(400).send({ error: "اكتب التعديل المطلوب." });
      const row = await ctx.brain.decideApproval(id, "rejected", `console:${user.id}`);
      if (!row) return reply.code(409).send({ error: "الطلب ده اتقرر قبل كده." });
      const agent = (AGENTS as readonly string[]).includes(a.requested_by) ? (a.requested_by as AgentName) : "client-success";
      const t = await ctx.brain.createTask({ owner_agent: agent, type: "revise", payload: { title: `تعديل: ${a.summary}`.slice(0, 160), approval_id: id, action: a.action, previous: a.payload, revision_notes: note }, priority: 2, created_by: `console:${user.id}` });
      await ctx.brain.log("console", `${id}: محتاج تعديل من ${user.name}: ${note.slice(0, 300)}`);
      return { ok: true, task_id: t.id, message: "رجع للإيجنت بالتعديل." };
    }
    const as = APPROVER_OF[role];
    if (!as) return reply.code(403).send({ error: "الموافقة الأخيرة لطارق (أو أحمد في التقني)." });
    if (requiredApprover(a.action, a.approver) !== as) return reply.code(403).send({ error: `القرار ده لـ ${requiredApprover(a.action, a.approver) === "tarek" ? "طارق" : "أحمد"}.` });
    if (decision === "reject" && !note) return reply.code(400).send({ error: "اكتب سبب الرفض." });
    if (decision === "approve" && ctx.config.CONSOLE_REQUIRE_REVIEW === "1" && !(a as { reviewed_by?: string | null }).reviewed_by)
      return reply.code(409).send({ error: "لازم موظف يراجعه الأول." });
    const r = await ctx.approvals.decideResult(id, decision === "approve" ? "approved" : "rejected", as, note);
    if (!r.ok) return reply.code(STATUS[r.code] ?? 400).send({ error: r.message });
    return { ok: true, message: r.message };
  });

  // Website previews. approve/reject = client-facing decision → Tarek only, recorded as an approved row in `approvals`.
  // changes = back to the web-builder with the note (any reviewer). Nothing is sent to the client from here.
  app.post("/console/api/deliveries/:id", async (req, reply) => {
    const user = await auth(req, reply); if (!user) return;
    const role = user.role as Role;
    const b = z.object({ decision: z.enum(["approve", "changes", "reject"]), note: z.string().trim().max(2000).optional(), confirm_warnings: z.boolean().optional() }).safeParse(req.body);
    if (!b.success) return reply.code(400).send({ error: "طلب مش مفهوم." });
    const { decision, note = "" } = b.data;
    if (decision === "changes" ? !CAN_REVIEW.includes(role) : role !== "owner") return reply.code(403).send({ error: "الموافقة والرفض لطارق بس." });
    if (decision !== "approve" && !note) return reply.code(400).send({ error: "اكتب السبب أو التعديل المطلوب." });
    const id = String((req.params as { id: string }).id);
    const d = await ctx.brain.getDelivery(id);
    if (!d) return reply.code(404).send({ error: "التسليم ده مش موجود." });
    if (d.stage !== "review") return reply.code(409).send({ error: "التسليم ده اتقرر قبل كده أو لسه بيتبني." });

    if (decision === "approve") {
      const checks = ((d as { qa_report?: { checks?: { ok: boolean; level: string; detail: string }[] } }).qa_report?.checks ?? []).filter((c) => !c.ok);
      if (checks.some((c) => c.level === "fail")) return reply.code(409).send({ error: "فيه أخطاء QA لازم تتصلح الأول. اطلب تعديل." });
      if (checks.length && !b.data.confirm_warnings) return reply.code(409).send({ error: "فيه ملاحظات QA. أكّد إنك شفتها الأول." });
      const a = await ctx.brain.requestApproval({ action: "approve_delivery", payload: { delivery_id: id, note }, summary: `${id}: موافقة على الموقع من الكونسول`, requested_by: `console:${user.id}`, approver: "tarek" });
      const r = await ctx.approvals.decideResult(a.id, "approved", "tarek");
      if (!r.ok) return reply.code(STATUS[r.code] ?? 400).send({ error: r.message });
      // Next step: the email with the link waits for Tarek's "send" in Review (nothing is sent from here).
      const project = await ctx.brain.getProject(d.project_id);
      const biz = ((project?.brief ?? {}) as { business?: { name?: string; email?: string } }).business ?? {};
      const fresh = await ctx.brain.getDelivery(id);
      const link = fresh?.preview_url && /^https?:/.test(fresh.preview_url) ? fresh.preview_url : null;
      await ctx.approvals.request({
        action: "send_client_email", approver: "tarek", requested_by: "client-success", task_id: null,
        summary: `${id}: إيميل لينك المعاينة لـ ${biz.name ?? "العميل"}`,
        payload: { client: biz.name ?? null, to: biz.email ?? "", subject: "Ihre Website-Vorschau ist fertig", delivery_id: id,
          text: `Guten Tag,\n\nIhre neue Website ist als Vorschau fertig. Sie können sie hier ansehen:\n${link ?? "[Preview-Link]"}\n\nBitte schauen Sie sich alles in Ruhe an und geben Sie uns Bescheid, ob Sie Änderungen wünschen.\n\nMit freundlichen Grüßen\nTarek Mahfouz` },
      });
      return { ok: true, message: r.message };
    }
    if (decision === "changes") {
      const project = await ctx.brain.getProject(d.project_id);
      await ctx.brain.updateDelivery(id, { stage: "building", bumpRevision: true });
      const t = await ctx.brain.createTask({ owner_agent: "web-builder", type: "build_site", priority: 2, created_by: `console:${user.id}`, payload: { brief: project?.brief, project_id: d.project_id, delivery_id: id, revision_notes: note } });
      await ctx.brain.log("console", `${id}: تعديل مطلوب من ${user.name}: ${note.slice(0, 300)}`);
      return { ok: true, task_id: t.id };
    }
    await ctx.brain.updateDelivery(id, { stage: "rejected" });
    await ctx.brain.log("console", `${id}: اترفض من ${user.name}: ${note.slice(0, 300)}`);
    return { ok: true };
  });

  // Answer to a NEEDS_INFORMATION task (e.g. the tax number). Money/tax answers are owner only. The task is queued again.
  app.post("/console/api/tasks/:id/answer", async (req, reply) => {
    const user = await auth(req, reply); if (!user) return;
    const role = user.role as Role;
    if (!["owner", "admin", "developer"].includes(role)) return reply.code(403).send({ error: "مش مسموح." });
    const b = z.object({ answer: z.string().trim().min(1).max(4000) }).safeParse(req.body);
    if (!b.success) return reply.code(400).send({ error: "الإجابة فاضية." });
    const id = String((req.params as { id: string }).id);
    const t = await ctx.brain.getTask(id);
    if (!t) return reply.code(404).send({ error: "التاسك ده مش موجود." });
    if (!SEES_FINANCE.includes(role) && (FINANCE_AGENTS.includes(t.owner_agent) || isMoney(t.payload, (t as { result?: unknown }).result))) return reply.code(403).send({ error: "الحاجات المالية والضريبية لطارق بس." });
    const row = await ctx.brain.answerTask(id, b.data.answer, user.id);
    if (!row) return reply.code(409).send({ error: "التاسك ده مش مستني معلومة." });
    await ctx.brain.log("console", `${id}: ${user.name} كمّل المعلومة الناقصة`);
    return { ok: true };
  });

  // QA screenshots of a delivery (workspaces/<slug>/qa/<width>.jpg), behind the console login.
  app.get("/console/api/deliveries/:id/shots/:w", async (req, reply) => {
    const user = await auth(req, reply); if (!user) return;
    if (!CAN_REVIEW.includes(user.role as Role)) return reply.code(403).send({ error: "مش مسموح." });
    const { id, w } = req.params as { id: string; w: string };
    if (!/^\d{3,4}$/.test(w)) return reply.code(404).send({ error: "مش موجود." });
    const [row] = (await ctx.brain.listDeliveries(200)).filter((x) => x.id === id);
    const width = Number(w);
    if (!row?.slug || !/^[a-z0-9-]{2,60}$/.test(row.slug) || !SHOT_W.includes(width)) return reply.code(404).send({ error: "مش موجود." });
    try {
      const buf = await readFile(path.resolve(ctx.config.WORKSPACES_DIR, row.slug, "qa", `${width}.jpg`));
      return reply.header("cache-control", "private, max-age=300").type("image/jpeg").send(buf);
    } catch { return reply.code(404).send({ error: "مش موجود." }); }
  });

  // Instruction to an agent from the console chat = a task in the Brain (the worker runs it). Nothing goes outside.
  app.post("/console/api/instruct", async (req, reply) => {
    const user = await auth(req, reply); if (!user) return;
    if (!CAN_INSTRUCT.includes(user.role as Role)) return reply.code(403).send({ error: "صلاحيتك تتفرج بس." });
    const b = z.object({ agent: z.string().max(40), text: z.string().trim().min(1).max(2000) }).safeParse(req.body);
    if (!b.success) return reply.code(400).send({ error: "الرسالة فاضية." });
    const agent = (AGENTS as readonly string[]).includes(b.data.agent) ? (b.data.agent as AgentName) : "jarvis";
    if (!SEES_FINANCE.includes(user.role as Role) && (FINANCE_AGENTS.includes(agent) || isMoney(b.data.text))) return reply.code(403).send({ error: "الحاجات المالية لطارق بس." });
    const t = await ctx.brain.createTask({ owner_agent: agent, type: "instruction", payload: { title: b.data.text.slice(0, 120), details: b.data.text, from: user.id }, priority: 3, created_by: `console:${user.id}` });
    await ctx.brain.addAgentMessage({ agent, sender: user.id, body: b.data.text, task_id: t.id });
    return { ok: true, task_id: t.id };
  });

  app.get("/console/api/manager/report", async (req, reply) => {
    const user = await auth(req, reply); if (!user) return;
    if (!["owner", "admin", "developer"].includes(user.role)) return reply.code(403).send({ error: "مش مسموح." });
    const text = await managerReport(ctx.brain);
    return { text: SEES_SPEND.includes(user.role as Role) ? text : text.split("\n").filter((l) => !isMoney(l) && !/صرف|spend|\$/i.test(l)).join("\n") };
  });
  app.post("/console/api/manager/report", async (req, reply) => {
    const user = await auth(req, reply); if (!user) return;
    if (!["owner", "admin", "developer"].includes(user.role)) return reply.code(403).send({ error: "مش مسموح." });
    const text = await managerReport(ctx.brain);
    await ctx.notifier.send("tarek", text);
    for (const f of await ctx.brain.openFlags()) if (f.status === "open") await ctx.brain.setFlagStatus(f.id, "reported");
    return { ok: true };
  });

  // The built console (npm run build in apps/console). Hash routing, so one index.html is enough.
  const dist = path.resolve(ctx.config.CONSOLE_DIST);
  app.get("/console", async (_req, reply) => reply.redirect("/console/"));
  app.get("/console/*", async (req, reply) => {
    const rel = String((req.params as { "*": string })["*"] || "index.html");
    const file = path.resolve(dist, rel);
    if (!file.startsWith(dist + path.sep)) return reply.code(404).send();
    try {
      if (!(await stat(file)).isFile()) throw new Error("dir");
      const ext = path.extname(file);
      return reply.header("content-type", MIME[ext] ?? "application/octet-stream")
        .header("cache-control", rel.startsWith("assets/") ? "public, max-age=31536000, immutable" : "no-cache")
        .header("x-robots-tag", "noindex").send(await readFile(file));
    } catch {
      if (rel !== "index.html" && path.extname(rel)) return reply.code(404).send();
      try { return reply.header("content-type", MIME[".html"]).send(await readFile(path.join(dist, "index.html"))); }
      catch { return reply.code(404).send("Console not built: run npm run console:build"); }
    }
  });
}

export const isRole = (r: string): r is Role => (ROLES as string[]).includes(r);
