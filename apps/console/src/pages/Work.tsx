import { useState } from "react";
import { ArrowLeft, Plus } from "lucide-react";
import { useStore, useMe, createTask, set, nowIso, get, liveHooks, notify } from "../data/store";
import { DEPT, WORK_DEPTS } from "../data/departments";
import type { DeptId, Task, TaskStage } from "../data/types";
import { AgentAvatar, Card, Drawer, Empty, Icon, PageHeader, Progress, StageBadge, StatusBadge, Tabs } from "../components/ui";
import { openAgent, ChatPanel, AgentSummary } from "../components/AgentChat";
import { ago, cx } from "../lib/format";
import { can } from "../lib/perm";
import { href, useRoute } from "../lib/router";
import { tx } from "../i18n";

export function Departments() {
  const s = useStore((x) => x);
  return (
    <>
      <PageHeader title={tx("الأقسام")} icon="Network" sub={tx("الأقسام مترتبة بترتيب الشغل: من مكتب المدير لحد ما الشغل يوصل للعميل. كلهم بيقروا ويكتبوا في نفس الـ Brain.")} />
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {WORK_DEPTS.map((d) => {
          const agents = s.agents.filter((a) => a.dept === d.id);
          const tasks = s.tasks.filter((t) => t.dept === d.id && !["done", "failed"].includes(t.stage));
          return (
            <a key={d.id} href={href(`dept/${d.id}`)} className="card group block p-5 transition hover:border-line-2">
              <div className="flex items-start justify-between">
                <div className="flex items-center gap-3">
                  <span className="grid size-11 place-items-center rounded-xl" style={{ background: d.color + "1f", color: d.color }}><Icon name={d.icon} size={22} /></span>
                  <div><div className="text-xs text-muted">{tx("خطوة")}{" "}{d.order}</div><div className="text-lg font-bold">{d.name}</div></div>
                </div>
                <ArrowLeft size={16} className="text-muted transition group-hover:-translate-x-1 group-hover:text-ink" />
              </div>
              <p className="mt-3 text-sm leading-relaxed text-soft">{d.description}</p>
              <div className="mt-4 flex items-center justify-between">
                <div className="flex -space-x-2 space-x-reverse">{agents.map((a) => <AgentAvatar key={a.id} agent={a} size={30} />)}</div>
                <div className="text-sm"><b className="num">{tasks.length}</b> <span className="text-muted">{tx("تاسك مفتوح")}</span></div>
              </div>
            </a>
          );
        })}
      </div>
    </>
  );
}

const COLS: { stage: TaskStage[]; title: string }[] = [
  { stage: ["queued", "needs_info"], title: tx("مستني") }, { stage: ["running"], title: tx("شغال") }, { stage: ["review", "approved"], title: tx("مراجعة") }, { stage: ["done"], title: tx("خلص") },
];

