import { view } from "../i18n";
import { useRef, useSyncExternalStore } from "react";
import { seedState } from "./seed";
import type { Agent, ChatMsg, Delivery, DeptId, ManagerFlag, ReviewItem, State, Task, User } from "./types";
import { DEPT } from "./departments";
import { uid } from "../lib/format";
import { can, type Perm } from "../lib/perm";
import { scoped, seesFinance, seesSpend, isMoney } from "./scope";

const KEY = "agency-console-v3";
const listeners = new Set<() => void>();
let state: State = load();

function load(): State {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) { const s = JSON.parse(raw) as State; if (s.version === seedState().version) return s; }
  } catch { /* private mode or broken json */ }
  return seedState();
}

let saveTimer: number | undefined;
function emit() {
  for (const l of listeners) l();
  window.clearTimeout(saveTimer);
  // live data (real clients, approvals) is never written to localStorage; only the demo is persisted
  saveTimer = window.setTimeout(() => { try { if (state.mode === "demo") localStorage.setItem(KEY, JSON.stringify(state)); } catch { /* quota */ } }, 400);
}

export function set(fn: (s: State) => State | void) {
  const draft = structuredClone(state);
  state = (fn(draft) as State | undefined) ?? draft;
  emit();
}
export const get = () => state;

// ---------------- notices (ephemeral toasts) ----------------
export type Notice = { id: number; text: string; tone: "ok" | "bad" | "warn" };
let notices: Notice[] = [];
const noticeL = new Set<() => void>();
export function notify(text: string, tone: Notice["tone"] = "ok") {
  const n = { id: Date.now() + Math.random(), text, tone };
  notices = [...notices.slice(-3), n]; noticeL.forEach((l) => l());
  window.setTimeout(() => { notices = notices.filter((x) => x.id !== n.id); noticeL.forEach((l) => l()); }, tone === "ok" ? 3500 : 7000);
}
export const useNotices = () => useSyncExternalStore((l) => { noticeL.add(l); return () => { noticeL.delete(l); }; }, () => notices);
const subscribe = (l: () => void) => { listeners.add(l); return () => { listeners.delete(l); }; };
/**
 * Selector hook. Components only ever see the state scoped to the signed-in role (scope.ts) and translated (i18n view).
 * The result is cached per state AND selector, so selectors may return new arrays/objects safely and a changed
 * selector (e.g. another id from props) is never answered from a stale cache.
 */
export function useStore<T>(sel: (s: State) => T): T {
  const cache = useRef<{ s: State; sel: (s: State) => T; v: T } | null>(null);
  return useSyncExternalStore(subscribe, () => {
    if (cache.current && cache.current.s === state && cache.current.sel === sel) return cache.current.v;
    const v = sel(view(scoped(state))); cache.current = { s: state, sel, v }; return v;
  });
}
export function reset() { if (state.mode === "live") return; const me = state.me; state = seedState(); state.me = me; emit(); }

export const me = (s: State = state): User | undefined => s.users.find((u) => u.id === s.me);
export const useMe = () => useStore((s) => s.users.find((u) => u.id === s.me));
export const useCan = (p: Perm) => { const u = useMe(); return can(u?.role, p); };
export const agentById = (s: State, id: string | null | undefined) => s.agents.find((a) => a.id === id);
export const nowIso = () => new Date().toISOString();

// ---------------- actions ----------------
/** Set by api.ts: in live mode the review gate and agent chat go to agency-core (which enforces the same rules). */
export const liveHooks: {
  deliver?: (id: string, d: DeliveryDecision, note?: string, confirmWarnings?: boolean) => Promise<void>;
  decide?: (id: string, d: "check" | "approve" | "reject" | "changes", note?: string) => Promise<void>;
  edit?: (id: string, text: string) => Promise<void>;
  answer?: (taskId: string, answer: string) => Promise<void>;
  instruct?: (agent: string, text: string) => Promise<void>;
  logout?: () => void;
} = {};

export function login(userId: string) { set((s) => { s.me = userId; }); }
/** Live: forget the token and every piece of live data, so the next person on this browser sees nothing. */
export function logout() {
  if (state.mode === "live") { liveHooks.logout?.(); const fresh = seedState(); state = fresh; emit(); return; }
  set((s) => { s.me = null; });
}

