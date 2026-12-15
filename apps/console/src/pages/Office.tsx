import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { ArrowLeft, Eye, EyeOff, Maximize2, Minimize2, Rotate3d, X, ZoomIn } from "lucide-react";
import { useStore } from "../data/store";
import { DEPARTMENTS, DEPT, SPINE, WORK_DEPTS } from "../data/departments";
import type { Agent, Department, DeptId, Pt, State } from "../data/types";
import { AgentAvatar, Icon, Progress, StatusBadge, StageBadge } from "../components/ui";
import { openAgent } from "../components/AgentChat";
import { ago, cx } from "../lib/format";
import { go, href, useRoute } from "../lib/router";

const ASPECT = 16 / 9;
const IMG_SMALL = "./office/hq-2k.webp";
const IMG_BIG = "./office/hq-5k.webp";

/** Where an agent should stand right now (visual only). Working: at its desk. Idle: lounge. Planned: ghost desk. */
function targetOf(a: Agent, i: number, s: State): { p: Pt; room: DeptId } {
  if (a.status === "working" || a.status === "error" || a.kind === "planned") {
    const d = DEPT[a.dept]; return { p: d.seats[a.seat % d.seats.length], room: a.dept };
  }
  const l = DEPT.lounge; const idle = s.agents.filter((x) => x.status === "idle" || x.status === "waiting");
  return { p: l.seats[Math.max(0, idle.indexOf(a)) % l.seats.length] ?? l.seats[i % l.seats.length], room: "lounge" };
}

/** Moves agents through the central spine when they change rooms, so they visibly walk between floors. */
function useWalkers(agents: Agent[], s: State) {
  const [pos, setPos] = useState<Record<string, { p: Pt; room: DeptId; walking: boolean }>>({});
  const timers = useRef<Record<string, number>>({});
  useEffect(() => {
    setPos((prev) => {
      const next = { ...prev };
      agents.forEach((a, i) => {
        const t = targetOf(a, i, s);
        const cur = prev[a.id];
        if (!cur) { next[a.id] = { ...t, walking: false }; return; }
        if (cur.room === t.room && cur.p.x === t.p.x && cur.p.y === t.p.y) return;
        if (cur.room !== t.room) {
          next[a.id] = { p: SPINE, room: t.room, walking: true };
          window.clearTimeout(timers.current[a.id]);
          timers.current[a.id] = window.setTimeout(() => setPos((p2) => ({ ...p2, [a.id]: { ...t, walking: true } })), 1400);
          window.setTimeout(() => setPos((p2) => (p2[a.id] ? { ...p2, [a.id]: { ...p2[a.id], walking: false } } : p2)), 2900);
        } else next[a.id] = { ...t, walking: false };
      });
      return next;
    });
  }, [agents.map((a) => a.id + a.status + a.currentTaskId).join("|")]); // eslint-disable-line react-hooks/exhaustive-deps
  return pos;
}

