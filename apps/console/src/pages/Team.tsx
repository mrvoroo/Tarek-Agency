import { useEffect, useState } from "react";
import { Plus } from "lucide-react";
import { useStore, useMe, set, reset, notify } from "../data/store";
import { isLive } from "../data/api";
import { seesSpend } from "../data/scope";
import { DEPT } from "../data/departments";
import type { Employee, LeaveRequest, Role } from "../data/types";
import { Card, DemoNote, Drawer, Empty, Icon, Locked, PageHeader, Stat, Tabs, UserAvatar } from "../components/ui";
import { can, MATRIX, PERM_LABEL, ROLE_INFO, type Perm } from "../lib/perm";
import { cx, date, eur, uid } from "../lib/format";
import { tx } from "../i18n";

const TYPE_AR: Record<Employee["type"], string> = { Inhaber: tx("صاحب الشركة"), Vollzeit: tx("دوام كامل"), Teilzeit: tx("دوام جزئي"), Minijob: "Minijob", Werkstudent: tx("طالب (Werkstudent)"), Freelancer: tx("فريلانسر") };
const LEAVE_AR: Record<LeaveRequest["type"], string> = { Urlaub: tx("إجازة سنوية"), Krank: tx("مرضي"), Sonderurlaub: tx("إجازة خاصة"), Homeoffice: tx("شغل من البيت") };
const deptName = (d: Employee["dept"]) => (d === "management" ? tx("الإدارة") : DEPT[d].name);

export function Employees() {
  const s = useStore((x) => x);
  const me = useMe()!;
  const [add, setAdd] = useState(false);
  const [sel, setSel] = useState<string | null>(null);
  if (!can(me.role, "hr.view")) return <Locked what={tx("الموظفين")} />;
  const e = s.employees.find((x) => x.id === sel);
  return (
    <>
      <PageHeader title={tx("الموظفين")} icon="Users" sub={tx("الناس اللي بتتابع شغل الإيجنتس. كل موظف ممكن يبقاله حساب على السيستم بصلاحية (مراجع، أدمن…).")} actions={can(me.role, "users.manage") && <button className="btn btn-primary" onClick={() => setAdd(true)}><Plus size={16} />{tx("موظف جديد")}</button>} />
      <LocalOnly />
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat label={tx("شغالين")} value={s.employees.filter((x) => x.status === "active").length} icon="UserCheck" tone="ok" />
        <Stat label={tx("بيتعينوا")} value={s.employees.filter((x) => x.status === "onboarding").length} icon="UserPlus" />
        <Stat label={tx("أماكن فاضية")} value={s.employees.filter((x) => x.status === "open_position").length} icon="UserSearch" tone="violet" />
        <Stat label={tx("طلبات إجازة مستنية")} value={s.leaves.filter((l) => l.status === "pending").length} icon="CalendarClock" tone="warn" />
      </div>
      <div className="card mt-5 overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="text-xs text-muted"><tr className="border-b border-line">{[tx("الاسم"), tx("الوظيفة"), tx("القسم"), tx("النوع"), tx("من"), tx("الإجازات"), tx("حساب على السيستم")].map((h) => <th key={h} className="px-4 py-3 text-start font-medium">{h}</th>)}</tr></thead>
          <tbody>{s.employees.map((x) => { const u = s.users.find((y) => y.id === x.userId); return (
            <tr key={x.id} onClick={() => setSel(x.id)} className={cx("cursor-pointer border-b border-line/50 last:border-0 hover:bg-raise/30", x.status === "open_position" && "opacity-70")}>
              <td className="px-4 py-3"><span className="flex items-center gap-2.5">{x.status === "open_position" ? <span className="grid size-8 place-items-center rounded-full border border-dashed border-violet text-violet"><Plus size={14} /></span> : <UserAvatar name={x.name} color={u?.color ?? "#94a3b8"} />}<span><span className="block font-medium">{x.name}</span><span className="block text-xs text-muted ltr text-end">{x.email || "—"}</span></span></span></td>
              <td className="px-4 py-3 de">{x.title}</td>
              <td className="px-4 py-3 text-soft">{deptName(x.dept)}</td>
              <td className="px-4 py-3 text-soft">{TYPE_AR[x.type]}</td>
              <td className="px-4 py-3 num text-soft">{date(x.start)}</td>
              <td className="px-4 py-3 num">{x.vacationDays ? `${x.vacationDays - x.vacationUsed} / ${x.vacationDays}` : "—"}</td>
              <td className="px-4 py-3">{u ? <span className="chip" style={{ color: ROLE_INFO[u.role].color, background: ROLE_INFO[u.role].color + "15" }}>{ROLE_INFO[u.role].name}</span> : <span className="text-xs text-muted">{tx("مفيش")}</span>}</td>
            </tr>); })}</tbody>
        </table>
      </div>
      <AddEmployee open={add} onClose={() => setAdd(false)} />
      <Drawer open={!!e} onClose={() => setSel(null)} title={e?.name}>
        {e && <div className="space-y-3 text-sm">
          {[[tx("الوظيفة"), e.title], [tx("القسم"), deptName(e.dept)], [tx("النوع"), TYPE_AR[e.type]], [tx("بداية الشغل"), date(e.start)], [tx("الإيميل"), e.email || "—"], [tx("الإجازات"), e.vacationDays ? tx("{0} اتاخدوا من {1}", [e.vacationUsed, e.vacationDays]) : "—"],
            [tx("المرتب الإجمالي (Brutto)"), can(me.role, "hr.salary") ? eur(e.grossMonthly) + (e.grossMonthly == null ? tx(" · طارق يدخله") : "") : tx("🔒 مخفي لصلاحيتك")]].map(([k, v]) => (
            <div key={k} className="flex justify-between gap-4 border-b border-line/60 pb-2"><span className="text-muted">{k}</span><span className="text-end">{v}</span></div>))}
          {e.demo && <DemoNote>{tx("ده موظف تجريبي عشان تشوف الشكل.")}</DemoNote>}
        </div>}
      </Drawer>
    </>
  );
}

