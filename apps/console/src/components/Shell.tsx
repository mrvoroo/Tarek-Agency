import { useEffect, useState, type ReactNode } from "react";
import { Bell, ChevronDown, LogOut, Menu, Search, X } from "lucide-react";
import { useStore, useMe, logout, login, useNotices } from "../data/store";
import { can, ROLE_INFO, type Perm } from "../lib/perm";
import { cx } from "../lib/format";
import { href, useRoute, go } from "../lib/router";
import { Icon, LangSwitch, UserAvatar } from "./ui";
import { AgentChatDrawer } from "./AgentChat";
import { tx } from "../i18n";

export const NAV: { group: string; items: { path: string; label: string; icon: string; perm: Perm; badge?: "review" | "mail" | "flags" | "leave" | "previews" }[] }[] = [
  { group: tx("الرئيسية"), items: [
    { path: "dashboard", label: tx("لوحة التحكم"), icon: "LayoutDashboard", perm: "dashboard" },
    { path: "office", label: tx("المكتب"), icon: "Building2", perm: "office" },
    { path: "chat", label: tx("جارفيس (البوت)"), icon: "MessageSquareText", perm: "agents.chat" },
  ] },
  { group: tx("الشغل"), items: [
    { path: "review", label: tx("المراجعة والموافقات"), icon: "ShieldCheck", perm: "review.check", badge: "review" },
    { path: "previews", label: tx("معاينة المواقع"), icon: "MonitorPlay", perm: "review.check", badge: "previews" },
    { path: "mail", label: tx("الإيميل"), icon: "Mail", perm: "mail.view", badge: "mail" },
    { path: "departments", label: tx("الأقسام"), icon: "Network", perm: "tasks.view" },
    { path: "tasks", label: tx("كل التاسكات"), icon: "ListChecks", perm: "tasks.view" },
    { path: "manager", label: tx("المدير والتقارير"), icon: "BrainCircuit", perm: "manager.report", badge: "flags" },
  ] },
  { group: tx("الفريق"), items: [
    { path: "hr", label: tx("الموظفين"), icon: "Users", perm: "hr.view" },
    { path: "hr/leave", label: tx("الإجازات"), icon: "CalendarDays", perm: "hr.view", badge: "leave" },
    { path: "hr/payroll", label: tx("الرواتب"), icon: "Wallet", perm: "hr.salary" },
  ] },
  { group: tx("النظام"), items: [
    { path: "users", label: tx("المستخدمين والصلاحيات"), icon: "KeyRound", perm: "users.manage" },
    { path: "settings", label: tx("الربط والإعدادات"), icon: "Settings2", perm: "settings" },
    { path: "guide", label: tx("دليل التشغيل"), icon: "BookOpenCheck", perm: "dashboard" },
  ] },
];

export function Toasts() {
  const list = useNotices();
  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-4 z-[100] flex flex-col items-center gap-2 px-4" aria-live="polite">
      {list.map((n) => (
        <div key={n.id} role="status" className={cx("pointer-events-auto max-w-lg rounded-xl border px-4 py-3 text-sm shadow-2xl shadow-black/40 backdrop-blur", n.tone === "ok" ? "border-ok/40 bg-[#062a22]/95 text-ok" : n.tone === "warn" ? "border-warn/40 bg-[#2a2006]/95 text-warn" : "border-bad/40 bg-[#2a0a12]/95 text-bad")}>{tx(n.text)}</div>
      ))}
    </div>
  );
}