export default function Office() {
  const route = useRoute();
  const focus = (route[1] as DeptId | undefined) && DEPT[route[1] as DeptId] ? (route[1] as DeptId) : null;
  const s = useStore((x) => x);
  const stage = useRef<HTMLDivElement>(null);
  const [box, setBox] = useState({ W: 1200, H: 700, w: 1200, h: 675, x: 0, y: 12 });
  const [labels, setLabels] = useState(true);
  const [big, setBig] = useState(false);
  const [angles, setAngles] = useState(false);
  const [full, setFull] = useState(false);

  useLayoutEffect(() => {
    const el = stage.current; if (!el) return;
    const ro = new ResizeObserver(() => {
      const W = el.clientWidth, H = el.clientHeight;
      const w = Math.min(W, H * ASPECT), h = w / ASPECT;
      setBox({ W, H, w, h, x: (W - w) / 2, y: (H - h) / 2 });
    });
    ro.observe(el); return () => ro.disconnect();
  }, []);

  // load the 5K image after first paint, so zooming in stays sharp
  useEffect(() => { const i = new Image(); i.src = IMG_BIG; i.onload = () => setBig(true); }, []);
  useEffect(() => {
    const k = (e: KeyboardEvent) => { if (e.key === "Escape" && focus) go("office"); };
    window.addEventListener("keydown", k); return () => window.removeEventListener("keydown", k);
  }, [focus]);

  const d = focus ? DEPT[focus] : null;
  const narrow = box.W < 760;
  const panelW = d ? (narrow ? box.W - 24 : Math.min(420, box.W * 0.36)) : 0;
  const transform = useMemo(() => {
    if (!d) return "translate(0px,0px) scale(1)";
    const r = d.hotspot;
    const rw = (r.w / 100) * box.w, rh = (r.h / 100) * box.h;
    // wide: room to the right of the panel. narrow: room above the bottom sheet.
    const availW = narrow ? box.W - 24 : box.W - panelW - 48, availH = narrow ? box.H * 0.5 - 60 : box.H - 120;
    const k = Math.min(availW / rw, availH / rh, 4.2) * 0.86;
    const cxp = ((r.x + r.w / 2) / 100) * box.w, cyp = ((r.y + r.h / 2) / 100) * box.h;
    const targetX = narrow ? box.W / 2 : panelW + 24 + availW / 2, targetY = 56 + availH / 2;
    return `translate(${targetX - box.x - cxp * k}px, ${targetY - box.y - cyp * k}px) scale(${k})`;
  }, [d, box, panelW, narrow]);

  const live = s.agents;
  const pos = useWalkers(live, s);
  const recent = s.handoffs.filter((h) => Date.now() - new Date(h.at).getTime() < 6000);

  return (
    <div className={cx("flex h-full flex-col", full && "fixed inset-0 z-50 bg-bg")}>
      <div ref={stage} className="office-stage flex-1" style={{ minHeight: 420 }}>
        <div className="office-world" style={{ left: box.x, top: box.y, width: box.w, height: box.h, transform, containerType: "size" }}>
          <img src={big ? IMG_BIG : IMG_SMALL} alt="مبنى الوكالة: مكتب المدير فوق، وتحته الأقسام بترتيب الشغل لحد التسليم" draggable={false} />

          {/* rooms */}
          {DEPARTMENTS.map((dep) => (
            <button key={dep.id} className={cx("hotspot", focus === dep.id && "on", focus && focus !== dep.id && "opacity-0 pointer-events-none")}
              style={{ left: `${dep.hotspot.x}%`, top: `${dep.hotspot.y}%`, width: `${dep.hotspot.w}%`, height: `${dep.hotspot.h}%` }}
              onClick={() => go(focus === dep.id ? "office" : `office/${dep.id}`)} aria-label={`افتح ${dep.name}`} />
          ))}

          {/* labels at the leader lines of the original art, renamed to our departments */}
          {labels && !focus && DEPARTMENTS.map((dep) => <RoomLabel key={dep.id} d={dep} s={s} />)}

          {/* live wall screen of the focused room */}
          {d && d.screen && <RoomScreen d={d} s={s} />}

          {/* agents */}
          {live.map((a) => {
            const p = pos[a.id]; if (!p) return null;
            const hidden = focus && p.room !== focus && !(focus === "brain");
            return (
              <button key={a.id} onClick={() => openAgent(a.id)} title={`${a.name} · ${a.codename}`}
                className={cx("bot group", p.walking && "walking", a.status === "error" && "error", hidden && "opacity-0 pointer-events-none")}
                style={{ left: `${p.p.x}%`, top: `${p.p.y}%`, ["--c" as string]: a.kind === "planned" ? "#a78bfa" : a.color, ["--s" as string]: focus ? "0.95cqw" : "1.5cqw" }}>
                <span className="pin" style={{ background: a.kind === "planned" ? "transparent" : a.color, border: a.kind === "planned" ? "1px dashed #a78bfa" : undefined, color: a.kind === "planned" ? "#a78bfa" : undefined }}>
                  {a.kind === "planned" ? "+" : a.name.replace(/^ال/, "").slice(0, 1)}
                </span>
                <span className="stem" />
                <span className={cx("absolute left-1/2 top-full -translate-x-1/2 whitespace-nowrap rounded px-[.3cqw] font-semibold text-ink transition", focus ? "opacity-100" : "opacity-0 group-hover:opacity-100")}
                  style={{ fontSize: focus ? ".42cqw" : ".8cqw", background: "rgb(6 11 22 / .85)", marginTop: ".15cqw" }}>
                  {a.name}{a.kind === "planned" ? " (قريب)" : ""}
                </span>
              </button>
            );
          })}

          {/* hand-off packets travel from room to room through the Brain */}
          {recent.map((h) => <Packet key={h.id} from={h.from} to={h.to} label={h.taskId} />)}

        </div>
        {!focus && <TvScreen s={s} />}

        {/* toolbar */}
        <div className="absolute top-3 left-3 z-20 flex gap-2">
          <button className="btn btn-ghost btn-sm glass" onClick={() => setLabels((v) => !v)}>{labels ? <EyeOff size={15} /> : <Eye size={15} />}<span className="hidden sm:inline">{labels ? "إخفاء الأسامي" : "إظهار الأسامي"}</span></button>
          <button className="btn btn-ghost btn-sm glass" onClick={() => setAngles(true)}><Rotate3d size={15} /><span className="hidden sm:inline">زوايا تانية</span></button>
          <button className="btn btn-ghost btn-sm glass" onClick={() => setFull((v) => !v)} aria-label="ملء الشاشة">{full ? <Minimize2 size={15} /> : <Maximize2 size={15} />}</button>
        </div>
        {!focus && <div className="absolute top-3 right-3 z-20 hidden md:block glass rounded-xl px-3 py-2 text-xs text-soft"><span className="font-semibold text-ink">المكتب لايف</span> · دوس على أي قسم يعمل زووم · دوس على أي إيجنت تكلمه</div>}

        {d && <RoomPanel d={d} s={s} width={panelW} narrow={narrow} />}
      </div>
      <HandoffTicker s={s} />
      {angles && <Angles onClose={() => setAngles(false)} />}
    </div>
  );
}