function AddEmployee({ open, onClose }: { open: boolean; onClose: () => void }) {
  const [name, setName] = useState(""); const [title, setTitle] = useState(""); const [email, setEmail] = useState("");
  const [type, setType] = useState<Employee["type"]>("Teilzeit"); const [dept, setDept] = useState<Employee["dept"]>("qa"); const [role, setRole] = useState<Role | "">("reviewer");
  const [start, setStart] = useState(new Date().toISOString().slice(0, 10));
  return (
    <Drawer open={open} onClose={onClose} title={tx("موظف جديد")}>
      <div className="space-y-3">
        <label className="block"><span className="label">{tx("الاسم")}</span><input className="input mt-1.5" value={name} onChange={(e) => setName(e.target.value)} /></label>
        <label className="block"><span className="label">{tx("الوظيفة (بالألماني زي العقد)")}</span><input dir="ltr" className="input mt-1.5 de" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Qualitätsprüfer/in" /></label>
        <label className="block"><span className="label">{tx("الإيميل")}</span><input dir="ltr" className="input mt-1.5 de" value={email} onChange={(e) => setEmail(e.target.value)} /></label>
        <div className="grid grid-cols-2 gap-3">
          <label className="block"><span className="label">{tx("النوع")}</span><select className="input mt-1.5" value={type} onChange={(e) => setType(e.target.value as Employee["type"])}>{Object.entries(TYPE_AR).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></label>
          <label className="block"><span className="label">{tx("يبدأ")}</span><input type="date" className="input mt-1.5" value={start} onChange={(e) => setStart(e.target.value)} /></label>
        </div>
        <label className="block"><span className="label">{tx("القسم")}</span><select className="input mt-1.5" value={dept} onChange={(e) => setDept(e.target.value as Employee["dept"])}><option value="management">{tx("الإدارة")}</option>{["sales", "uiux", "dev", "marketing", "qa", "delivery"].map((d) => <option key={d} value={d}>{DEPT[d as keyof typeof DEPT].name}</option>)}</select></label>
        <label className="block"><span className="label">{tx("صلاحيته على السيستم")}</span><select className="input mt-1.5" value={role} onChange={(e) => setRole(e.target.value as Role)}><option value="">{tx("مفيش حساب")}</option>{(["reviewer", "admin", "viewer"] as Role[]).map((r) => <option key={r} value={r}>{ROLE_INFO[r].name}: {ROLE_INFO[r].desc}</option>)}</select></label>
        <p className="rounded-lg bg-raise/60 p-3 text-xs text-muted">{tx("العقد والمرتب والـ Sozialversicherung عند طارق والمحاسب. هنا بنسجل البيانات الأساسية بس.")}</p>
        <button className="btn btn-primary w-full" disabled={!name.trim()} onClick={() => {
          set((s) => {
            const uidv = role ? uid("u") : undefined;
            if (role && uidv) s.users.push({ id: uidv, name, role, email, title, color: ROLE_INFO[role].color, active: true });
            s.employees.push({ id: uid("E"), name, title, dept, type, start, email, userId: uidv, grossMonthly: null, vacationDays: type === "Minijob" ? 20 : 24, vacationUsed: 0, status: "onboarding" });
          });
          setName(""); setTitle(""); setEmail(""); onClose();
        }}>{tx("أضف الموظف")}</button>
      </div>
    </Drawer>
  );
}

export function Leave() {
  const s = useStore((x) => x);
  const me = useMe()!;
  const [tab, setTab] = useState<"pending" | "all" | "cal">("pending");
  const [req, setReq] = useState(false);
  if (!can(me.role, "hr.view")) return <Locked what={tx("الإجازات")} />;
  const list = s.leaves.filter((l) => (tab === "pending" ? l.status === "pending" : true));
  const emp = (id: string) => s.employees.find((e) => e.id === id);
  const decide = (id: string, status: "approved" | "rejected") => set((st) => {
    const l = st.leaves.find((x) => x.id === id)!; l.status = status; l.decidedBy = me.id;
    if (status === "approved" && l.type === "Urlaub") { const e = st.employees.find((x) => x.id === l.employeeId); if (e) e.vacationUsed += l.days; }
  });
  return (
    <>
      <PageHeader title={tx("الإجازات")} icon="CalendarDays" sub={tx("طلبات الإجازة والمرضي والشغل من البيت. الأدمن أو طارق بيوافقوا، والرصيد بيتحدث لوحده.")} actions={<button className="btn btn-primary" onClick={() => setReq(true)}><Plus size={16} />{tx("طلب إجازة")}</button>} />
      <LocalOnly />
      <div className="mb-4"><Tabs value={tab} onChange={setTab} items={[{ id: "pending", label: tx("مستنية"), count: s.leaves.filter((l) => l.status === "pending").length }, { id: "all", label: tx("كل الطلبات") }, { id: "cal", label: tx("الرصيد") }]} /></div>
      {tab === "cal" ? (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">{s.employees.filter((e) => e.vacationDays > 0).map((e) => (
          <div key={e.id} className="card p-4"><div className="font-semibold">{e.name}</div><div className="mt-3 flex items-end justify-between"><div><div className="num text-3xl font-bold">{e.vacationDays - e.vacationUsed}</div><div className="text-xs text-muted">{tx("يوم فاضل من")}{" "}{e.vacationDays}</div></div><Icon name="Palmtree" size={28} className="text-ok/60" /></div>
            <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-line"><div className="h-full rounded-full bg-ok" style={{ width: `${(e.vacationUsed / e.vacationDays) * 100}%` }} /></div></div>))}</div>
      ) : (
        <div className="card overflow-hidden">
          <ul className="divide-y divide-line/70">{list.map((l) => (
            <li key={l.id} className="flex flex-wrap items-center gap-4 px-5 py-4">
              <div className="min-w-0 flex-1"><div className="font-medium">{emp(l.employeeId)?.name}</div><div className="text-xs text-muted">{LEAVE_AR[l.type]} · <span className="num">{date(l.from)} → {date(l.to)}</span> · {l.days}{" "}{tx("يوم")}{" "}{l.note && `· ${l.note}`}</div></div>
              {l.status === "pending" ? (can(me.role, "hr.leave.decide") ? <div className="flex gap-2"><button className="btn btn-ok btn-sm" onClick={() => decide(l.id, "approved")}>{tx("موافقة")}</button><button className="btn btn-bad btn-sm" onClick={() => decide(l.id, "rejected")}>{tx("رفض")}</button></div> : <span className="chip border-warn/30 text-warn">{tx("مستني موافقة")}</span>)
                : <span className={cx("chip", l.status === "approved" ? "border-ok/30 text-ok" : "border-bad/30 text-bad")}>{l.status === "approved" ? tx("اتوافق") : tx("اترفض")}</span>}
            </li>))}</ul>
          {!list.length && <Empty icon="CalendarCheck2" title={tx("مفيش طلبات مستنية")} />}
        </div>
      )}
      <LeaveRequestDrawer open={req} onClose={() => setReq(false)} />
    </>
  );
}

function LeaveRequestDrawer({ open, onClose }: { open: boolean; onClose: () => void }) {
  const emps = useStore((s) => s.employees.filter((e) => e.status !== "open_position"));
  const [eid, setEid] = useState(emps[0]?.id ?? ""); const [type, setType] = useState<LeaveRequest["type"]>("Urlaub");
  const [from, setFrom] = useState(""); const [to, setTo] = useState(""); const [note, setNote] = useState("");
  const days = from && to ? workdays(from, to) : 0;
  return (
    <Drawer open={open} onClose={onClose} title={tx("طلب إجازة")}>
      <div className="space-y-3">
        <label className="block"><span className="label">{tx("الموظف")}</span><select className="input mt-1.5" value={eid} onChange={(e) => setEid(e.target.value)}>{emps.map((e) => <option key={e.id} value={e.id}>{e.name}</option>)}</select></label>
        <label className="block"><span className="label">{tx("النوع")}</span><select className="input mt-1.5" value={type} onChange={(e) => setType(e.target.value as LeaveRequest["type"])}>{Object.entries(LEAVE_AR).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></label>
        <div className="grid grid-cols-2 gap-3"><label className="block"><span className="label">{tx("من")}</span><input type="date" className="input mt-1.5" value={from} onChange={(e) => setFrom(e.target.value)} /></label><label className="block"><span className="label">{tx("لحد")}</span><input type="date" className="input mt-1.5" value={to} onChange={(e) => setTo(e.target.value)} /></label></div>
        <div className="text-sm text-soft">{tx("أيام الشغل:")}{" "}<b className="num">{days}</b> <span className="text-xs text-muted">{tx("(من غير السبت والحد. الإجازات الرسمية لسه مش محسوبة)")}</span></div>
        <label className="block"><span className="label">{tx("ملاحظة")}</span><input className="input mt-1.5" value={note} onChange={(e) => setNote(e.target.value)} /></label>
        {type === "Krank" && <p className="rounded-lg bg-raise/60 p-3 text-xs text-muted">{tx("المرضي أكتر من 3 أيام محتاج AU-Bescheinigung (شهادة مرضية) حسب القانون. ارفعها مع المحاسب.")}</p>}
        <button className="btn btn-primary w-full" disabled={!eid || !days} onClick={() => { set((s) => { s.leaves.unshift({ id: uid("L"), employeeId: eid, from, to, days, type, status: "pending", note }); }); onClose(); }}>{tx("ابعت الطلب")}</button>
      </div>
    </Drawer>
  );
}

function workdays(a: string, b: string) {
  let n = 0; const d = new Date(a), end = new Date(b);
  while (d <= end && n < 400) { const w = d.getDay(); if (w !== 0 && w !== 6) n++; d.setDate(d.getDate() + 1); }
  return n;
}

export function Payroll() {
  const s = useStore((x) => x);
  const me = useMe()!;
  if (!can(me.role, "hr.salary")) return <Locked what={tx("الرواتب")} />;
  return (
    <>
      <PageHeader title={tx("الرواتب")} icon="Wallet" sub={tx("هنا بنسجل المرتب الإجمالي ونشوف الـ Lohnabrechnung (قسيمة المرتب) لكل شهر. الحساب نفسه (الضرايب والتأمينات) بيعمله المحاسب أو DATEV / Lexware، مش السيستم.")} />
      <LocalOnly />
      <div className="mb-5 rounded-xl border border-accent/25 bg-accent/5 p-4 text-sm leading-relaxed text-soft">
        <div className="mb-1 flex items-center gap-2 font-semibold text-ink"><Icon name="Scale" size={16} className="text-accent" />{tx("ليه السيستم مابيحسبش الصافي؟")}</div>
        {tx("الـ Lohnsteuer والـ Sozialversicherung في ألمانيا بتتغير كل سنة وبتعتمد على Steuerklasse وKirchensteuer وحاجات تانية. لو غلطنا فيها دي مسؤولية قانونية على طارق. عشان كده: طارق يدخل الـ Brutto، المحاسب يطلع الـ Abrechnung، وإحنا نرفع الـ PDF هنا ونتابع الدفع.")}
      </div>
      <div className="grid gap-5 xl:grid-cols-2">
        <Card title={tx("المرتبات (Brutto شهري)")} icon="BadgeEuro" pad={false}>
          <ul className="divide-y divide-line/70">{s.employees.filter((e) => e.status !== "open_position" && e.type !== "Inhaber").map((e) => (
            <li key={e.id} className="flex items-center gap-3 px-5 py-3">
              <div className="flex-1"><div className="font-medium">{e.name}</div><div className="text-xs text-muted">{TYPE_AR[e.type]}</div></div>
              <input type="number" min={0} step={50} dir="ltr" className="input w-36 text-end num" value={e.grossMonthly ?? ""} placeholder="€ Brutto" aria-label={tx("مرتب {0}", [e.name])}
                onChange={(ev) => set((st) => { st.employees.find((x) => x.id === e.id)!.grossMonthly = ev.target.value === "" ? null : Number(ev.target.value); })} />
            </li>))}</ul>
        </Card>
        <Card title={tx("قسايم المرتب (Lohnabrechnungen)")} icon="FileText" pad={false}>
          <ul className="divide-y divide-line/70">{s.payslips.map((p) => { const e = s.employees.find((x) => x.id === p.employeeId); return (
            <li key={p.id} className="flex flex-wrap items-center gap-3 px-5 py-3">
              <div className="flex-1"><div className="font-medium">{e?.name}</div><div className="num text-xs text-muted">{p.month}</div></div>
              <span className="num text-sm">{eur(p.gross ?? e?.grossMonthly ?? null)} <span className="text-muted">brutto</span></span>
              <span className="num text-sm">{eur(p.net)} <span className="text-muted">netto</span></span>
              <span className={cx("chip", p.status === "waiting_accountant" ? "border-warn/30 text-warn" : "border-ok/30 text-ok")}>{p.status === "waiting_accountant" ? tx("مستني المحاسب") : p.status === "received" ? tx("وصلت") : tx("اتدفع")}</span>
              <label className="btn btn-ghost btn-sm cursor-pointer"><Icon name="Upload" size={14} />{p.fileName ? tx("غيّر الـ PDF") : tx("ارفع PDF")}<input type="file" accept="application/pdf" className="hidden" onChange={(ev) => { const f = ev.target.files?.[0]; if (f) set((st) => { const x = st.payslips.find((y) => y.id === p.id)!; x.fileName = f.name; x.status = "received"; }); }} /></label>
            </li>); })}</ul>
          <div className="border-t border-line p-4"><button className="btn btn-ghost btn-sm" onClick={() => set((st) => { const m = new Date(); m.setMonth(m.getMonth() + 1); st.employees.filter((e) => e.status !== "open_position" && e.type !== "Inhaber" && e.type !== "Freelancer").forEach((e) => st.payslips.push({ id: uid("P"), employeeId: e.id, month: m.toISOString().slice(0, 7), gross: e.grossMonthly, net: null, status: "waiting_accountant" })); })}><Plus size={14} />{tx("جهّز شهر جديد للمحاسب")}</button></div>
        </Card>
      </div>
    </>
  );
}

export function Users() {
  const s = useStore((x) => x);
  const me = useMe()!;
  if (!can(me.role, "users.manage")) return <Locked what={tx("الصلاحيات")} />;
  const roles: Role[] = ["owner", "admin", "reviewer", "developer", "viewer"];
  const perms = Object.keys(PERM_LABEL) as Perm[];
  return (
    <>
      <PageHeader title={tx("المستخدمين والصلاحيات")} icon="KeyRound" sub={tx("مين يقدر يعمل إيه. الموظفين اللي بيراجعوا شغل الإيجنتس ياخدوا «مراجع». السيرفر بيتأكد من نفس الصلاحيات، مش الشاشة بس.")} />
      <LocalOnly />
      <div className="grid gap-5 xl:grid-cols-[1fr_1.3fr]">
        <Card title={tx("المستخدمين")} icon="Users" pad={false}>
          <ul className="divide-y divide-line/70">{s.users.map((u) => (
            <li key={u.id} className="flex items-center gap-3 px-5 py-3">
              <UserAvatar name={u.name} color={u.color} />
              <div className="min-w-0 flex-1"><div className="font-medium">{u.name}</div><div className="truncate text-xs text-muted ltr text-end">{u.email}</div></div>
              <select className="input h-9 w-32" value={u.role} disabled={u.id === me.id} onChange={(e) => set((st) => { st.users.find((x) => x.id === u.id)!.role = e.target.value as Role; })} aria-label={tx("صلاحية {0}", [u.name])}>
                {roles.map((r) => <option key={r} value={r}>{ROLE_INFO[r].name}</option>)}
              </select>
              <button className={cx("chip", u.active ? "border-ok/30 text-ok" : "border-line-2 text-muted")} disabled={u.id === me.id} onClick={() => set((st) => { const x = st.users.find((y) => y.id === u.id)!; x.active = !x.active; })}>{u.active ? tx("مفعّل") : tx("متوقف")}</button>
            </li>))}</ul>
        </Card>
        <Card title={tx("جدول الصلاحيات")} icon="Table2" pad={false}>
          <div className="overflow-x-auto"><table className="w-full text-sm">
            <thead><tr className="border-b border-line text-xs">{["", ...roles].map((r) => <th key={r} className="px-3 py-2.5 text-start font-medium" style={{ color: r ? ROLE_INFO[r as Role].color : undefined }}>{r ? ROLE_INFO[r as Role].name : ""}</th>)}</tr></thead>
            <tbody>{perms.map((p) => (
              <tr key={p} className="border-b border-line/50 last:border-0"><td className="px-3 py-2 text-soft">{PERM_LABEL[p]}</td>
                {roles.map((r) => <td key={r} className="px-3 py-2">{MATRIX[r].includes(p) ? <Icon name="Check" size={15} className="text-ok" /> : <span className="text-line-2">—</span>}</td>)}</tr>))}</tbody>
          </table></div>
        </Card>
      </div>
      <div className="mt-5 grid gap-3 md:grid-cols-5">{roles.map((r) => <div key={r} className="card-flat p-4"><div className="font-semibold" style={{ color: ROLE_INFO[r].color }}>{ROLE_INFO[r].name}</div><p className="mt-1 text-xs leading-relaxed text-muted">{ROLE_INFO[r].desc}</p></div>)}</div>
    </>
  );
}

export function Settings() {
  const s = useStore((x) => x);
  const me = useMe()!;
  const owner = me.role === "owner";
  const phases = [1, 2, 3] as const;
  return (
    <>
      <PageHeader title={tx("الربط والإعدادات")} icon="Settings2" sub={tx("كل حاجة لسه ناقصة ليها مكان هنا. لما الـ Key ييجي يتحط في .env على السيرفر والجزء ده يشتغل حقيقي لوحده من غير تغيير كود.")} />
      <div className="grid gap-5 xl:grid-cols-[1.4fr_1fr]">
        <Card title={tx("الربط (Keys والخدمات)")} icon="PlugZap" pad={false}>
          {phases.map((ph) => (
            <div key={ph}>
              <div className="label border-b border-line/70 bg-bg/40 px-5 py-2">{tx("المرحلة")}{" "}{ph}</div>
              <ul className="divide-y divide-line/70">{s.integrations.filter((i) => i.phase === ph).map((i) => (
                <li key={i.id} className="flex flex-wrap items-start gap-3 px-5 py-3.5">
                  <div className="min-w-0 flex-1"><div className="font-medium">{i.name}</div><div className="text-xs text-muted">{i.what}</div>{i.env.length > 0 && <div className="mt-1.5 flex flex-wrap gap-1">{i.env.map((e) => <code key={e} className="rounded bg-bg px-1.5 py-0.5 text-[.68rem] text-soft ltr">{e}</code>)}</div>}</div>
                  <span className="text-xs text-muted">{tx("المسؤول:")}{" "}{i.owner === "tarek" ? tx("طارق") : tx("أحمد")}</span>
                  <span className={cx("chip", { mock: "border-warn/30 text-warn", connected: "border-ok/30 text-ok", planned: "border-line-2 text-muted", waiting: "border-violet/30 text-violet" }[i.status])}>{{ mock: tx("تجربة (Mock)"), connected: tx("متوصل"), planned: tx("مخطط"), waiting: tx("مستني") }[i.status]}</span>
                </li>))}</ul>
            </div>
          ))}
        </Card>
        <div className="space-y-5">
          <Card title={tx("بوابة المراجعة")} icon="ShieldCheck">
            <label className="flex items-start gap-3 text-sm">
              <input type="checkbox" className="mt-1 size-4 accent-cyan-300" disabled={!owner} checked={s.settings.reviewerCanSend} onChange={(e) => set((st) => { st.settings.reviewerCanSend = e.target.checked; })} />
              <span><b>{tx("المراجع يقدر يبعت للعميل بنفسه")}</b><span className="mt-1 block text-xs leading-relaxed text-muted">{tx("مقفول دلوقتي: الموظف يراجع وطارق يدي الموافقة الأخيرة. لما يبقى فيه فريق تقدر تفتحها. الفلوس والنشر والقانون هيفضلوا عند طارق دايمًا.")}</span></span>
            </label>
          </Card>
          {seesSpend(me.role) && <Card title={tx("الميزانية")} icon="Gauge">
            <label className="block text-sm"><span className="label">{tx("سقف صرف الـ AI في اليوم ($)")}</span><input type="number" min={1} dir="ltr" className="input mt-1.5 num" disabled={!owner} value={s.settings.dailyBudgetUsd} onChange={(e) => set((st) => { st.settings.dailyBudgetUsd = Number(e.target.value) || 1; })} /></label>
            <p className="mt-2 text-xs text-muted">{tx("نفس")}{" "}<code className="ltr">DAILY_BUDGET_USD</code>{" "}{tx("في السيرفر. لما يتعدّى، الإيجنتس بتقف لحد بكرة والمدير بيبلّغ.")}</p>
          </Card>}
          <Card title={tx("وضع التجربة")} icon="FlaskConical">
            <label className="flex items-center gap-3 text-sm"><input type="checkbox" className="size-4 accent-cyan-300" checked={s.settings.simOn} onChange={(e) => set((st) => { st.settings.simOn = e.target.checked; })} />{tx("الإيجنتس يتحركوا لوحدهم (محاكاة)")}</label>
            <label className="mt-3 block text-sm"><span className="label">{tx("سرعة المحاكاة")}</span><input type="range" min={0.5} max={4} step={0.5} className="mt-2 w-full accent-cyan-300" value={s.settings.simSpeed} onChange={(e) => set((st) => { st.settings.simSpeed = Number(e.target.value); })} /></label>
            <ResetButton live={s.mode === "live"} />
          </Card>
        </div>
      </div>
    </>
  );
}

/** Reset the demo: two clicks (no accidental wipe), never in live mode. */
function ResetButton({ live }: { live: boolean }) {
  const [armed, setArmed] = useState(false);
  useEffect(() => { if (!armed) return; const t = setTimeout(() => setArmed(false), 4000); return () => clearTimeout(t); }, [armed]);
  if (live) return <p className="mt-3 text-xs text-muted">{tx("مش متاح في الوضع الحقيقي.")}</p>;
  return (
    <button className={cx("btn btn-sm mt-3", armed ? "btn-bad" : "btn-ghost")} onClick={() => { if (!armed) return setArmed(true); reset(); setArmed(false); notify("بيانات التجربة رجعت من الأول.", "ok"); }}>
      <Icon name="RotateCcw" size={14} />{armed ? tx("دوس تاني للتأكيد") : tx("رجّع بيانات التجربة من الأول")}
    </button>
  );
}

function LocalOnly() {
  if (!isLive()) return null;
  return <div className="mb-4"><DemoNote>{tx("الصفحة دي لسه مش متوصلة بالسيرفر. اللي هنا بيانات تجريبية ومش بتتحفظ، فماتعتمدش عليها.")}</DemoNote></div>;
}