function pushChat(s: State, m: Omit<ChatMsg, "id" | "at">) { s.chats.push({ id: uid("c"), at: nowIso(), ...m }); if (s.chats.length > 400) s.chats.splice(0, s.chats.length - 400); }

/** The Manager picks the agent: same department, not planned, least busy, best score. */
export function pickAgent(s: State, dept: DeptId): Agent | undefined {
  const pool = s.agents.filter((a) => a.dept === dept && a.kind !== "planned" && a.status !== "error" && a.status !== "offline");
  return pool.sort((a, b) => Number(!!a.currentTaskId) - Number(!!b.currentTaskId) || b.score - a.score)[0];
}

export function createTask(t: { title: string; client?: string; kind?: Task["kind"]; pipeline: DeptId[]; priority?: Task["priority"]; agent?: string; by: string }) {
  let id = "";
  set((s) => {
    id = `T-${1051 + s.tasks.filter((x) => x.id.startsWith("T-1")).length + s.tick}`;
    const task: Task = {
      id, title: t.title, client: t.client || "داخلي", kind: t.kind ?? "internal", dept: t.pipeline[0], agent: t.agent ?? null, stage: "queued",
      priority: t.priority ?? 3, progress: 0, pipeline: t.pipeline, step: 0, createdAt: nowIso(), updatedAt: nowIso(), history: [], createdBy: t.by,
    };
    s.tasks.unshift(task);
    pushChat(s, { agentId: "manager", from: "system", text: `تاسك جديد ${id}: «${t.title}» → ${DEPT[t.pipeline[0]].name}` });
  });
  return id;
}

/** Message to an agent. In demo mode the agent answers from its state; live mode sends it to agency-core as a task. */
export function sendToAgent(agentId: string, text: string, by: string) {
  if (state.mode === "live" && liveHooks.instruct) {
    set((s) => { pushChat(s, { agentId, from: "user", by, text }); });
    liveHooks.instruct(agentId, text)
      .then(() => set((s) => { pushChat(s, { agentId, from: "system", text: "اتسجلت كتاسك في الـ Brain. الإيجنت هيشتغل عليها والنتيجة هتظهر في التاسكات." }); }))
      .catch((e: Error) => set((s) => { pushChat(s, { agentId, from: "system", text: `ماتبعتتش: ${e.message}` }); }));
    return;
  }
  set((s) => {
    pushChat(s, { agentId, from: "user", by, text });
    const a = agentById(s, agentId);
    if (!a) return;
    const reply = demoReply(s, a, text, by);
    pushChat(s, { agentId, from: "agent", text: reply.text, taskId: reply.taskId, safe: reply.safe });
  });
}