function deptCounts(s: State, id: DeptId) {
  const tasks = s.tasks.filter((t) => t.dept === id && !["done", "failed"].includes(t.stage));
  const agents = s.agents.filter((a) => a.dept === id);
  return { running: tasks.filter((t) => t.stage === "running").length, queued: tasks.filter((t) => t.stage === "queued").length, review: tasks.filter((t) => t.stage === "review").length, agents, tasks, working: agents.filter((a) => a.status === "working").length, error: agents.some((a) => a.status === "error") };
}

function RoomLabel({ d, s }: { d: Department; s: State }) {
  const c = deptCounts(s, d.id);
  const side = d.labelSide;
  const tr = side === "left" ? "translate(-100%, -50%)" : side === "right" ? "translate(0, -50%)" : side === "top" ? "translate(-50%, -100%)" : "translate(-50%, 0)";
  const idle = d.id === "lounge" ? s.agents.filter((a) => a.status === "idle").length : 0;
  return (
    <button onClick={() => go(`office/${d.id}`)} className="absolute z-10 text-start" style={{ left: `${d.label.x}%`, top: `${d.label.y}%`, transform: tr, padding: side === "left" ? "0 .5cqw 0 0" : side === "right" ? "0 0 0 .5cqw" : ".4cqw 0" }}>
      <span className="glass flex items-center gap-[.5cqw] rounded-[.6cqw] px-[.7cqw] py-[.45cqw] transition hover:border-accent/60" style={{ borderColor: d.color + "55" }}>
        {d.order > 0 && <span className="num grid shrink-0 place-items-center rounded-full font-bold" style={{ width: "1.5cqw", height: "1.5cqw", fontSize: ".8cqw", background: d.color, color: "#04121a" }}>{d.order}</span>}
        {d.order === 0 && <Icon name="BrainCircuit" size={16} style={{ color: d.color, width: "1.4cqw", height: "1.4cqw" }} />}
        <span className="leading-tight">
          <span className="block font-bold text-ink" style={{ fontSize: ".98cqw" }}>{d.name}</span>
          <span className="block ltr text-muted" style={{ fontSize: ".62cqw", letterSpacing: ".04em" }}>{d.nameEn.toUpperCase()}</span>
          <span className="mt-[.2cqw] flex gap-[.5cqw] text-soft" style={{ fontSize: ".66cqw" }}>
            {d.id === "lounge" ? <span>{idle} إيجنت مستني شغل</span> : d.id === "brain" ? <span>كل الأقسام متوصلة هنا</span> : <>
              <span><b className="num text-ok">{c.working}</b> شغال</span>
              <span><b className="num text-ink">{c.queued}</b> مستني</span>
              {c.error && <span className="text-bad">⚠ مشكلة</span>}
            </>}
          </span>
        </span>
      </span>
    </button>
  );
}