export function Shell({ children }: { children: ReactNode }) {
  const route = useRoute();
  const user = useMe();
  const mode = useStore((s) => s.mode);
  const counts = useStore((s) => ({
    review: s.reviews.filter((r) => r.status === "pending" || r.status === "checked" || r.status === "approved").length,
    mail: s.mails.filter((m) => m.unread).length,
    flags: s.flags.filter((f) => f.status === "open").length,
    leave: s.leaves.filter((l) => l.status === "pending").length,
    previews: s.deliveries.filter((d) => d.stage === "review").length,
  }));
  const [menu, setMenu] = useState(false);
  const [userMenu, setUserMenu] = useState(false);
  const [q, setQ] = useState(false);
  const path = route.join("/");
  useEffect(() => setMenu(false), [path]);
  useEffect(() => {
    const k = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") { e.preventDefault(); setQ((v) => !v); }
      if (e.key === "Escape") { setUserMenu(false); setMenu(false); }
    };
    window.addEventListener("keydown", k); return () => window.removeEventListener("keydown", k);
  }, []);
  if (!user) return null;
  const full = route[0] === "office";

  const side = (
    <nav className="flex h-full flex-col gap-5 overflow-y-auto px-3 pb-4 pt-4">
      <a href={href("dashboard")} className="flex items-center gap-3 px-2">
        <span className="grid size-9 place-items-center rounded-xl bg-gradient-to-br from-accent to-sky-500 text-[#04202a] shadow-[0_0_24px_-4px_#22d3ee]"><Icon name="Orbit" size={20} /></span>
        <span className="leading-tight"><span className="block font-bold">{tx("غرفة التحكم")}</span><span className="block text-[.7rem] text-muted ltr">Tarek Agency OS</span></span>
      </a>
      {NAV.map((g) => {
        const items = g.items.filter((i) => can(user.role, i.perm));
        if (!items.length) return null;
        return (
          <div key={g.group}>
            <div className="label px-2 pb-1.5">{g.group}</div>
            <ul className="space-y-0.5">
              {items.map((i) => {
                const active = path === i.path || (i.path !== "hr" && path.startsWith(i.path + "/")) || (i.path === "departments" && route[0] === "dept");
                const n = i.badge ? counts[i.badge] : 0;
                return (
                  <li key={i.path}>
                    <a href={href(i.path)} aria-current={active ? "page" : undefined} className={cx("group flex h-9 items-center gap-3 rounded-lg px-2.5 text-[.9rem] transition", active ? "bg-accent/10 text-ink ring-1 ring-accent/25" : "text-soft hover:bg-raise hover:text-ink")}>
                      <Icon name={i.icon} size={17} className={active ? "text-accent" : "text-muted group-hover:text-soft"} />
                      <span className="flex-1">{i.label}</span>
                      {n > 0 && <span className="num grid h-5 min-w-5 place-items-center rounded-full bg-accent/15 px-1.5 text-[.7rem] font-bold text-accent">{n}</span>}
                    </a>
                  </li>
                );
              })}
            </ul>
          </div>
        );
      })}
      <LangSwitch className="mt-auto mb-3 self-start sm:hidden" />
      <div className="rounded-xl border border-line bg-bg/60 p-3 text-xs text-muted sm:mt-auto">
        <div className="flex items-center gap-2 font-semibold text-soft"><span className={cx("size-2 rounded-full pulse-dot", mode === "demo" ? "bg-warn" : "bg-ok")} />{mode === "demo" ? tx("وضع التجربة") : tx("متوصل بالـ Brain")}</div>
        <p className="mt-1 leading-relaxed">{mode === "demo" ? tx("بيانات تجريبية بتتحرك لوحدها. مفيش حاجة بتتبعت لحد.") : tx("البيانات حقيقية من agency-core.")}</p>
      </div>
    </nav>
  );

  return (
    <div className="flex h-full">
      <aside className="hidden w-64 shrink-0 border-e border-line bg-panel/60 lg:block">{side}</aside>
      {menu && (
        <div className="fixed inset-0 z-40 lg:hidden">
          <button className="absolute inset-0 bg-black/60" aria-label={tx("إغلاق القائمة")} onClick={() => setMenu(false)} />
          <aside className="relative h-full w-72 border-e border-line bg-panel">{side}</aside>
        </div>
      )}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-14 shrink-0 items-center gap-3 border-b border-line bg-bg/85 px-4 backdrop-blur lg:px-6">
          <button className="btn btn-ghost btn-sm lg:hidden" onClick={() => setMenu(true)} aria-label={tx("القائمة")}><Menu size={16} /></button>
          <button onClick={() => setQ(true)} className="flex h-9 w-full max-w-md items-center gap-2 rounded-lg border border-line bg-panel px-3 text-sm text-muted transition hover:border-line-2">
            <Search size={15} className="shrink-0" /><span className="flex-1 truncate text-start"><span className="sm:hidden">{tx("دوّر…")}</span><span className="hidden sm:inline">{tx("دوّر على صفحة، إيجنت، أو تاسك…")}</span></span><span className="kbd hidden sm:inline">Ctrl K</span>
          </button>
          <div className="ms-auto flex items-center gap-2">
            {mode === "demo" && <span className="chip hidden border-warn/30 bg-warn/10 text-warn sm:inline-flex">{tx("تجربة")}</span>}
            <LangSwitch className="hidden sm:flex" />
            <a href={href("review")} className="btn btn-ghost btn-sm relative" aria-label={tx("المستني موافقتك")}><Bell size={16} />{counts.review > 0 && <span className="absolute -top-1 -end-1 grid size-4 place-items-center rounded-full bg-accent text-[.6rem] font-bold text-[#04202a] num">{counts.review}</span>}</a>
            <div className="relative">
              <button onClick={() => setUserMenu((v) => !v)} className="flex items-center gap-2 rounded-lg px-1.5 py-1 hover:bg-raise">
                <UserAvatar name={user.name} color={user.color} size={30} />
                <span className="hidden text-start leading-tight sm:block"><span className="block text-sm font-semibold">{user.name}</span><span className="block text-[.7rem]" style={{ color: ROLE_INFO[user.role].color }}>{ROLE_INFO[user.role].name}</span></span>
                <ChevronDown size={14} className="text-muted" />
              </button>
              {userMenu && <UserMenu onClose={() => setUserMenu(false)} />}
            </div>
          </div>
        </header>
        <main className={cx("min-w-0 flex-1", full ? "" : "overflow-y-auto px-4 py-6 lg:px-8")}>
          <div className={full ? "h-full" : "mx-auto max-w-[1400px] fade-in"} key={path}>{children}</div>
        </main>
      </div>
      {q && <CommandPalette onClose={() => setQ(false)} />}
      <AgentChatDrawer />
    </div>
  );
}

