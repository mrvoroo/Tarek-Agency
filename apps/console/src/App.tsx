import { useEffect, useState } from "react";
import { useMe, simStep, useStore } from "./data/store";
import { detectLive, pull } from "./data/api";
import { useRoute } from "./lib/router";
import { can, type Perm } from "./lib/perm";
import { Shell, Toasts } from "./components/Shell";
import { Component, type ReactNode } from "react";
import { Empty, Locked } from "./components/ui";
import Login from "./pages/Login";
import Dashboard from "./pages/Dashboard";
import Office from "./pages/Office";
import Review from "./pages/Review";
import Mail from "./pages/Mail";
import Previews from "./pages/Previews";
import Guide from "./pages/Guide";
import { Departments, DeptTab, Tasks, AgentPage } from "./pages/Work";
import { Manager, Chat } from "./pages/Manager";
import { Employees, Leave, Payroll, Users, Settings } from "./pages/Team";
import { tx } from "./i18n";

const ROUTES: Record<string, { el: () => React.ReactNode; perm: Perm; title: string }> = {
  dashboard: { el: () => <Dashboard />, perm: "dashboard", title: tx("لوحة التحكم") },
  office: { el: () => <Office />, perm: "office", title: tx("المكتب") },
  chat: { el: () => <Chat />, perm: "agents.chat", title: tx("جارفيس") },
  review: { el: () => <Review />, perm: "review.check", title: tx("المراجعة") },
  previews: { el: () => <Previews />, perm: "review.check", title: tx("معاينة المواقع") },
  mail: { el: () => <Mail />, perm: "mail.view", title: tx("الإيميل") },
  departments: { el: () => <Departments />, perm: "tasks.view", title: tx("الأقسام") },
  dept: { el: () => <DeptTab />, perm: "tasks.view", title: tx("القسم") },
  tasks: { el: () => <Tasks />, perm: "tasks.view", title: tx("التاسكات") },
  agent: { el: () => <AgentPage />, perm: "tasks.view", title: tx("إيجنت") },
  manager: { el: () => <Manager />, perm: "manager.report", title: tx("المدير") },
  hr: { el: () => <Employees />, perm: "hr.view", title: tx("الموظفين") },
  "hr/leave": { el: () => <Leave />, perm: "hr.view", title: tx("الإجازات") },
  "hr/payroll": { el: () => <Payroll />, perm: "hr.salary", title: tx("الرواتب") },
  leave: { el: () => <Leave />, perm: "hr.view", title: tx("الإجازات") },
  payroll: { el: () => <Payroll />, perm: "hr.salary", title: tx("الرواتب") },
  users: { el: () => <Users />, perm: "users.manage", title: tx("الصلاحيات") },
  settings: { el: () => <Settings />, perm: "settings", title: tx("الإعدادات") },
  guide: { el: () => <Guide />, perm: "dashboard", title: tx("دليل التشغيل") },
};

export default function App() {
  const me = useMe();
  const route = useRoute();
  const mode = useStore((s) => s.mode);
  const speed = useStore((s) => s.settings.simSpeed);
  const [live, setLive] = useState(false);

  useEffect(() => { detectLive().then(setLive); }, []);
  // demo: the agency moves by itself. live: refresh from the Brain every 10 s.
  useEffect(() => {
    if (mode === "live") { const t = setInterval(() => pull().catch(() => {}), 10_000); return () => clearInterval(t); }
    const t = setInterval(simStep, 2600 / Math.max(0.5, speed)); return () => clearInterval(t);
  }, [mode, speed]);

  const key = route[0] === "hr" && route[1] ? `hr/${route[1]}` : route[0];
  const r = ROUTES[key];
  useEffect(() => { document.title = `${r?.title ?? tx("غرفة التحكم")} · Tarek Agency`; }, [r]);

  if (!me) return <><Login live={live} /><Toasts /></>;
  return (
    <Shell>
      <Boundary key={key}>{!r ? <Empty icon="SearchX" title={tx("الصفحة دي مش موجودة")} /> : can(me.role, r.perm) ? r.el() : <Locked what={r.title} />}</Boundary>
      <Toasts />
    </Shell>
  );
}

/** One broken screen must never blank the whole console. */
class Boundary extends Component<{ children: ReactNode }, { err: string | null }> {
  state = { err: null as string | null };
  static getDerivedStateFromError(e: unknown) { return { err: e instanceof Error ? e.message : String(e) }; }
  componentDidCatch(e: unknown) { console.error("screen crashed", e); }
  render() {
    if (!this.state.err) return this.props.children;
    return (
      <div className="card-flat mx-auto mt-10 max-w-lg p-6 text-center">
        <div className="text-lg font-semibold">{tx("الصفحة دي وقعت")}</div>
        <p className="mt-2 text-sm text-muted">{tx("باقي السيستم شغال. جرّب تفتحها تاني، ولو اتكررت ابعت لأحمد.")}</p>
        <p className="ltr mt-2 text-xs text-muted">{this.state.err}</p>
        <button className="btn btn-primary mt-4" onClick={() => this.setState({ err: null })}>{tx("جرّب تاني")}</button>
      </div>
    );
  }
}