function demoReply(full: State, a: Agent, text: string, by: string): { text: string; taskId?: string; safe?: boolean } {
  const t = text.trim();
  const role = full.users.find((u) => u.id === by)?.role;
  const s = scoped(full); // answers only use what this user may see
  const mine = s.tasks.filter((x) => x.agent === a.id && x.stage !== "done");
  const money = isMoney(t) || /spend|صرف|كام صرفنا|how much|wie viel|kosten|cost|فلوس|ميزانية|budget/i.test(t);
  if (money && !seesSpend(role)) return { text: "دي حاجة مالية، والحاجات المالية لطارق بس. اسألني عن الشغل نفسه.", safe: true };
  if (money && !seesFinance(role) && !/spend|صرف|cost|kosten|budget|ميزانية/i.test(t)) return { text: "دي حاجة مالية، والحاجات المالية لطارق بس. اسألني عن الشغل نفسه.", safe: true };
  if (a.kind === "planned") return { text: `أنا لسه مش شغال. مستني: ${a.waitingFor}. أول ما أحمد يضيف الـ Skill هبدأ أستلم تاسكات.` };
  if (t.startsWith("/brief") || /وصلت لإيه|عامل إيه|ايه الاخبار|إيه الأخبار|status/i.test(t)) {
    if (a.id === "manager" || a.id === "jarvis") return { text: briefing(s) };
    const cur = s.tasks.find((x) => x.id === a.currentTaskId);
    return { text: cur ? `شغال على ${cur.id} «${cur.title}» وخلصت ${Math.round(cur.progress)}% من خطوة ${DEPT[cur.dept].name}. ${mine.length > 1 ? `وعندي ${mine.length - 1} تاسك تاني مستنيين.` : "مفيش حاجة تانية مستنياني."}` : `فاضي دلوقتي ومستني في الاستراحة. خلصت ${a.tasksDone} تاسك النهارده.` };
  }
  if (t.startsWith("/tasks")) return { text: s.tasks.filter((x) => !["done", "failed"].includes(x.stage)).slice(0, 8).map((x) => `• ${x.id} ${x.title} (${DEPT[x.dept].short})`).join("\n") || "مفيش تاسكات مفتوحة." };
  if (t.startsWith("/approvals")) return { text: s.reviews.filter((r) => ["pending", "checked"].includes(r.status)).map((r) => `• ${r.id} ${r.title}`).join("\n") || "مفيش حاجة مستنية موافقة." };
  if (/متأخر|اتأخر|late|overdue|verspät|wartet|واقف/i.test(t)) {
    const late = s.tasks.filter((x) => x.stage === "needs_info" || x.stage === "failed" || (x.due && new Date(x.due) < new Date() && x.stage !== "done"));
    return { text: late.length ? `ده اللي واقف أو متأخر:\n${late.slice(0, 8).map((x) => `• ${x.id} ${x.title}${x.needs ? ` (ناقص: ${x.needs})` : ""}`).join("\n")}` : "مفيش حاجة متأخرة دلوقتي." };
  }
  if (t.startsWith("/spend") || (money && /spend|صرف|cost|kosten|budget|ميزانية|how much|كام/i.test(t))) return { text: `الصرف النهارده $${s.agents.reduce((n, x) => n + x.costTodayUsd, 0).toFixed(2)} من سقف $${s.settings.dailyBudgetUsd}. (وضع التجربة: مفيش صرف حقيقي)` };
  // anything else = an instruction → becomes a task for this agent (Jarvis/Manager route it)
  const dept = a.id === "jarvis" || a.id === "manager" ? guessDept(t) : a.dept;
  const target = a.id === "jarvis" || a.id === "manager" ? pickAgent(s, dept) : a;
  const id = `T-${2000 + full.tick + full.tasks.length}`;
  full.tasks.unshift({ id, title: t.length > 70 ? t.slice(0, 70) + "…" : t, client: "داخلي", kind: "internal", dept, agent: null, stage: "queued", priority: 2, progress: 0, pipeline: [dept], step: 0, createdAt: nowIso(), updatedAt: nowIso(), history: [], createdBy: by });
  return { taskId: id, text: `تمام، فهمت: «${t}». عملتها تاسك ${id} ${target ? `لـ ${target.name}` : ""} في ${DEPT[dept].name}. أي حاجة رايحة للعميل هتعدي على المراجعة الأول.` };
}

function guessDept(t: string): DeptId {
  if (/عرض سعر|angebot|offer|quote/i.test(t)) return "sales";
  if (/تصميم|ui|ux|ألوان|design|نص|copy/i.test(t)) return "uiux";
  if (/موقع|برمج|كود|website|seite|build|preview/i.test(t)) return "dev";
  if (/إعلان|اعلان|حملة|ads|google|meta|تسويق/i.test(t)) return "marketing";
  if (/جودة|qa|اختبار|audit|راجع/i.test(t)) return "qa";
  if (/عميل|تسليم|client|kunde/i.test(t)) return "delivery";
  if (/فاتورة|فلوس|rechnung|invoice|مالية/i.test(t)) return "exec";
  if (/عرض سعر|angebot|offer|quote|lead|ليد/i.test(t)) return "sales";
  return "sales";
}