function UserMenu({ onClose }: { onClose: () => void }) {
  const users = useStore((s) => s.users.filter((u) => u.active));
  const mode = useStore((s) => s.mode);
  const me = useMe();
  return (
    <>
      <button className="fixed inset-0 z-40 cursor-default" onClick={onClose} aria-label={tx("إغلاق")} />
      <div className="card absolute end-0 top-11 z-50 w-72 p-2 fade-in">
        {mode === "demo" && <>
          <div className="label px-2 py-1.5">{tx("جرّب السيستم بصلاحية تانية")}</div>
          {users.map((u) => (
            <button key={u.id} onClick={() => { login(u.id); onClose(); }} className={cx("flex w-full items-center gap-3 rounded-lg px-2 py-2 text-start hover:bg-raise", me?.id === u.id && "bg-raise")}>
              <UserAvatar name={u.name} color={u.color} size={28} />
              <span className="flex-1 text-sm">{u.name}<span className="block text-[.7rem]" style={{ color: ROLE_INFO[u.role].color }}>{ROLE_INFO[u.role].name}</span></span>
            </button>
          ))}
          <div className="my-1 border-t border-line" />
        </>}
        <button onClick={() => { logout(); go("dashboard"); }} className="flex w-full items-center gap-2 rounded-lg px-2 py-2 text-sm text-soft hover:bg-raise"><LogOut size={15} />{tx("خروج")}</button>
      </div>
    </>
  );
}

function CommandPalette({ onClose }: { onClose: () => void }) {
  const [q, setQ] = useState("");
  const me = useMe();
  const agents = useStore((s) => s.agents);
  const tasks = useStore((s) => s.tasks);
  const pages = NAV.flatMap((g) => g.items).filter((i) => can(me?.role, i.perm)).map((i) => ({ k: tx("صفحة"), label: i.label, icon: i.icon, to: i.path }));
  const all = [
    ...pages,
    ...agents.map((a) => ({ k: tx("إيجنت"), label: `${a.name} · ${a.codename}`, icon: "Bot", to: `agent/${a.id}` })),
    ...tasks.slice(0, 40).map((t) => ({ k: tx("تاسك"), label: `${t.id} ${t.title}`, icon: "SquareCheck", to: `tasks?${t.id}` })),
  ];
  const res = all.filter((x) => x.label.toLowerCase().includes(q.toLowerCase())).slice(0, 12);
  return (
    <div className="fixed inset-0 z-[60] flex items-start justify-center p-4 pt-[12vh]" role="dialog" aria-modal="true">
      <button className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={onClose} aria-label={tx("إغلاق")} />
      <div className="card relative w-full max-w-xl overflow-hidden fade-in">
        <div className="flex items-center gap-2 border-b border-line px-4"><Search size={16} className="text-muted" />
          <input autoFocus className="h-12 flex-1 bg-transparent text-sm outline-none" placeholder={tx("اكتب اسم صفحة أو إيجنت أو رقم تاسك…")} value={q} onChange={(e) => setQ(e.target.value)}
            onKeyDown={(e) => { if (e.key === "Escape") onClose(); if (e.key === "Enter" && res[0]) { go(res[0].to); onClose(); } }} />
          <button onClick={onClose} aria-label={tx("إغلاق")}><X size={16} className="text-muted" /></button>
        </div>
        <ul className="max-h-[50vh] overflow-y-auto p-2">
          {res.map((r, i) => (
            <li key={r.k + r.to + i}><button onClick={() => { go(r.to); onClose(); }} className="flex w-full items-center gap-3 rounded-lg px-3 py-2 text-start text-sm hover:bg-raise">
              <Icon name={r.icon} size={16} className="text-muted" /><span className="flex-1 truncate">{r.label}</span><span className="text-[.7rem] text-muted">{r.k}</span></button></li>
          ))}
          {!res.length && <li className="px-3 py-6 text-center text-sm text-muted">{tx("مفيش نتايج")}</li>}
        </ul>
      </div>
    </div>
  );
}