function RoomScreen({ d, s }: { d: Department; s: State }) {
  const c = deptCounts(s, d.id);
  const w = d.hotspot.w * 0.42;
  return (
    <div className="absolute z-[7] glass scan overflow-hidden rounded-[.35cqw] fade-in" style={{ left: `${d.screen!.x}%`, top: `${d.screen!.y}%`, width: `${w}%`, transform: "translate(-50%,-50%)", padding: ".35cqw .45cqw", borderColor: d.color + "88" }}>
      <div className="flex items-center justify-between font-bold" style={{ fontSize: ".42cqw", color: d.color }}><span>{d.name} · LIVE</span><span className="num">{new Date().toLocaleTimeString("de-DE", { hour: "2-digit", minute: "2-digit" })}</span></div>
      <div className="mt-[.2cqw] space-y-[.18cqw]">
        {c.tasks.slice(0, 4).map((t) => (
          <div key={t.id} style={{ fontSize: ".34cqw" }}>
            <div className="flex justify-between gap-[.3cqw] text-ink"><span className="truncate de">{t.title}</span><span className="num text-muted">{Math.round(t.progress)}%</span></div>
            <div className="mt-[.08cqw] h-[.12cqw] rounded-full bg-line"><div className="h-full rounded-full transition-[width] duration-700" style={{ width: `${t.progress}%`, background: d.color }} /></div>
          </div>
        ))}
        {!c.tasks.length && <div className="text-muted" style={{ fontSize: ".34cqw" }}>مفيش شغل مفتوح في القسم ده</div>}
      </div>
    </div>
  );
}

function Packet({ from, to, label }: { from: DeptId; to: DeptId; label: string }) {
  const a = DEPT[from].seats[0], b = DEPT[to].seats[0];
  const [p, setP] = useState<Pt>(a);
  const [gone, setGone] = useState(false);
  useEffect(() => {
    const t1 = window.setTimeout(() => setP(SPINE), 50);
    const t2 = window.setTimeout(() => setP(b), 1400);
    const t3 = window.setTimeout(() => setGone(true), 3200);
    return () => { clearTimeout(t1); clearTimeout(t2); clearTimeout(t3); };
  }, [b]);
  return (
    <div className="packet" style={{ left: `${p.x}%`, top: `${p.y}%`, opacity: gone ? 0 : 1 }}>
      <span className="num flex items-center gap-[.25cqw] rounded-full font-bold" style={{ fontSize: ".62cqw", padding: ".15cqw .5cqw", background: DEPT[to].color, color: "#04121a", boxShadow: `0 0 1.4cqw ${DEPT[to].color}` }}>
        <Icon name="FileStack" size={10} style={{ width: ".7cqw", height: ".7cqw" }} />{label}
      </span>
    </div>
  );
}

