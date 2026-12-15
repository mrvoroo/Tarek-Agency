import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { SendHorizontal } from "lucide-react";
import { useStore, useMe, sendToAgent, agentById } from "../data/store";
import { DEPT } from "../data/departments";
import { can } from "../lib/perm";
import { ago, cx } from "../lib/format";
import { AgentAvatar, Drawer, Icon, StatusBadge, Progress } from "./ui";
import { href } from "../lib/router";
import { tx } from "../i18n";

// global "open chat with agent X" (any page can call openAgent)
let openId: string | null = null;
const subs = new Set<() => void>();
export const openAgent = (id: string | null) => { openId = id; subs.forEach((f) => f()); };
const useOpen = () => useSyncExternalStore((l) => { subs.add(l); return () => subs.delete(l); }, () => openId);

export function AgentChatDrawer() {
  const id = useOpen();
  const agent = useStore((s) => agentById(s, id));
  if (!agent) return null;
  return (
    <Drawer open onClose={() => openAgent(null)} title={<span className="flex items-center gap-3"><AgentAvatar agent={agent} size={30} />{agent.name}<span className="text-xs font-normal text-muted ltr">{agent.codename}</span></span>}>
      <AgentSummary id={agent.id} />
      <div className="mt-4 h-[56vh]"><ChatPanel agentId={agent.id} /></div>
      <a className="btn btn-ghost btn-sm mt-3 w-full" href={href(`agent/${agent.id}`)} onClick={() => openAgent(null)}>{tx("صفحة الإيجنت كاملة")}</a>
    </Drawer>
  );
}

export function AgentSummary({ id }: { id: string }) {
  const agent = useStore((s) => agentById(s, id))!;
  const task = useStore((s) => s.tasks.find((t) => t.id === agent.currentTaskId));
  return (
    <div className="card-flat p-4">
      <div className="flex items-center justify-between gap-2"><StatusBadge status={agent.status} /><span className="text-xs text-muted">{DEPT[agent.dept].name}</span></div>
      <p className="mt-2 text-sm text-soft leading-relaxed">{agent.role}</p>
      {agent.waitingFor && <p className="mt-2 rounded-lg bg-violet/10 px-3 py-2 text-xs text-violet">{tx("مستني:")}{" "}{agent.waitingFor}</p>}
      {task && <div className="mt-3 rounded-lg border border-line bg-bg/50 p-3">
        <div className="flex items-center justify-between text-xs"><span className="text-muted">{tx("شغال دلوقتي على")}</span><span className="num text-muted">{task.id}</span></div>
        <div className="mt-1 text-sm font-medium de">{task.title}</div>
        <div className="mt-2"><Progress value={task.progress} color={agent.color} /></div>
      </div>}
      <div className="mt-3 grid grid-cols-3 gap-2 text-center">
        <div className="rounded-lg bg-bg/60 py-2"><div className="num text-lg font-bold">{Math.round(agent.score)}</div><div className="text-[.68rem] text-muted">{tx("الأداء")}</div></div>
        <div className="rounded-lg bg-bg/60 py-2"><div className="num text-lg font-bold">{agent.tasksDone}</div><div className="text-[.68rem] text-muted">{tx("خلص النهارده")}</div></div>
        <div className="rounded-lg bg-bg/60 py-2"><div className="num text-lg font-bold">{agent.tasksFailed}</div><div className="text-[.68rem] text-muted">{tx("فشل")}</div></div>
      </div>
    </div>
  );
}

const QUICK: Record<string, string[]> = {
  jarvis: ["/brief", "/tasks", "/approvals", "/spend"],
  manager: [tx("وصلت لإيه؟"), tx("مين مقصّر النهارده؟"), "/tasks"],
  default: [tx("وصلت لإيه؟"), tx("خلّص اللي في إيدك الأول وبعدين ابدأ الجديد"), tx("اكتب لي ملخص الشغل")],
};

export function ChatPanel({ agentId, big }: { agentId: string; big?: boolean }) {
  const me = useMe();
  const agent = useStore((s) => agentById(s, agentId))!;
  const msgs = useStore((s) => s.chats.filter((c) => c.agentId === agentId));
  const users = useStore((s) => s.users);
  const [text, setText] = useState("");
  const end = useRef<HTMLDivElement>(null);
  useEffect(() => { end.current?.scrollIntoView({ block: "end" }); }, [msgs.length]);
  const allowed = can(me?.role, "agents.chat");
  const send = (t: string) => { if (!t.trim() || !me) return; sendToAgent(agentId, t.trim(), me.id); setText(""); };
  return (
    <div className="flex h-full flex-col overflow-hidden rounded-xl border border-line bg-bg/50">
      <div className="flex-1 space-y-3 overflow-y-auto p-4">
        {msgs.length === 0 && <div className="py-8 text-center text-sm text-muted">{tx("ابدأ الكلام مع")}{" "}{agent.name}{tx(". أي أمر بتكتبه بيتحول لتاسك، وأي حاجة رايحة للعميل بتعدي على المراجعة.")}</div>}
        {msgs.map((m) => {
          const u = users.find((x) => x.id === m.by);
          if (m.from === "system") return <div key={m.id} className="mx-auto max-w-[90%] rounded-lg bg-raise/60 px-3 py-1.5 text-center text-xs text-muted">{m.text}</div>;
          const mine = m.from === "user";
          return (
            <div key={m.id} className={cx("flex items-end gap-2", mine ? "flex-row-reverse" : "")}>
              {!mine && <AgentAvatar agent={agent} size={26} ring={false} />}
              <div className={cx("max-w-[80%] whitespace-pre-wrap rounded-2xl px-3.5 py-2.5 text-sm leading-relaxed", mine ? "rounded-be-md bg-accent/15 text-ink ring-1 ring-accent/25" : "rounded-bs-md bg-raise text-ink")}>
                {m.text}
                <div className="mt-1 text-[.66rem] text-muted">{mine && u ? `${u.name} · ` : ""}{ago(m.at)}{m.taskId && <> · <a className="text-accent underline-offset-2 hover:underline" href={href("tasks")}>{m.taskId}</a></>}</div>
              </div>
            </div>
          );
        })}
        <div ref={end} />
      </div>
      {allowed ? (
        <div className="border-t border-line p-3">
          <div className="mb-2 flex flex-wrap gap-1.5">
            {(QUICK[agentId] ?? QUICK.default).map((qq) => <button key={qq} onClick={() => send(qq)} className="chip border-line-2 bg-panel text-soft hover:text-ink">{qq}</button>)}
          </div>
          <form className="flex gap-2" onSubmit={(e) => { e.preventDefault(); send(text); }}>
            <input className={cx("input", big && "h-12")} value={text} onChange={(e) => setText(e.target.value)} placeholder={agent.kind === "planned" ? tx("الإيجنت ده لسه مش شغال") : tx("اكتب لـ {0}… مثلًا: ركّز على تاسك T-1042 الأول", [agent.name])} aria-label={tx("رسالة")} />
            <button className="btn btn-primary" disabled={!text.trim()} aria-label={tx("ابعت")}><SendHorizontal size={16} className="rotate-180" /></button>
          </form>
        </div>
      ) : <div className="flex items-center gap-2 border-t border-line p-3 text-xs text-muted"><Icon name="Lock" size={14} />{tx("صلاحيتك تتفرج بس.")}</div>}
    </div>
  );
}