export function DeptTab() {
  const route = useRoute();
  const id = route[1] as DeptId;
  const d = DEPT[id];
  const s = useStore((x) => x);
  const [tab, setTab] = useState<"board" | "agents" | "flow">("board");
  const [newOpen, setNewOpen] = useState(false);
  const me = useMe();
  if (!d) return <Empty icon="SearchX" title={tx("القسم ده مش موجود")} />;
  const agents = s.agents.filter((a) => a.dept === id);
  const tasks = s.tasks.filter((t) => t.dept === id || (t.stage === "done" && t.history.some((h) => h.dept === id)));
  const ins = s.handoffs.filter((h) => h.to === id).slice(0, 10), outs = s.handoffs.filter((h) => h.from === id).slice(0, 10);
  return (
    <>
      <div className="mb-4 flex flex-wrap gap-1.5">
        {WORK_DEPTS.map((x) => <a key={x.id} href={href(`dept/${x.id}`)} className={cx("chip h-8 px-3 text-[.8rem]", x.id === id ? "text-ink" : "border-line text-muted hover:text-ink")} style={x.id === id ? { background: x.color + "22", borderColor: x.color + "66" } : undefined}><span className="num">{x.order}</span>{x.short}</a>)}
      </div>
      <PageHeader title={d.name} icon={d.icon} sub={d.description}
        actions={<>
          <a className="btn btn-ghost" href={href(`office/${id}`)}><Icon name="ZoomIn" size={16} />{tx("شوفه في المكتب")}</a>
          {can(me?.role, "tasks.create") && <button className="btn btn-primary" onClick={() => setNewOpen(true)}><Plus size={16} />{tx("تاسك جديد للقسم")}</button>}
        </>} />
      <div className="mb-4"><Tabs value={tab} onChange={setTab} items={[{ id: "board", label: tx("لوحة التاسكات"), count: tasks.length }, { id: "agents", label: tx("الإيجنتس"), count: agents.length }, { id: "flow", label: tx("داخل وخارج القسم") }]} /></div>
      {tab === "board" && (
        <div className="grid gap-4 lg:grid-cols-4">
          {COLS.map((c) => {
            const list = tasks.filter((t) => c.stage.includes(t.stage));
            return (
              <div key={c.title} className="rounded-2xl border border-line bg-panel/50 p-3">
                <div className="mb-3 flex items-center justify-between px-1"><span className="text-sm font-semibold">{c.title}</span><span className="num rounded-md bg-line px-1.5 text-xs">{list.length}</span></div>
                <div className="space-y-2">{list.map((t) => <TaskCard key={t.id} t={t} />)}{!list.length && <div className="rounded-xl border border-dashed border-line py-6 text-center text-xs text-muted">{tx("فاضي")}</div>}</div>
              </div>
            );
          })}
        </div>
      )}
      {tab === "agents" && (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {agents.map((a) => (
            <div key={a.id} className="card p-4">
              <div className="flex items-center gap-3"><AgentAvatar agent={a} size={42} /><div className="flex-1"><div className="font-bold">{a.name}</div><div className="text-xs text-muted ltr text-end">{a.codename} · {a.model}</div></div><StatusBadge status={a.status} /></div>
              <p className="mt-3 text-sm text-soft">{a.role}</p>
              {a.waitingFor && <p className="mt-2 rounded-lg bg-violet/10 px-3 py-2 text-xs text-violet">{tx("مستني:")}{" "}{a.waitingFor}</p>}
              <div className="mt-3 flex flex-wrap gap-1">{a.skills.map((k) => <span key={k} className="chip border-line-2 text-muted ltr">{k}</span>)}</div>
              <div className="mt-4 flex gap-2"><button className="btn btn-primary btn-sm flex-1" onClick={() => openAgent(a.id)}><Icon name="MessageCircle" size={14} />{tx("كلّمه")}</button><a className="btn btn-ghost btn-sm flex-1" href={href(`agent/${a.id}`)}>{tx("التفاصيل")}</a></div>
            </div>
          ))}
        </div>
      )}
      {tab === "flow" && (
        <div className="grid gap-4 lg:grid-cols-2">
          {[[tx("جالنا من"), ins, "from"], [tx("بعتنا لـ"), outs, "to"]].map(([title, list, k]) => (
            <Card key={title as string} title={title as string} icon={k === "from" ? "ArrowDownToLine" : "ArrowUpFromLine"} pad={false}>
              <ul className="divide-y divide-line/70">{(list as typeof ins).map((h) => { const other = DEPT[k === "from" ? h.from : h.to]; return (
                <li key={h.id} className="flex items-center gap-3 px-5 py-3 text-sm"><span className="chip" style={{ color: other.color, background: other.color + "15" }}>{other.short}</span><span className="flex-1 truncate de">{h.title}</span><span className="text-xs text-muted">{ago(h.at)}</span></li>); })}
                {!(list as typeof ins).length && <li className="px-5 py-6 text-center text-sm text-muted">{tx("لسه مفيش")}</li>}
              </ul>
            </Card>
          ))}
        </div>
      )}
      <NewTaskDrawer open={newOpen} onClose={() => setNewOpen(false)} dept={id} />
    </>
  );
}