function TvScreen({ s }: { s: State }) {
  const [open, setOpen] = useState(() => window.innerWidth > 900);
  const [more, setMore] = useState(false);
  const done = s.tasks.filter((t) => t.stage === "done").length;
  const running = s.tasks.filter((t) => t.stage === "running").length;
  const waiting = s.tasks.filter((t) => t.stage === "queued" || t.stage === "needs_info").length;
  const review = s.reviews.filter((r) => r.status === "pending" || r.status === "checked").length;
  if (!open) return <button onClick={() => setOpen(true)} className="glass absolute left-3 top-14 z-20 flex items-center gap-2 rounded-xl px-3 py-2 text-xs font-semibold"><span className="pulse-dot size-2 rounded-full bg-bad" />شاشة العمليات</button>;
  return (
    <section className="glass scan absolute left-3 top-14 z-20 w-[min(390px,calc(100%-24px))] rounded-2xl p-3.5 fade-in" aria-label="شاشة العمليات">
      <div className="flex items-center justify-between">
        <span className="flex items-center gap-2 font-bold"><span className="pulse-dot size-2 rounded-full bg-bad" />شاشة العمليات · النهارده</span>
        <span className="flex items-center gap-2"><span className="num text-xs text-muted">{new Date().toLocaleDateString("de-DE")}</span><button onClick={() => setOpen(false)} className="text-muted hover:text-ink" aria-label="تصغير"><X size={14} /></button></span>
      </div>
      <div className="mt-3 grid grid-cols-4 gap-2">
        {[["التاسكات", s.tasks.length, "#e8eef8"], ["خلص", done, "#34d399"], ["شغال", running, "#67e8f9"], ["لسه", waiting + review, "#fbbf24"]].map(([l, v, c]) => (
          <div key={l as string} className="rounded-lg bg-bg/60 py-2 text-center"><div className="num text-2xl font-bold" style={{ color: c as string }}>{v as number}</div><div className="text-[.68rem] text-muted">{l as string}</div></div>
        ))}
      </div>
      <div className="mt-3 flex flex-wrap items-center gap-1 text-[.7rem]">
        {WORK_DEPTS.map((d, i) => {
          const n = s.tasks.filter((t) => t.dept === d.id && !["done", "failed"].includes(t.stage)).length;
          return (
            <span key={d.id} className="flex items-center gap-1">
              <a href={href(`office/${d.id}`)} className="rounded-md px-1.5 py-0.5 font-semibold hover:brightness-125" style={{ background: d.color + "22", color: d.color }}>{d.short} <b className="num">{n}</b></a>
              {i < WORK_DEPTS.length - 1 && <ArrowLeft size={11} className="text-muted" />}
            </span>
          );
        })}
      </div>
      <button onClick={() => setMore((v) => !v)} className="mt-2.5 flex w-full items-center justify-between rounded-lg bg-bg/50 px-3 py-1.5 text-xs text-soft hover:text-ink">
        <span className="truncate">{s.handoffs[0] ? <>آخر تسليم: <b style={{ color: DEPT[s.handoffs[0].from].color }}>{DEPT[s.handoffs[0].from].short}</b> ← <b style={{ color: DEPT[s.handoffs[0].to].color }}>{DEPT[s.handoffs[0].to].short}</b> · {ago(s.handoffs[0].at)}</> : "لسه مفيش تسليمات"}</span>
        <span className="shrink-0 text-accent">{more ? "أقل" : "التفاصيل"}</span>
      </button>
      {more && <div className="mt-3 border-t border-line pt-2.5">
        <div className="label">آخر التسليمات بين الأقسام</div>
        <ul className="mt-1.5 space-y-1">
          {s.handoffs.slice(0, 5).map((h) => (
            <li key={h.id} className="flex items-center gap-1.5 text-xs">
              <span className="font-semibold" style={{ color: DEPT[h.from].color }}>{DEPT[h.from].short}</span>
              <ArrowLeft size={11} className="shrink-0 text-muted" />
              <span className="font-semibold" style={{ color: DEPT[h.to].color }}>{DEPT[h.to].short}</span>
              <span className="min-w-0 flex-1 truncate text-soft de">{h.title}</span>
              <span className="shrink-0 text-[.66rem] text-muted">{ago(h.at)}</span>
            </li>
          ))}
        </ul>
      </div>}
      {more && review > 0 && <a href={href("review")} className="mt-3 flex items-center justify-between rounded-lg bg-violet/10 px-3 py-2 text-xs text-violet hover:bg-violet/15"><span><b className="num">{review}</b> حاجة مستنية مراجعة بشرية قبل العميل</span><ArrowLeft size={12} /></a>}
    </section>
  );
}