export function briefing(s: State) {
  const open = s.tasks.filter((x) => !["done", "failed"].includes(x.stage));
  const done = s.tasks.filter((x) => x.stage === "done").length;
  const rev = s.reviews.filter((r) => ["pending", "checked"].includes(r.status)).length;
  const info = s.tasks.filter((x) => x.stage === "needs_info");
  const flags = s.flags.filter((f) => f.status !== "resolved");
  return [
    `📋 النهارده: ${open.length} تاسك مفتوح · ${done} خلص · ${rev} مستني مراجعة بشرية.`,
    info.length ? `❓ ناقص معلومات: ${info.map((x) => `${x.id} (${x.needs})`).join(" · ")}` : "✅ مفيش تاسك واقف على معلومة ناقصة.",
    flags.length ? `⚠️ ملاحظات المدير: ${flags.map((f) => `${agentById(s, f.agentId)?.name}: ${f.reason}`).join(" · ")}` : "🟢 كل الإيجنتس شغالين كويس.",
  ].join("\n");
}

// ---------------- website previews (deliveries) ----------------
export type DeliveryDecision = "approve" | "changes" | "reject";
/** Who may press which button. Same rules on the server (console-api /deliveries/:id). */
export function canDecideDelivery(role: User["role"], d: DeliveryDecision) {
  return d === "changes" ? can(role, "review.check") : role === "owner"; // client-facing yes/no = Tarek only
}
export function deliveryAction(id: string, d: DeliveryDecision, by: User, note = "", confirmWarnings = false) {
  if (!canDecideDelivery(by.role, d) || (d !== "approve" && !note.trim())) return;
  const cur = state.deliveries.find((y) => y.id === id);
  if (d === "approve" && cur) {
    const bad = cur.checks.filter((c) => !c.ok);
    if (bad.some((c) => c.level === "fail")) { notify("فيه أخطاء QA لازم تتصلح الأول. اطلب تعديل.", "bad"); return; }
    if (bad.length && !confirmWarnings) { notify("فيه ملاحظات QA. أكّد إنك شفتها الأول.", "warn"); return; }
  }
  if (state.mode === "live" && liveHooks.deliver) { void liveHooks.deliver(id, d, note, confirmWarnings).then(() => notify(d === "approve" ? "اتوافق عليه. إيميل اللينك مستنيك في المراجعة." : d === "changes" ? "رجع للمبرمج بالتعديل." : "اترفض.", "ok")).catch((e: Error) => notify(e.message, "bad")); return; }
  set((s) => {
    const x = s.deliveries.find((y) => y.id === id);
    if (!x || x.stage !== "review") return;
    const log = (text: string) => { x.log.push({ at: nowIso(), by: by.id, text }); x.updatedAt = nowIso(); };
    if (d === "approve") {
      x.stage = "approved"; log(note ? `موافقة: ${note}` : "موافقة على الموقع");
      // Next step goes through the review gate like every client message: the link is only sent after Tarek presses "send".
      s.reviews.unshift({
        id: uid("R"), taskId: null, kind: "preview", title: `Preview-Link an ${x.client} schicken`, client: x.client, to: x.clientEmail, preparedBy: "client-success",
        contentDe: `Guten Tag,\n\nIhre neue Website ist als Vorschau fertig. Sie können sie hier ansehen:\n${x.previewUrl ?? "[Preview-Link]"}\n\nBitte schauen Sie sich alles in Ruhe an und geben Sie uns Bescheid, ob Sie Änderungen wünschen.\n\nMit freundlichen Grüßen\nTarek Mahfouz`,
        summaryAr: `طارق وافق على ${x.id}. ده الإيميل اللي هيوصل للعميل باللينك.`, checklist: [{ label: "اللينك شغال ومفتوح", ok: null }, { label: "اسم العميل صح", ok: null }],
        status: "pending", needsOwner: true, createdAt: nowIso(), log: [{ at: nowIso(), by: by.id, text: "اتعمل بعد الموافقة على الموقع" }],
      });
      pushChat(s, { agentId: "manager", from: "system", text: `✅ ${x.id} اتوافق عليه. إيميل اللينك مستني «ابعت» في المراجعة.` });
    }
    if (d === "changes") {
      x.stage = "building"; x.revision += 1; log(`محتاج تعديل: ${note}`);
      const tid = `T-${1051 + s.tasks.length + s.tick}`;
      s.tasks.unshift({ id: tid, title: `Revision ${x.revision}: ${x.title}`, client: x.client, kind: "landing_page", dept: "dev", agent: null, stage: "queued", priority: 2, progress: 0, pipeline: ["dev", "qa", "delivery"], step: 0, createdAt: nowIso(), updatedAt: nowIso(), history: [{ at: nowIso(), dept: "delivery", agent: by.id, note: `تعديل مطلوب على ${x.id}: ${note}` }], createdBy: by.id, deliveryId: x.id });
      pushChat(s, { agentId: "manager", from: "system", text: `↩️ ${x.id} رجع للمبرمج بتعديل (${tid}): ${note}` });
    }
    if (d === "reject") { x.stage = "rejected"; log(`اترفض: ${note}`); pushChat(s, { agentId: "manager", from: "system", text: `⛔ ${x.id} اترفض: ${note}` }); }
  });
}
export const deliveryOf = (s: State, id: string): Delivery | undefined => s.deliveries.find((d) => d.id === id);

