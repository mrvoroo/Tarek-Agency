import { ArrowLeft } from "lucide-react";
import { useStore, useMe, briefing } from "../data/store";
import { DEPT, WORK_DEPTS } from "../data/departments";
import { AgentAvatar, Card, Icon, PageHeader, Progress, ReviewBadge, Stat, StageBadge, DemoNote } from "../components/ui";
import { openAgent } from "../components/AgentChat";
import { ago, cx } from "../lib/format";
import { go, href } from "../lib/router";
import { ROLE_INFO } from "../lib/perm";
import { seesSpend } from "../data/scope";
import { tx } from "../i18n";

export default function Dashboard() {
  const s = useStore((x) => x);
  const me = useMe()!;
  const open = s.tasks.filter((t) => !["done", "failed"].includes(t.stage));
  const done = s.tasks.filter((t) => t.stage === "done");
  const rev = s.reviews.filter((r) => ["pending", "checked", "approved"].includes(r.status));
  const info = s.tasks.filter((t) => t.stage === "needs_info");
  const flags = s.flags.filter((f) => f.status === "open");
  const working = s.agents.filter((a) => a.status === "working").length;
  const hour = new Date().getHours();
  const hello = hour < 12 ? tx("صباح الخير") : tx("مساء الخير");

  return (
    <>
      <PageHeader title={tx("{0} يا {1}", [hello, me.name.split(" ")[0]])} icon="Sun"
        sub={<>{tx("دي صورة الوكالة دلوقتي. أنت داخل كـ")}{" "}<b style={{ color: ROLE_INFO[me.role].color }}>{ROLE_INFO[me.role].name}</b>{tx(". أهم حاجة: الحاجات اللي مستنياك تحت في «مستني قرارك».")}</>}
        actions={<><a className="btn btn-ghost" href={href("guide")}><Icon name="BookOpenCheck" size={16} />{tx("إزاي أشغّل السيستم؟")}</a><a className="btn btn-primary" href={href("office")}><Icon name="Building2" size={16} />{tx("افتح المكتب")}</a></>} />

      {s.mode === "demo" && <div className="mb-5"><DemoNote>{tx("أنت في")}{" "}<b>{tx("وضع التجربة")}</b>{tx(": البيانات تجريبية والإيجنتس بيتحركوا لوحدهم عشان تشوف السيستم شغال. مفيش أي إيميل أو حاجة بتتبعت لعميل. لما الـ Keys تيجي، نفس الشاشات دي هتعرض الشغل الحقيقي.")}</DemoNote></div>}

      <div className={cx("grid grid-cols-2 gap-3", seesSpend(me.role) ? "lg:grid-cols-5" : "lg:grid-cols-4")}>
        <Stat label={tx("تاسكات مفتوحة")} value={open.length} hint={tx("{0} شغالين دلوقتي", [s.tasks.filter((t) => t.stage === "running").length])} icon="ListChecks" onClick={() => go("tasks")} />
        <Stat label={tx("خلص النهارده")} value={done.length} hint={tx("بعد الجودة والمراجعة")} icon="CircleCheckBig" tone="ok" onClick={() => go("tasks")} />
        <Stat label={tx("مستني مراجعة بشرية")} value={rev.length} hint={tx("قبل ما يروح للعميل")} icon="ShieldCheck" tone="violet" onClick={() => go("review")} />
        <Stat label={tx("إيجنتس شغالين")} value={`${working}/${s.agents.filter((a) => a.kind !== "planned").length}`} hint={tx("{0} لسه هيتضافوا", [s.agents.filter((a) => a.kind === "planned").length])} icon="Bot" onClick={() => go("office")} />
        {seesSpend(me.role) && <Stat label={tx("صرف الـ AI النهارده")} value={`$${s.agents.reduce((n, a) => n + a.costTodayUsd, 0).toFixed(2)}`} hint={tx("السقف ${0} في اليوم", [s.settings.dailyBudgetUsd])} icon="Gauge" tone="warn" />}
      </div>

      <div className="mt-5 grid gap-5 xl:grid-cols-3">
        <Card className="xl:col-span-2" title={tx("مستني قرارك")} icon="Hand" action={<a href={href("review")} className="text-xs text-accent hover:underline">{tx("كل الموافقات")}</a>} pad={false}>
          <ul className="divide-y divide-line/70">
            {info.map((t) => (
              <li key={t.id} className="flex items-start gap-3 px-5 py-3.5">
                <span className="mt-0.5 grid size-8 shrink-0 place-items-center rounded-lg bg-warn/10 text-warn"><Icon name="CircleHelp" size={16} /></span>
                <div className="min-w-0 flex-1"><div className="text-sm font-medium">{tx("ناقص معلومة:")}{" "}<span className="de">{t.title}</span></div><div className="mt-0.5 text-xs text-muted">{t.needs}</div></div>
                <a href={href("tasks")} className="btn btn-ghost btn-sm">{tx("أكمّلها")}</a>
              </li>
            ))}
            {s.deliveries.filter((d) => d.stage === "review").map((d) => (
              <li key={d.id} className="flex items-start gap-3 px-5 py-3.5">
                <span className="mt-0.5 grid size-8 shrink-0 place-items-center rounded-lg bg-accent/10 text-accent"><Icon name="MonitorPlay" size={16} /></span>
                <div className="min-w-0 flex-1"><div className="text-sm font-medium">{tx("موقع جاهز للمعاينة:")}{" "}<span className="de">{d.client}</span></div><div className="mt-0.5 text-xs text-muted">{d.id} · {ago(d.updatedAt)}</div></div>
                <a href={href(`previews?${d.id}`)} className="btn btn-primary btn-sm">{tx("عاين")}</a>
              </li>
            ))}
            {rev.slice(0, 5).map((r) => (
              <li key={r.id} className="flex items-start gap-3 px-5 py-3.5">
                <span className="mt-0.5 grid size-8 shrink-0 place-items-center rounded-lg bg-violet/10 text-violet"><Icon name={r.kind === "email" ? "Mail" : r.kind === "quote" ? "Receipt" : r.kind === "publish" ? "Rocket" : "Eye"} size={16} /></span>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2 text-sm font-medium"><span className="de">{r.title}</span>{r.needsOwner && <span className="chip border-accent/30 bg-accent/10 text-accent">{tx("محتاج طارق")}</span>}</div>
                  <div className="mt-0.5 text-xs text-muted">{r.client}{" "}{tx("· جهزه")}{" "}{s.agents.find((a) => a.id === r.preparedBy)?.name} · {ago(r.createdAt)}</div>
                </div>
                <ReviewBadge status={r.status} />
                <a href={href(`review?${r.id}`)} className="btn btn-primary btn-sm">{tx("راجع")}</a>
              </li>
            ))}
            {!info.length && !rev.length && <li className="px-5 py-8 text-center text-sm text-muted">{tx("مفيش حاجة مستنياك. 👌")}</li>}
          </ul>
        </Card>

        <Card title={tx("المدير بيقول")} icon="BrainCircuit" action={<a href={href("manager")} className="text-xs text-accent hover:underline">{tx("التقرير")}</a>}>
          <p className="whitespace-pre-wrap text-sm leading-7 text-soft">{tx(briefing(s))}</p>
          {flags.length > 0 && <ul className="mt-3 space-y-2">
            {flags.slice(0, 3).map((f) => { const a = s.agents.find((x) => x.id === f.agentId)!; return (
              <li key={f.id} className={cx("flex items-start gap-2 rounded-lg border p-2.5 text-xs", f.severity === "high" ? "border-bad/30 bg-bad/5" : "border-warn/25 bg-warn/5")}>
                <AgentAvatar agent={a} size={24} ring={false} /><div><b>{a.name}: {f.reason}</b><div className="text-muted">{f.detail}</div></div>
              </li>); })}
          </ul>}
        </Card>
      </div>

      <Card className="mt-5" title={tx("خط الشغل: من المدير لحد العميل")} icon="Workflow" action={<a href={href("departments")} className="text-xs text-accent hover:underline">{tx("كل الأقسام")}</a>}>
        <div className="grid gap-3 md:grid-cols-4 xl:grid-cols-7">
          {WORK_DEPTS.map((d, i) => {
            const tasks = s.tasks.filter((t) => t.dept === d.id && !["done", "failed"].includes(t.stage));
            const agents = s.agents.filter((a) => a.dept === d.id);
            return (
              <a key={d.id} href={href(`dept/${d.id}`)} className="group relative rounded-xl border border-line bg-bg/40 p-3 transition hover:border-line-2 hover:bg-raise/40">
                <div className="flex items-center gap-2"><span className="num grid size-6 place-items-center rounded-full text-[.7rem] font-bold" style={{ background: d.color, color: "#04121a" }}>{d.order}</span><span className="text-sm font-semibold">{d.short}</span></div>
                <div className="mt-3 flex -space-x-2 space-x-reverse">{agents.map((a) => <AgentAvatar key={a.id} agent={a} size={26} />)}</div>
                <div className="mt-3 num text-2xl font-bold">{tasks.length}</div>
                <div className="text-xs text-muted">{tx("تاسك مفتوح")}</div>
                {i < WORK_DEPTS.length - 1 && <ArrowLeft size={14} className="absolute -start-2.5 top-1/2 hidden -translate-y-1/2 text-line-2 xl:block" style={{ insetInlineStart: "auto", left: -11 }} />}
              </a>
            );
          })}
        </div>
      </Card>

      <div className="mt-5 grid gap-5 xl:grid-cols-2">
        <Card title={tx("شغال دلوقتي")} icon="Activity" pad={false}>
          <ul className="divide-y divide-line/70">
            {s.tasks.filter((t) => t.stage === "running").slice(0, 7).map((t) => { const a = s.agents.find((x) => x.id === t.agent); return (
              <li key={t.id} className="flex items-center gap-3 px-5 py-3">
                {a && <button onClick={() => openAgent(a.id)}><AgentAvatar agent={a} size={32} /></button>}
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2"><span className="truncate text-sm font-medium de">{t.title}</span><span className="num text-xs text-muted">{Math.round(t.progress)}%</span></div>
                  <div className="mt-1.5"><Progress value={t.progress} color={DEPT[t.dept].color} /></div>
                  <div className="mt-1 text-[.7rem] text-muted">{a?.name} · {DEPT[t.dept].name}{" "}{tx("· خطوة")}{" "}{t.step + 1}/{t.pipeline.length}</div>
                </div>
              </li>); })}
          </ul>
        </Card>
        <Card title={tx("آخر التسليمات بين الأقسام")} icon="ArrowRightLeft" pad={false}>
          <ul className="divide-y divide-line/70">
            {s.handoffs.slice(0, 7).map((h) => (
              <li key={h.id} className="flex items-center gap-3 px-5 py-3 text-sm">
                <span className="chip" style={{ color: DEPT[h.from].color, background: DEPT[h.from].color + "15" }}>{DEPT[h.from].short}</span>
                <ArrowLeft size={14} className="text-muted" />
                <span className="chip" style={{ color: DEPT[h.to].color, background: DEPT[h.to].color + "15" }}>{DEPT[h.to].short}</span>
                <span className="min-w-0 flex-1 truncate de text-soft">{h.title}</span>
                <span className="text-xs text-muted">{ago(h.at)}</span>
              </li>
            ))}
          </ul>
        </Card>
      </div>
      <Card className="mt-5" title={tx("تاسكات النهارده")} icon="CalendarCheck" pad={false} action={<a href={href("tasks")} className="text-xs text-accent hover:underline">{tx("الكل")}</a>}>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="text-xs text-muted"><tr className="border-b border-line">{[tx("التاسك"), tx("العميل"), tx("القسم"), tx("الإيجنت"), tx("الحالة")].map((h) => <th key={h} className="px-5 py-2.5 text-start font-medium">{h}</th>)}</tr></thead>
            <tbody>
              {s.tasks.slice(0, 8).map((t) => (
                <tr key={t.id} className="border-b border-line/50 last:border-0 hover:bg-raise/30">
                  <td className="px-5 py-2.5"><span className="num me-2 text-xs text-muted">{t.id}</span><span className="de">{t.title}</span></td>
                  <td className="px-5 py-2.5 text-soft de">{t.client}</td>
                  <td className="px-5 py-2.5"><span style={{ color: DEPT[t.dept].color }}>{DEPT[t.dept].short}</span></td>
                  <td className="px-5 py-2.5 text-soft">{s.agents.find((a) => a.id === t.agent)?.name ?? "—"}</td>
                  <td className="px-5 py-2.5"><StageBadge stage={t.stage} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </>
  );
}