function TaskCard({ t }: { t: Task }) {
  const a = useStore((s) => s.agents.find((x) => x.id === t.agent));
  return (
    <div className="card-flat p-3">
      <div className="flex items-center justify-between gap-2"><span className="num text-[.7rem] text-muted">{t.id}</span><StageBadge stage={t.stage} /></div>
      <div className="mt-1.5 text-sm font-medium leading-snug de">{t.title}</div>
      <div className="mt-1 text-xs text-muted de">{t.client}</div>
      {t.needs && <div className="mt-2 rounded-md bg-warn/10 px-2 py-1.5 text-xs text-warn">{tx("ناقص:")}{" "}{t.needs}</div>}
      {t.stage === "running" && <div className="mt-2"><Progress value={t.progress} color={DEPT[t.dept].color} /></div>}
      <div className="mt-2 flex items-center justify-between">
        <div className="flex items-center gap-1">{t.pipeline.map((p, i) => <span key={i} title={DEPT[p].name} className="h-1.5 w-4 rounded-full" style={{ background: i < t.step ? DEPT[p].color : i === t.step ? DEPT[p].color + "aa" : "#1d2b45" }} />)}</div>
        {a && <button onClick={() => openAgent(a.id)} className="flex items-center gap-1.5 text-xs text-soft hover:text-ink"><AgentAvatar agent={a} size={20} ring={false} />{a.name}</button>}
      </div>
    </div>
  );
}

const PIPES: Record<string, { label: string; kind: Task["kind"]; pipeline: DeptId[] }> = {
  landing: { label: tx("Landing Page كاملة (مبيعات ← تصميم ← برمجة ← جودة ← تسليم)"), kind: "landing_page", pipeline: ["sales", "uiux", "dev", "qa", "delivery"] },
  ads: { label: tx("Campaign Package (مبيعات ← تسويق ← جودة ← تسليم)"), kind: "ads", pipeline: ["sales", "marketing", "qa", "delivery"] },
  single: { label: tx("تاسك في القسم ده بس"), kind: "internal", pipeline: [] },
};