// ---------------- review gate ----------------
function alertLater(msg: string) { notify(msg, "bad"); }
const PLACEHOLDER = /\[[^\]\n]{2,80}\]/;
export function reviewAction(id: string, action: "check" | "changes" | "approve" | "reject" | "send", by: User, note?: string) {
  if (state.mode === "live" && liveHooks.decide) {
    // live: "approve"/"send" are one step on the server (the executor sends after the final yes)
    const r0 = state.reviews.find((x) => x.id === id);
    if ((action === "approve" || action === "send") && r0 && PLACEHOLDER.test(r0.contentDe)) { notify("النص لسه فيه [خانة فاضية]. عدّلها الأول.", "bad"); return; }
    const d = action === "check" ? "check" : action === "approve" || action === "send" ? "approve" : action === "changes" ? "changes" : "reject";
    void liveHooks.decide(id, d, note).then(() => notify(d === "approve" ? "اتوافق عليه." : d === "check" ? "اتراجع." : d === "changes" ? "رجع للإيجنت بالتعديل." : "اترفض.", "ok")).catch((e: Error) => alertLater(e.message));
    return;
  }
  const r1 = state.reviews.find((x) => x.id === id);
  if ((action === "approve" || action === "send") && r1 && PLACEHOLDER.test(r1.contentDe)) { notify("النص لسه فيه [خانة فاضية]. عدّلها الأول.", "bad"); return; }
  if ((action === "send") && r1?.kind !== "report" && r1 && !r1.to && r1.kind !== "publish") { notify("مفيش مستلم للإيميل ده.", "bad"); return; }
  set((s) => {
    const r = s.reviews.find((x) => x.id === id);
    if (!r) return;
    const log = (text: string) => r.log.push({ at: nowIso(), by: by.id, text });
    const finalAllowed = by.role === "owner" || (s.settings.reviewerCanSend && !r.needsOwner && can(by.role, "review.check"));
    if (action === "check") { r.status = "checked"; r.checkedBy = by.id; log(note ? `اتراجع: ${note}` : "اتراجع وكله تمام"); }
    if (action === "changes") { r.status = "changes"; log(`محتاج تعديل: ${note ?? ""}`); sendBack(s, r, note ?? "تعديل"); }
    if (action === "reject") { r.status = "rejected"; r.decidedBy = by.id; log(`اترفض: ${note ?? ""}`); }
    if (action === "approve" && finalAllowed) { r.status = "approved"; r.decidedBy = by.id; log("موافقة نهائية"); }
    if (action === "send" && (r.status === "approved" || (finalAllowed && r.status === "checked"))) {
      r.status = "sent"; r.decidedBy ??= by.id; log(s.mode === "demo" ? "اتبعت (وضع تجربة: اتسجل في الـ outbox بس)" : "اتبعت");
      const t = s.tasks.find((x) => x.id === r.taskId);
      if (t) { t.stage = "done"; t.progress = 100; t.updatedAt = nowIso(); free(s, t.agent); }
      const m = r.mailId ? s.mails.find((x) => x.id === r.mailId) : undefined;
      if (m) { m.status = "replied"; m.sent = true; }
    }
  });
}