function RoomPanel({ d, s, width, narrow }: { d: Department; s: State; width: number; narrow: boolean }) {
  const c = deptCounts(s, d.id);
  const agents = d.id === "lounge" ? s.agents.filter((a) => a.status === "idle") : d.id === "brain" ? [] : c.agents;
  const idx = WORK_DEPTS.findIndex((x) => x.id === d.id);
  const prev = WORK_DEPTS[idx - 1], next = WORK_DEPTS[idx + 1];
  return (
    <aside className={cx("glass absolute bottom-3 left-3 z-20 flex flex-col overflow-hidden rounded-2xl fade-in", narrow ? "h-[46%]" : "top-14")} style={{ width }}>
      <header className="border-b border-line/80 p-4">
        <div className="flex items-start justify-between gap-2">
          <div className="flex items-center gap-3">
            <span className="grid size-10 place-items-center rounded-xl" style={{ background: d.color + "22", color: d.color }}><Icon name={d.icon} size={20} /></span>
            <div><div className="text-xs text-muted">{d.order > 0 && d.order < 8 ? `خطوة ${d.order} من 7` : d.nameEn}</div><h2 className="text-lg font-bold">{d.name}</h2></div>
          </div>
          <a href={href("office")} className="btn btn-ghost btn-sm" aria-label="رجوع للمبنى"><X size={15} /></a>
        </div>
        <p className="mt-3 text-sm leading-relaxed text-soft">{d.description}</p>
        {d.id !== "lounge" && d.id !== "brain" && <div className="mt-3 grid grid-cols-3 gap-2 text-center">
          <div className="rounded-lg bg-bg/60 py-2"><div className="num text-lg font-bold text-ok">{c.running}</div><div className="text-[.68rem] text-muted">شغال</div></div>
          <div className="rounded-lg bg-bg/60 py-2"><div className="num text-lg font-bold">{c.queued}</div><div className="text-[.68rem] text-muted">مستني</div></div>
          <div className="rounded-lg bg-bg/60 py-2"><div className="num text-lg font-bold text-violet">{c.review}</div><div className="text-[.68rem] text-muted">مراجعة</div></div>
        </div>}
      </header>
      <div className="flex-1 space-y-4 overflow-y-auto p-4">
        {d.id === "brain" ? <BrainInfo s={s} /> : <>
          <div>
            <div className="label mb-2">الإيجنتس ({agents.length})</div>
            <ul className="space-y-2">
              {agents.map((a) => {
                const t = s.tasks.find((x) => x.id === a.currentTaskId);
                return (
                  <li key={a.id}><button onClick={() => openAgent(a.id)} className="card-flat flex w-full items-start gap-3 p-3 text-start transition hover:border-line-2">
                    <AgentAvatar agent={a} size={34} />
                    <span className="min-w-0 flex-1">
                      <span className="flex items-center justify-between gap-2"><span className="font-semibold">{a.name}</span><StatusBadge status={a.status} /></span>
                      <span className="block truncate text-xs text-muted">{t ? <span className="de">{t.id} · {t.title}</span> : a.waitingFor ? `مستني: ${a.waitingFor}` : a.role}</span>
                      {t && <span className="mt-1.5 block"><Progress value={t.progress} color={a.color} /></span>}
                    </span>
                  </button></li>
                );
              })}
              {!agents.length && <li className="text-sm text-muted">مفيش إيجنتس هنا دلوقتي.</li>}
            </ul>
          </div>
          {c.tasks.length > 0 && <div>
            <div className="label mb-2">التاسكات في القسم</div>
            <ul className="space-y-1.5">
              {c.tasks.slice(0, 8).map((t) => <li key={t.id} className="flex items-center justify-between gap-2 rounded-lg bg-bg/50 px-3 py-2 text-sm"><span className="truncate de">{t.title}</span><StageBadge stage={t.stage} /></li>)}
            </ul>
          </div>}
          {d.order >= 1 && d.order <= 7 && <div className="rounded-xl border border-line bg-bg/40 p-3 text-xs text-soft">
            <div className="label mb-1.5">مكانه في خط الشغل</div>
            <div className="flex items-center gap-2">{prev ? <a className="text-accent hover:underline" href={href(`office/${prev.id}`)}>{prev.name}</a> : <span>طارق / العميل</span>}<ArrowLeft size={12} /><b className="text-ink">{d.name}</b><ArrowLeft size={12} />{next ? <a className="text-accent hover:underline" href={href(`office/${next.id}`)}>{next.name}</a> : <span>العميل (بعد المراجعة)</span>}</div>
          </div>}
        </>}
      </div>
      <footer className="flex gap-2 border-t border-line/80 p-3">
        <a className="btn btn-ghost btn-sm flex-1" href={href("office")}><ZoomIn size={14} className="rotate-180" />رجوع للمبنى</a>
        {d.order >= 1 && d.order <= 7 && <a className="btn btn-primary btn-sm flex-1" href={href(`dept/${d.id}`)}>تاب القسم</a>}
      </footer>
    </aside>
  );
}