export function NewTaskDrawer({ open, onClose, dept }: { open: boolean; onClose: () => void; dept?: DeptId }) {
  const me = useMe();
  const [title, setTitle] = useState(""); const [client, setClient] = useState(""); const [pipe, setPipe] = useState(dept ? "single" : "landing"); const [prio, setPrio] = useState<Task["priority"]>(3);
  const [d, setD] = useState<DeptId>(dept ?? "sales");
  const submit = () => {
    if (!title.trim() || !me) return;
    const p = PIPES[pipe];
    createTask({ title: title.trim(), client: client.trim(), kind: p.kind, pipeline: p.pipeline.length ? p.pipeline : [d], priority: prio, by: me.id });
    setTitle(""); setClient(""); onClose();
  };
  return (
    <Drawer open={open} onClose={onClose} title={tx("تاسك جديد")}>
      <div className="space-y-4">
        <label className="block"><span className="label">{tx("عايز إيه؟ (اكتبها ببساطة)")}</span><input className="input mt-1.5" value={title} onChange={(e) => setTitle(e.target.value)} placeholder={tx("مثلًا: Landing Page لعيادة أسنان في برلين")} /></label>
        <label className="block"><span className="label">{tx("العميل (اختياري)")}</span><input className="input mt-1.5 de" value={client} onChange={(e) => setClient(e.target.value)} placeholder="Zahnarztpraxis …" /></label>
        <fieldset><legend className="label">{tx("نوع الشغل")}</legend>
          <div className="mt-1.5 space-y-2">{Object.entries(PIPES).map(([k, p]) => (
            <label key={k} className={cx("flex cursor-pointer items-start gap-3 rounded-xl border p-3 text-sm", pipe === k ? "border-accent/50 bg-accent/5" : "border-line")}>
              <input type="radio" name="pipe" checked={pipe === k} onChange={() => setPipe(k)} className="mt-1 accent-cyan-300" /><span>{p.label}</span>
            </label>))}</div>
        </fieldset>
        {pipe === "single" && <label className="block"><span className="label">{tx("القسم")}</span>
          <select className="input mt-1.5" value={d} onChange={(e) => setD(e.target.value as DeptId)}>{WORK_DEPTS.map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}</select></label>}
        <label className="block"><span className="label">{tx("الأولوية")}</span>
          <select className="input mt-1.5" value={prio} onChange={(e) => setPrio(Number(e.target.value) as Task["priority"])}>
            <option value={1}>{tx("1 · عاجل جدًا")}</option><option value={2}>{tx("2 · عاجل")}</option><option value={3}>{tx("3 · عادي")}</option><option value={4}>{tx("4 · مش مستعجل")}</option><option value={5}>{tx("5 · وقت الفراغ")}</option>
          </select></label>
        <p className="rounded-lg bg-raise/60 p-3 text-xs leading-relaxed text-muted">{tx("المدير هيوزع التاسك على الإيجنت الفاضي في القسم الصح. لو فيه معلومة ناقصة، التاسك هيقف ويظهرلك في «مستني قرارك» بدل ما الإيجنت يألّف.")}</p>
        <button className="btn btn-primary w-full" disabled={!title.trim()} onClick={submit}>{tx("ابعت للمدير")}</button>
      </div>
    </Drawer>
  );
}

export function Tasks() {
  const s = useStore((x) => x);
  const me = useMe();
  const [f, setF] = useState<"open" | "review" | "info" | "done" | "all">("open");
  const [q, setQ] = useState("");
  const [newOpen, setNewOpen] = useState(false);
  const [sel, setSel] = useState<string | null>(window.location.hash.split("?")[1] ?? null);
  const list = s.tasks.filter((t) => (f === "all" ? true : f === "open" ? !["done", "failed"].includes(t.stage) : f === "review" ? t.stage === "review" : f === "info" ? t.stage === "needs_info" : t.stage === "done"))
    .filter((t) => (t.title + t.client + t.id).toLowerCase().includes(q.toLowerCase()));
  const t = s.tasks.find((x) => x.id === sel);
  return (
    <>
      <PageHeader title={tx("كل التاسكات")} icon="ListChecks" sub={tx("أي تاسك في الوكالة: مين ماسكه، في أنهي قسم، ووصل لفين.")} actions={can(me?.role, "tasks.create") && <button className="btn btn-primary" onClick={() => setNewOpen(true)}><Plus size={16} />{tx("تاسك جديد")}</button>} />
      <div className="mb-4 flex flex-wrap items-center gap-3">
        <Tabs value={f} onChange={setF} items={[{ id: "open", label: tx("مفتوحة"), count: s.tasks.filter((t) => !["done", "failed"].includes(t.stage)).length }, { id: "info", label: tx("ناقص معلومات"), count: s.tasks.filter((t) => t.stage === "needs_info").length }, { id: "review", label: tx("مراجعة"), count: s.tasks.filter((t) => t.stage === "review").length }, { id: "done", label: tx("خلصت") }, { id: "all", label: tx("الكل") }]} />
        <input className="input max-w-xs" placeholder={tx("دوّر…")} value={q} onChange={(e) => setQ(e.target.value)} />
      </div>
      <div className="card overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="text-xs text-muted"><tr className="border-b border-line">{[tx("التاسك"), tx("العميل"), tx("الخطوات"), tx("الإيجنت"), tx("آخر تحديث"), tx("الحالة")].map((h) => <th key={h} className="px-4 py-3 text-start font-medium">{h}</th>)}</tr></thead>
          <tbody>
            {list.map((t) => { const a = s.agents.find((x) => x.id === t.agent); return (
              <tr key={t.id} onClick={() => setSel(t.id)} className="cursor-pointer border-b border-line/50 last:border-0 hover:bg-raise/30">
                <td className="px-4 py-3"><div className="num text-[.7rem] text-muted">{t.id} · P{t.priority}</div><div className="font-medium de">{t.title}</div></td>
                <td className="px-4 py-3 text-soft de">{t.client}</td>
                <td className="px-4 py-3"><div className="flex items-center gap-1">{t.pipeline.map((p, i) => <span key={i} title={DEPT[p].name} className="chip h-5 px-1.5 text-[.65rem]" style={{ color: i <= t.step ? DEPT[p].color : "#5b6b86", background: i === t.step ? DEPT[p].color + "1f" : "transparent" }}>{DEPT[p].short}</span>)}</div></td>
                <td className="px-4 py-3">{a ? <span className="flex items-center gap-2"><AgentAvatar agent={a} size={22} ring={false} />{a.name}</span> : <span className="text-muted">—</span>}</td>
                <td className="px-4 py-3 text-xs text-muted">{ago(t.updatedAt)}</td>
                <td className="px-4 py-3"><StageBadge stage={t.stage} /></td>
              </tr>); })}
          </tbody>
        </table>
        {!list.length && <Empty icon="Inbox" title={tx("مفيش تاسكات هنا")} />}
      </div>
      <NewTaskDrawer open={newOpen} onClose={() => setNewOpen(false)} />
      <Drawer open={!!t} onClose={() => setSel(null)} title={t ? <span><span className="num me-2 text-muted">{t.id}</span><span className="de">{t.title}</span></span> : ""}>
        {t && <TaskDetail t={t} />}
      </Drawer>
    </>
  );
}