function sendBack(s: State, r: ReviewItem, note: string) {
  const t = s.tasks.find((x) => x.id === r.taskId);
  if (!t) return;
  const prev = Math.max(0, t.pipeline.indexOf("delivery") - 1);
  handoff(s, t, t.pipeline[prev] ?? t.dept, `رجعت من المراجعة: ${note}`);
  t.step = prev; t.stage = "queued"; t.progress = 0;
}

// ---------------- the agency simulation (demo mode only) ----------------

function free(s: State, agentId: string | null) {
  const a = agentById(s, agentId);
  if (a) { a.currentTaskId = null; if (a.status !== "error") a.status = "idle"; }
}

function handoff(s: State, t: Task, to: DeptId, note: string) {
  const fromAgent = t.agent ?? "manager";
  s.handoffs.unshift({ id: uid("H"), at: nowIso(), taskId: t.id, title: t.title, from: t.dept, to, fromAgent, toAgent: null });
  if (s.handoffs.length > 60) s.handoffs.length = 60;
  t.history.push({ at: nowIso(), dept: t.dept, agent: fromAgent, note });
  free(s, t.agent);
  t.dept = to; t.agent = null;
}

function flag(s: State, agentId: string, severity: ManagerFlag["severity"], reason: string, detail: string) {
  if (s.flags.some((f) => f.agentId === agentId && f.reason === reason && f.status === "open")) return;
  s.flags.unshift({ id: uid("F"), agentId, severity, reason, detail, at: nowIso(), status: "open" });
  pushChat(s, { agentId: "manager", from: "system", text: `⚠️ علّمت على ${agentById(s, agentId)?.name}: ${reason}. ${detail}` });
}

const rnd = (a: number, b: number) => a + Math.random() * (b - a);

