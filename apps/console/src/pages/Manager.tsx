import { useStore, managerReport, resolveFlag, briefing, set } from "../data/store";
import { DEPT } from "../data/departments";
import { AgentAvatar, Card, Icon, PageHeader, StatusBadge, Stat } from "../components/ui";
import { ChatPanel, openAgent } from "../components/AgentChat";
import { ago, cx } from "../lib/format";
import { tx } from "../i18n";

export function Manager() {
  const s = useStore((x) => x);
  const rep = managerReport(s);
  const bad = rep.filter((r) => !r.ok);
  const open = s.flags.filter((f) => f.status !== "resolved");
  return (
    <>
      <PageHeader title={tx("المدير (العقل المدبر)")} icon="BrainCircuit"
        sub={tx("المدير هو الإيجنت اللي فوق الكل: بياخد أي تاسك جديد، يختار الإيجنت الصح والفاضي في القسم، يتابعه، ولو حد فشل أو اتأخر أو أداؤه وقع بيعلّم عليه ويبعت تقرير لطارق.")}
        actions={<button className="btn btn-primary" onClick={() => set((st) => { st.chats.push({ id: crypto.randomUUID(), agentId: "manager", from: "agent", text: tx("📨 التقرير اتبعت لطارق (Telegram):\n{0}", [briefing(st)]), at: new Date().toISOString() }); st.flags.forEach((f) => { if (f.status === "open") f.status = "reported"; }); })}><Icon name="Send" size={16} className="rotate-180" />{tx("ابعت التقرير لطارق دلوقتي")}</button>} />
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat label={tx("إيجنتس كويسين")} value={rep.filter((r) => r.ok).length} icon="ThumbsUp" tone="ok" />
        <Stat label={tx("محتاجين متابعة")} value={bad.length} icon="TriangleAlert" tone={bad.length ? "bad" : "ok"} />
        <Stat label={tx("ملاحظات مفتوحة")} value={open.length} icon="Flag" tone="warn" />
        <Stat label={tx("تاسكات وزعها النهارده")} value={s.tasks.filter((t) => t.agent || t.history.length).length} icon="Shuffle" />
      </div>
      <div className="mt-5 grid gap-5 xl:grid-cols-[1fr_420px]">
        <div className="space-y-5">
          <Card title={tx("تقييم كل إيجنت")} icon="Gauge" pad={false}>
            <div className="overflow-x-auto"><table className="w-full text-sm">
              <thead className="text-xs text-muted"><tr className="border-b border-line">{[tx("الإيجنت"), tx("القسم"), tx("الحالة"), tx("الأداء"), tx("خلص"), tx("فشل"), tx("ملاحظات")].map((h) => <th key={h} className="px-4 py-2.5 text-start font-medium">{h}</th>)}</tr></thead>
              <tbody>{rep.map(({ agent: a, issues }) => (
                <tr key={a.id} className="border-b border-line/50 last:border-0 hover:bg-raise/30">
                  <td className="px-4 py-2.5"><button onClick={() => openAgent(a.id)} className="flex items-center gap-2"><AgentAvatar agent={a} size={26} />{a.name}</button></td>
                  <td className="px-4 py-2.5" style={{ color: DEPT[a.dept].color }}>{DEPT[a.dept].short}</td>
                  <td className="px-4 py-2.5"><StatusBadge status={a.status} /></td>
                  <td className="px-4 py-2.5"><div className="flex items-center gap-2"><div className="h-1.5 w-16 overflow-hidden rounded-full bg-line"><div className="h-full rounded-full" style={{ width: `${a.score}%`, background: a.score >= 85 ? "#34d399" : a.score >= 75 ? "#fbbf24" : "#fb7185" }} /></div><span className="num text-xs">{Math.round(a.score)}</span></div></td>
                  <td className="num px-4 py-2.5">{a.tasksDone}</td>
                  <td className={cx("num px-4 py-2.5", a.tasksFailed > 0 && "text-bad")}>{a.tasksFailed}</td>
                  <td className="px-4 py-2.5 text-xs">{issues.length ? <span className="text-warn">{issues.map((i) => tx(i)).join(" · ")}</span> : <span className="text-ok">{tx("تمام")}</span>}</td>
                </tr>))}</tbody>
            </table></div>
          </Card>
          <Card title={tx("اللي المدير علّم عليه")} icon="Flag" pad={false}>
            <ul className="divide-y divide-line/70">
              {s.flags.map((f) => { const a = s.agents.find((x) => x.id === f.agentId)!; return (
                <li key={f.id} className="flex items-start gap-3 px-5 py-3.5">
                  <span className={cx("mt-1 size-2.5 shrink-0 rounded-full", f.severity === "high" ? "bg-bad" : f.severity === "medium" ? "bg-warn" : "bg-muted")} />
                  <AgentAvatar agent={a} size={28} ring={false} />
                  <div className="min-w-0 flex-1"><div className="text-sm font-medium">{a.name}: {f.reason}</div><div className="text-xs text-muted">{f.detail} · {ago(f.at)}</div></div>
                  <span className={cx("chip", f.status === "open" ? "border-warn/30 text-warn" : f.status === "reported" ? "border-accent/30 text-accent" : "border-ok/30 text-ok")}>{f.status === "open" ? tx("مفتوحة") : f.status === "reported" ? tx("اتبعتت لطارق") : tx("اتحلت")}</span>
                  {f.status !== "resolved" && <button className="btn btn-ghost btn-sm" onClick={() => resolveFlag(f.id, "resolved")}>{tx("اتحلت")}</button>}
                </li>); })}
              {!s.flags.length && <li className="px-5 py-8 text-center text-sm text-muted">{tx("مفيش ملاحظات. كل الإيجنتس شغالين كويس.")}</li>}
            </ul>
          </Card>
          <Card title={tx("إزاي المدير بيقرر")} icon="Scale">
            <ul className="grid gap-3 text-sm text-soft md:grid-cols-2">
              {[[tx("التوزيع"), tx("التاسك بيروح للإيجنت الفاضي في القسم الصح، ولو كله مشغول يروح للي أداؤه أعلى ويستنى في الطابور.")],
                [tx("الفشل"), tx("أي run فشل = علامة حمرا، والتاسك يرجع الطابور يتعاد مرة. لو فشل تاني يتحول لأحمد.")],
                [tx("البطء"), tx("لو التاسك واخد أكتر من 3 ساعات في نفس الخطوة = علامة صفرا.")],
                [tx("الجودة"), tx("لو الجودة رجّعت شغل نفس الإيجنت أكتر من مرتين = الأداء بينزل وتتبعت ملاحظة لطارق.")],
                [tx("الصرف"), tx("لو إيجنت قرب من سقف الصرف اليومي بيتوقف ويتبعت تنبيه.")],
                [tx("التقرير"), tx("كل يوم الساعة 8 مع بريفينج جارفيس، وكمان لما تدوس «ابعت التقرير».")]].map(([t, d]) => (
                <li key={t} className="rounded-xl border border-line bg-bg/40 p-3"><b className="text-ink">{t}:</b> {d}</li>
              ))}
            </ul>
          </Card>
        </div>
        <Card title={tx("كلّم المدير")} icon="MessageCircle"><div className="h-[70vh]"><ChatPanel agentId="manager" /></div></Card>
      </div>
    </>
  );
}