function TaskDetail({ t }: { t: Task }) {
  const me = useMe();
  const [info, setInfo] = useState("");
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2"><StageBadge stage={t.stage} /><span className="chip border-line-2 text-muted">P{t.priority}</span><span className="text-xs text-muted de">{t.client}</span></div>
      {t.needs && (
        <div className="rounded-xl border border-warn/30 bg-warn/5 p-4">
          <div className="font-semibold text-warn">{tx("التاسك واقف: ناقص معلومة")}</div>
          <p className="mt-1 text-sm text-soft">{t.needs}</p>
          {can(me?.role, "tasks.create") && <div className="mt-3 flex gap-2"><input className="input" value={info} onChange={(e) => setInfo(e.target.value)} placeholder={tx("اكتب المعلومة هنا")} />
            <button className="btn btn-primary" disabled={!info.trim()} onClick={() => {
              if (get().mode === "live" && liveHooks.answer) { void liveHooks.answer(t.id, info).then(() => { notify("اتسجلت والتاسك رجع يشتغل.", "ok"); setInfo(""); }).catch((e: Error) => notify(e.message, "bad")); return; }
              // the answer itself is not kept in the visible history (it may be a tax number or bank data)
              set((s) => { const x = s.tasks.find((y) => y.id === t.id)!; x.history.push({ at: nowIso(), dept: x.dept, agent: me!.id, note: tx("المعلومة الناقصة اتضافت") }); x.needs = undefined; x.stage = "queued"; });
              setInfo(""); notify("اتسجلت والتاسك رجع يشتغل.", "ok");
            }}>{tx("كمّل")}</button></div>}
        </div>
      )}
      <div>
        <div className="label mb-2">{tx("رحلة التاسك")}</div>
        <ol className="relative space-y-3 border-s border-line ps-5">
          {t.pipeline.map((p, i) => (
            <li key={i} className="relative">
              <span className="absolute -start-[27px] top-0.5 grid size-4 place-items-center rounded-full ring-4 ring-panel" style={{ background: i < t.step || t.stage === "done" ? DEPT[p].color : i === t.step ? DEPT[p].color + "99" : "#1d2b45" }} />
              <div className="text-sm font-semibold" style={{ color: i <= t.step ? DEPT[p].color : undefined }}>{DEPT[p].name}</div>
              <div className="text-xs text-muted">{i < t.step ? (t.history.filter((h) => h.dept === p).at(-1)?.note ?? tx("خلص")) : i === t.step ? (t.stage === "running" ? tx("شغال · {0}%", [Math.round(t.progress)]) : tx("دلوقتي هنا")) : tx("لسه")}</div>
            </li>
          ))}
          <li className="relative"><span className="absolute -start-[27px] top-0.5 grid size-4 place-items-center rounded-full bg-violet/40 ring-4 ring-panel" /><div className="text-sm font-semibold text-violet">{tx("مراجعة بشرية ← العميل")}</div><div className="text-xs text-muted">{tx("مفيش حاجة بتروح للعميل من غير موافقة")}</div></li>
        </ol>
      </div>
      {t.history.length > 0 && <div><div className="label mb-2">{tx("السجل")}</div><ul className="space-y-1.5 text-xs">{t.history.slice().reverse().map((h, i) => <li key={i} className="flex gap-2 rounded-lg bg-bg/50 px-3 py-2"><span className="text-muted">{ago(h.at)}</span><span style={{ color: DEPT[h.dept].color }}>{DEPT[h.dept].short}</span><span className="text-soft">{h.note}</span></li>)}</ul></div>}
    </div>
  );
}