function BrainInfo({ s }: { s: State }) {
  return (
    <div className="space-y-3 text-sm text-soft">
      <p className="leading-relaxed">كل إيجنت بيقرا ويكتب هنا بس، من خلال أدوات <span className="ltr">brain.*</span>. مفيش إيجنت بيكلم التاني مباشرة: التاسك بيتسجل، والمدير بيوزعه.</p>
      <div className="grid grid-cols-2 gap-2">
        {[["تاسكات", s.tasks.length], ["تسليمات بين الأقسام", s.handoffs.length], ["مستني موافقة", s.reviews.filter((r) => r.status === "pending").length], ["ملاحظات المدير", s.flags.filter((f) => f.status === "open").length]].map(([l, v]) => (
          <div key={l as string} className="rounded-lg bg-bg/60 p-3"><div className="num text-xl font-bold text-ink">{v as number}</div><div className="text-xs text-muted">{l as string}</div></div>
        ))}
      </div>
      <div className="rounded-lg border border-line p-3 text-xs leading-relaxed"><b className="text-ink">الجداول:</b> <span className="ltr">clients · leads · projects · deliveries · tasks · approvals · artifacts · agent_runs · daily_log · outbox</span> + الجديد للكونسول: <span className="ltr">console_users · employees · leave_requests · payslips · mail_summaries · agent_messages · manager_flags</span></div>
    </div>
  );
}

function HandoffTicker({ s }: { s: State }) {
  const items = s.handoffs.slice(0, 12);
  if (!items.length) return null;
  const row = items.map((h) => (
    <span key={h.id} className="mx-5 inline-flex items-center gap-2 text-xs">
      <span className="num text-muted">{h.taskId}</span>
      <span style={{ color: DEPT[h.from].color }}>{DEPT[h.from].short}</span><ArrowLeft size={12} className="text-muted" /><span style={{ color: DEPT[h.to].color }}>{DEPT[h.to].short}</span>
      <span className="text-soft de">{h.title}</span>
    </span>
  ));
  return (
    <div className="flex h-10 shrink-0 items-center overflow-hidden border-t border-line bg-panel/80">
      <span className="z-10 flex h-full shrink-0 items-center gap-2 bg-panel px-4 text-xs font-semibold text-accent"><Icon name="Radio" size={14} />تسليمات لايف</span>
      <div className="relative flex-1 overflow-hidden"><div className="ticker inline-flex whitespace-nowrap">{row}{row}</div></div>
    </div>
  );
}

function Angles({ onClose }: { onClose: () => void }) {
  return (
    <div className="fixed inset-0 z-[60] grid place-items-center bg-black/80 p-4" role="dialog" aria-modal="true" onClick={onClose}>
      <div className="relative max-h-full max-w-6xl" onClick={(e) => e.stopPropagation()}>
        <img src="./office/views.webp" alt="المبنى من 4 زوايا" className="max-h-[85vh] w-auto rounded-2xl border border-line" />
        <button className="btn btn-ghost btn-sm glass absolute end-3 top-3" onClick={onClose} aria-label="إغلاق"><X size={15} /></button>
        <p className="mt-2 text-center text-xs text-muted">المرجع من 4 زوايا. المرحلة الجاية: صور 4K لكل قسم من نفس الزاوية عشان الزووم يبقى أوضح.</p>
      </div>
    </div>
  );
}