export function Chat() {
  const s = useStore((x) => x);
  const talk = s.agents.filter((a) => a.kind !== "planned");
  return (
    <>
      <PageHeader title={tx("جارفيس (البوت)")} icon="MessageSquareText" sub={tx("نفس بوت Telegram بس جوه السيستم. اكتب طلبك بالعربي العادي وجارفيس يحوله لتاسك للقسم الصح. الأوامر: /brief · /tasks · /approvals · /spend")} />
      <div className="grid gap-5 xl:grid-cols-[1fr_300px]">
        <Card pad={false}><div className="h-[72vh] p-3"><ChatPanel agentId="jarvis" big /></div></Card>
        <Card title={tx("أو كلّم إيجنت معين")} icon="Users" pad={false}>
          <ul className="max-h-[66vh] divide-y divide-line/70 overflow-y-auto">
            {talk.map((a) => <li key={a.id}><button onClick={() => openAgent(a.id)} className="flex w-full items-center gap-3 px-4 py-2.5 text-start hover:bg-raise/40"><AgentAvatar agent={a} size={30} /><span className="flex-1"><span className="block text-sm font-medium">{a.name}</span><span className="block text-xs text-muted">{DEPT[a.dept].short}</span></span><StatusBadge status={a.status} /></button></li>)}
          </ul>
        </Card>
      </div>
    </>
  );
}