export function AgentPage() {
  const route = useRoute();
  const a = useStore((s) => s.agents.find((x) => x.id === route[1]));
  const runs = useStore((s) => s.tasks.filter((t) => t.agent === route[1] || t.history.some((h) => h.agent === route[1])));
  if (!a) return <Empty icon="Bot" title={tx("الإيجنت ده مش موجود")} />;
  return (
    <>
      <PageHeader title={a.name} icon="Bot" sub={<><span className="ltr">{a.codename}</span> · {DEPT[a.dept].name} · <span className="ltr">{a.model}</span></>} actions={<a className="btn btn-ghost" href={href(`office/${a.dept}`)}><Icon name="ZoomIn" size={16} />{tx("مكانه في المكتب")}</a>} />
      <div className="grid gap-5 xl:grid-cols-[380px_1fr]">
        <div className="space-y-5">
          <AgentSummary id={a.id} />
          <Card title={tx("الـ Skills")} icon="Puzzle"><div className="flex flex-wrap gap-1.5">{a.skills.map((k) => <span key={k} className="chip border-line-2 text-soft ltr">{k}</span>)}</div><p className="mt-3 text-xs text-muted">{tx("الـ Skills بتتركب من")}{" "}<span className="ltr">skills/</span>{" "}{tx("و")}{" "}<span className="ltr">agents/{a.id}/skills.json</span>{tx(". أي Skill جديدة لازم تتجرب على")}{" "}<span className="ltr">fixtures/briefs/</span>{" "}{tx("الأول.")}</p></Card>
          <Card title={tx("شغله الأخير")} icon="History" pad={false}><ul className="divide-y divide-line/70">{runs.slice(0, 8).map((t) => <li key={t.id} className="flex items-center justify-between gap-2 px-5 py-2.5 text-sm"><span className="truncate de">{t.title}</span><StageBadge stage={t.stage} /></li>)}{!runs.length && <li className="px-5 py-6 text-center text-sm text-muted">{tx("لسه مفيش")}</li>}</ul></Card>
        </div>
        <Card title={tx("كلّم {0}", [a.name])} icon="MessageCircle" action={<span className="text-xs text-muted">{tx("أي أمر = تاسك متسجل في الـ Brain")}</span>}><div className="h-[62vh]"><ChatPanel agentId={a.id} big /></div></Card>
      </div>
    </>
  );
}