export function simStep() {
  set((s) => {
    if (s.mode !== "demo" || !s.settings.simOn) return;
    s.tick++;
    // 1) Manager assigns queued work to free agents of the right department
    for (const t of s.tasks.filter((x) => x.stage === "queued").sort((a, b) => a.priority - b.priority)) {
      const a = pickAgent(s, t.dept);
      if (!a || a.currentTaskId) continue;
      a.currentTaskId = t.id; a.status = "working"; t.agent = a.id; t.stage = "running"; t.updatedAt = nowIso();
    }
    // 2) running work moves forward
    for (const t of s.tasks.filter((x) => x.stage === "running")) {
      const a = agentById(s, t.agent);
      if (!a) { t.stage = "queued"; continue; }
      if (Math.random() < 0.012) { // failure → Manager catches it
        a.status = "error"; a.tasksFailed++; a.score = Math.max(40, a.score - 6); t.stage = "queued"; t.agent = null; a.currentTaskId = null;
        flag(s, a.id, "high", "فشل في تاسك", `${t.id} «${t.title}» فشل. المدير رجّعه للطابور وهيتعاد.`);
        continue;
      }
      t.progress = Math.min(100, t.progress + rnd(3, 11) * s.settings.simSpeed);
      t.updatedAt = nowIso();
      a.costTodayUsd = 0; // mock mode: no real spend
      if (t.progress < 100) continue;
      a.tasksDone++; a.score = Math.min(99, a.score + 0.4);
      // QA can send it back
      if (t.dept === "qa" && Math.random() < 0.18 && t.step > 0) {
        const back = t.pipeline[t.step - 1];
        handoff(s, t, back, "QA: REVISE (Mobile Layout)"); t.step--; t.stage = "queued"; t.progress = 0;
        continue;
      }
      if (t.step < t.pipeline.length - 1) {
        const next = t.pipeline[t.step + 1];
        handoff(s, t, next, `خلصت ${DEPT[t.dept].short}`); t.step++; t.stage = "queued"; t.progress = 0;
        continue;
      }
      // a website revision goes back to the preview page, not into a new "Lieferung" message
      if (t.deliveryId) {
        const dl = s.deliveries.find((x) => x.id === t.deliveryId);
        if (dl && dl.stage === "building") { dl.stage = "review"; dl.updatedAt = nowIso(); dl.log.push({ at: nowIso(), by: a.id, text: "التعديل خلص وعدى الـ QA. رجع للمعاينة" }); }
        t.stage = "done"; t.progress = 100; free(s, a.id);
        continue;
      }
      // last step: anything for a client stops at the human review gate
      if (t.dept === "delivery") {
        t.stage = "review";
        s.reviews.unshift({
          id: uid("R"), taskId: t.id, kind: t.kind === "ads" ? "campaign" : "preview", title: `Lieferung: ${t.title}`, client: t.client, preparedBy: a.id,
          summaryAr: "الشغل خلص وعدى الجودة. راجع الرسالة قبل ما تروح للعميل.", contentDe: `Sehr geehrte Damen und Herren,\n\nIhre Unterlagen zu „${t.title}" sind fertig zur Ansicht.\n\nMit freundlichen Grüßen\nTarek Mahfouz`,
          checklist: [{ label: "النص ألماني Sie-Form", ok: null }, { label: "اللينكات شغالة", ok: null }, { label: "مفيش وعود أو أرقام مش متأكدين منها", ok: null }],
          status: "pending", needsOwner: t.kind === "ads", createdAt: nowIso(), log: [{ at: nowIso(), by: a.id, text: "اتجهز للمراجعة" }],
        });
        free(s, a.id);
      } else { t.stage = "done"; free(s, a.id); }
    }
    // 3) agents in error recover after the Manager restarts them
    for (const a of s.agents) if (a.status === "error" && Math.random() < 0.25) a.status = "idle";
    // 4) slow agents get flagged
    for (const a of s.agents) {
      const cur = s.tasks.find((x) => x.id === a.currentTaskId);
      if (cur && Date.now() - new Date(cur.history.at(-1)?.at ?? cur.createdAt).getTime() > 3 * 3600_000 && a.score < 85) flag(s, a.id, "medium", "بطء", `${cur.id} واخد وقت أكتر من المعتاد.`);
    }
    // 5) new work arrives (lead form / email)
    if (s.tick % 22 === 0) {
      const n = s.tick;
      const ideas = [
        { title: `Lead Audit: Friseursalon Muster ${n}`, kind: "lead" as const, pipeline: ["sales"] as DeptId[] },
        { title: `Landing Page: Kanzlei Muster ${n}`, kind: "landing_page" as const, pipeline: ["sales", "uiux", "dev", "qa", "delivery"] as DeptId[] },
        { title: `Campaign Package: Meta (Fitness Muster ${n})`, kind: "ads" as const, pipeline: ["sales", "marketing", "qa", "delivery"] as DeptId[] },
      ];
      const i = ideas[n % ideas.length];
      s.tasks.unshift({ id: `T-${3000 + n}`, title: i.title, client: "Demo", kind: i.kind, dept: i.pipeline[0], agent: null, stage: "queued", priority: 3, progress: 0, pipeline: i.pipeline, step: 0, createdAt: nowIso(), updatedAt: nowIso(), history: [], createdBy: "form" });
    }
    // keep the list small
    const doneOld = s.tasks.filter((x) => x.stage === "done");
    if (doneOld.length > 25) s.tasks = s.tasks.filter((x) => x.stage !== "done" || doneOld.indexOf(x) < 25);
  });
}

export function resolveFlag(id: string, status: ManagerFlag["status"]) { set((s) => { const f = s.flags.find((x) => x.id === id); if (f) f.status = status; }); }

/** Manager report for Tarek: which agents under-perform and why. Same rules as apps/core/src/manager.ts. */
export function managerReport(s: State) {
  return s.agents.filter((a) => a.kind !== "planned").map((a) => {
    const issues: string[] = [];
    if (a.status === "error") issues.push("واقع دلوقتي");
    if (a.tasksFailed >= 2) issues.push(`${a.tasksFailed} تاسك فشلوا`);
    if (a.score < 80) issues.push(`الأداء ${Math.round(a.score)}/100`);
    const open = s.flags.filter((f) => f.agentId === a.id && f.status !== "resolved").length;
    if (open) issues.push(`${open} ملاحظة مفتوحة`);
    return { agent: a, issues, ok: issues.length === 0 };
  });
}
