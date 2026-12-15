import { useEffect, useState } from "react";
import { useMe, simStep, useStore } from "./data/store";
import { detectLive, pull } from "./data/api";
import { useRoute } from "./lib/router";
import { can, type Perm } from "./lib/perm";
import { Shell } from "./components/Shell";
import { Empty, Locked } from "./components/ui";
import Login from "./pages/Login";
import Dashboard from "./pages/Dashboard";
import Office from "./pages/Office";
import Review from "./pages/Review";
import Mail from "./pages/Mail";
import Guide from "./pages/Guide";
import { Departments, DeptTab, Tasks, AgentPage } from "./pages/Work";
import { Manager, Chat } from "./pages/Manager";
import { Employees, Leave, Payroll, Users, Settings } from "./pages/Team";

const ROUTES: Record<string, { el: () => React.ReactNode; perm: Perm; title: string }> = {
  dashboard: { el: () => <Dashboard />, perm: "dashboard", title: "لوحة التحكم" },
  office: { el: () => <Office />, perm: "office", title: "المكتب" },
  chat: { el: () => <Chat />, perm: "agents.chat", title: "جارفيس" },
  review: { el: () => <Review />, perm: "review.check", title: "المراجعة" },
  mail: { el: () => <Mail />, perm: "mail.view", title: "الإيميل" },
  departments: { el: () => <Departments />, perm: "tasks.view", title: "الأقسام" },
  dept: { el: () => <DeptTab />, perm: "tasks.view", title: "القسم" },
  tasks: { el: () => <Tasks />, perm: "tasks.view", title: "التاسكات" },
  agent: { el: () => <AgentPage />, perm: "tasks.view", title: "إيجنت" },
  manager: { el: () => <Manager />, perm: "manager.report", title: "المدير" },
  hr: { el: () => <Employees />, perm: "hr.view", title: "الموظفين" },
  "hr/leave": { el: () => <Leave />, perm: "hr.view", title: "الإجازات" },
  "hr/payroll": { el: () => <Payroll />, perm: "hr.salary", title: "الرواتب" },
  users: { el: () => <Users />, perm: "users.manage", title: "الصلاحيات" },
  settings: { el: () => <Settings />, perm: "settings", title: "الإعدادات" },
  guide: { el: () => <Guide />, perm: "dashboard", title: "دليل التشغيل" },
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
  useEffect(() => { document.title = `${r?.title ?? "غرفة التحكم"} · Tarek Agency`; }, [r]);

  if (!me) return <Login live={live} />;
  return (
    <Shell>
      {!r ? <Empty icon="SearchX" title="الصفحة دي مش موجودة" /> : can(me.role, r.perm) ? r.el() : <Locked what={r.title} />}
    </Shell>
  );
}
