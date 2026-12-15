import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { ArrowLeft, Eye, EyeOff, Maximize2, Minimize2, Rotate3d, ScanFace, Bot, X, ZoomIn } from "lucide-react";
import { useStore } from "../data/store";
import { DEPARTMENTS, DEPT, SPINE, WORK_DEPTS } from "../data/departments";
import { DOORS, SCENES, head, robotOf, sprite, type View } from "../data/robots";
import type { Agent, Department, DeptId, Pt, State } from "../data/types";
import { AgentAvatar, Icon, Progress, StatusBadge, StageBadge } from "../components/ui";
import { openAgent } from "../components/AgentChat";
import { ago, cx } from "../lib/format";
import { go, href, useRoute } from "../lib/router";
import { tx, dir } from "../i18n";

const ASPECT = 16 / 9;
const IMG_SMALL = "./office/hq-2k.webp";
const IMG_BIG = "./office/hq-5k.webp";
/** Walking speed in percent of the office width per second. */
const SPEED = 6.5;
const STATUS_COLOR: Record<string, string> = { working: "#34d399", error: "#fb7185", idle: "#94a3b8", waiting: "#fbbf24", planned: "#a78bfa", offline: "#64748b" };
const STATUS_AR: Record<string, string> = { working: tx("شغال"), error: tx("فيه مشكلة"), idle: tx("فاضي"), waiting: tx("مستني"), planned: tx("قريب"), offline: tx("مقفول") };

/** Where an agent should stand right now (visual only). Working: at its desk. Idle: lounge. Planned: its future desk, as a hologram. */
function targetOf(a: Agent, i: number, s: State): { p: Pt; room: DeptId } {
  if (a.status === "working" || a.status === "error" || a.kind === "planned") {
    const d = DEPT[a.dept]; return { p: d.seats[a.seat % d.seats.length], room: a.dept };
  }
  const l = DEPT.lounge; const idle = s.agents.filter((x) => x.status === "idle" || x.status === "waiting" || x.status === "offline");
  return { p: l.seats[Math.max(0, idle.indexOf(a)) % l.seats.length] ?? l.seats[i % l.seats.length], room: "lounge" };
}

interface Motion { x: number; y: number; room: DeptId; goal: DeptId; path: Pt[]; view: View; flip: boolean; walking: boolean }

/**
 * Moves every robot along the building's walkways: its room's door → the central spine → the next room's door → its desk.
 * Runs on one requestAnimationFrame loop and writes straight to the DOM, so React does not re-render 60 times a second.
 */
function useRobotMotion(agents: Agent[], s: State) {
  const mo = useRef<Record<string, Motion>>({});
  const els = useRef<Record<string, HTMLElement | null>>({});
  const sig = agents.map((a) => a.id + a.status + a.currentTaskId).join("|");

  useEffect(() => {
    agents.forEach((a, i) => {
      const t = targetOf(a, i, s);
      const m = mo.current[a.id];
      if (!m) { mo.current[a.id] = { x: t.p.x, y: t.p.y, room: t.room, goal: t.room, path: [], view: "front", flip: false, walking: false }; return; }
      const end = m.path[m.path.length - 1] ?? { x: m.x, y: m.y };
      if (m.goal === t.room && end.x === t.p.x && end.y === t.p.y) return;
      if (t.room === m.room && !m.walking) m.path = [t.p];
      else if (m.walking) m.path = [SPINE, DOORS[t.room], t.p];
      else m.path = [DOORS[m.room], SPINE, DOORS[t.room], t.p];
      m.goal = t.room;
    });
  }, [sig]); // eslint-disable-line react-hooks/exhaustive-deps

  // idle robots stroll around the lounge now and then, so the building never looks frozen
  useEffect(() => {
    const id = window.setInterval(() => {
      const idle = Object.values(mo.current).filter((m) => m.room === "lounge" && m.goal === "lounge" && !m.path.length);
      if (!idle.length) return;
      const m = idle[Math.floor(Math.random() * idle.length)];
      const taken = new Set(Object.values(mo.current).map((o) => `${o.x},${o.y}`));
      const free = DEPT.lounge.seats.filter((p) => !taken.has(`${p.x},${p.y}`));
      if (free.length) m.path = [free[Math.floor(Math.random() * free.length)]];
    }, 7000);
    return () => window.clearInterval(id);
  }, []);

  useEffect(() => {
    let raf = 0, last = performance.now();
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000); last = now;
      for (const id in mo.current) {
        const m = mo.current[id];
        if (m.path.length) {
          const p = m.path[0];
          const dx = p.x - m.x, dy = (p.y - m.y) / ASPECT; // same units on both axes
          const dist = Math.hypot(dx, dy), step = reduce ? 1e9 : SPEED * dt;
          if (dist <= step) {
            m.x = p.x; m.y = p.y; m.path.shift();
            if (!m.path.length) { m.walking = false; m.room = m.goal; m.view = "front"; }
          } else {
            m.x += (dx / dist) * step; m.y += (dy / dist) * step * ASPECT; m.walking = true;
            m.view = Math.abs(dy) < Math.abs(dx) * 0.5 ? "side" : dy > 0 ? "front" : "back";
            m.flip = dx > 0;
          }
        }
        const el = els.current[id];
        if (el) {
          el.style.left = `${m.x}%`; el.style.top = `${m.y}%`; el.style.zIndex = String(20 + Math.round(m.y * 10));
          el.dataset.view = m.view; el.dataset.walk = m.walking ? "1" : "0"; el.dataset.flip = m.flip ? "1" : "0";
        }
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, []);

  return { mo, els };
}

function useProgressive(small: string, big: string) {
  const [src, setSrc] = useState(small);
  useEffect(() => { setSrc(small); const i = new Image(); i.src = big; i.onload = () => setSrc(big); }, [small, big]);
  return src;
}

type Mode = "body" | "head";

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
  const [mode, setMode] = useState<Mode>(() => (localStorage.getItem("office-mode") as Mode) ?? (window.innerWidth < 760 ? "head" : "body"));
  const [par, setPar] = useState({ x: 0, y: 0 });
  const [scene, setScene] = useState<DeptId | null>(null);

  useLayoutEffect(() => {
    const el = stage.current; if (!el) return;
    const ro = new ResizeObserver(() => {
      const W = el.clientWidth, H = el.clientHeight;
      const w = Math.min(W, H * ASPECT), h = w / ASPECT;
      setBox({ W, H, w, h, x: (W - w) / 2, y: (H - h) / 2 });
    });
    ro.observe(el); return () => ro.disconnect();
  }, []);

  // load the 5K image after first paint, so zooming in stays sharp; then warm up the close-up scenes
  useEffect(() => {
    const i = new Image(); i.src = IMG_BIG; i.onload = () => setBig(true);
    const t = window.setTimeout(() => Object.values(SCENES).forEach((sc) => { const j = new Image(); j.src = `./scenes/${sc!.img}-sm.webp`; }), 2500);
    return () => window.clearTimeout(t);
  }, []);
  useEffect(() => {
    const k = (e: KeyboardEvent) => { if (e.key === "Escape" && focus) go("office"); };
    window.addEventListener("keydown", k); return () => window.removeEventListener("keydown", k);
  }, [focus]);
  useEffect(() => { localStorage.setItem("office-mode", mode); }, [mode]);
  // the camera flies in first, then the close-up of the room fades in on top
  useEffect(() => {
    if (!focus || !SCENES[focus]) { setScene(null); return; }
    const t = window.setTimeout(() => setScene(focus), 650);
    return () => window.clearTimeout(t);
  }, [focus]);

  const d = focus ? DEPT[focus] : null;
  const narrow = box.W < 760;
  const panelW = d ? (narrow ? box.W - 24 : Math.min(420, box.W * 0.34)) : 0;
  const area = useMemo(() => {
    const left = narrow ? 12 : panelW + 24, top = 56;
    const width = narrow ? box.W - 24 : box.W - panelW - 36, height = narrow ? box.H * 0.54 - 68 : box.H - 68;
    return { left, top, width, height };
  }, [box, panelW, narrow]);
  const transform = useMemo(() => {
    if (!d) return "translate(0px,0px) scale(1)";
    const r = d.hotspot;
    const rw = (r.w / 100) * box.w, rh = (r.h / 100) * box.h;
    const k = Math.min(area.width / rw, area.height / rh, 4.2) * 0.9;
    const cxp = ((r.x + r.w / 2) / 100) * box.w, cyp = ((r.y + r.h / 2) / 100) * box.h;
    const targetX = area.left + area.width / 2, targetY = area.top + area.height / 2;
    return `translate(${targetX - box.x - cxp * k}px, ${targetY - box.y - cyp * k}px) scale(${k})`;
  }, [d, box, area]);

  const live = s.agents;
  const { els } = useRobotMotion(live, s);
  const recent = s.handoffs.filter((h) => Date.now() - new Date(h.at).getTime() < 6000);

  const onMove = (e: React.MouseEvent) => {
    if (focus || narrow) return;
    const r = e.currentTarget.getBoundingClientRect();
    setPar({ x: ((e.clientX - r.left) / r.width - 0.5) * -14, y: ((e.clientY - r.top) / r.height - 0.5) * -9 });
  };

  return (
    <div className={cx("flex h-full flex-col", full && "fixed inset-0 z-50 bg-bg")}>
      <div ref={stage} className="office-stage flex-1" style={{ minHeight: 420 }} onMouseMove={onMove} onMouseLeave={() => setPar({ x: 0, y: 0 })}>
        <div className="office-par" style={{ transform: focus ? "none" : `translate(${par.x}px, ${par.y}px)` }}>
          <div className={cx("office-world", scene && "dim")} style={{ left: box.x, top: box.y, width: box.w, height: box.h, transform, containerType: "size" }}>
            <img src={big ? IMG_BIG : IMG_SMALL} alt={tx("مبنى الوكالة: مكتب المدير فوق، وتحته الأقسام بترتيب الشغل لحد التسليم")} draggable={false} />

            {/* the Brain: the core that every department reads and writes */}
            <div className={cx("core", recent.length > 0 && "hot")} style={{ left: `${SPINE.x}%`, top: `${SPINE.y - 6}%` }} aria-hidden><i /><i /><i /></div>

            {/* rooms */}
            {DEPARTMENTS.map((dep) => (
              <button key={dep.id} className={cx("hotspot", focus === dep.id && "on", focus && focus !== dep.id && "opacity-0 pointer-events-none")}
                style={{ left: `${dep.hotspot.x}%`, top: `${dep.hotspot.y}%`, width: `${dep.hotspot.w}%`, height: `${dep.hotspot.h}%` }}
                onMouseEnter={() => { const sc = SCENES[dep.id]; if (sc) { const j = new Image(); j.src = `./scenes/${sc.img}.webp`; } }}
                onClick={() => go(focus === dep.id ? "office" : `office/${dep.id}`)} aria-label={tx("افتح {0}", [dep.name])} />
            ))}

            {/* hand-offs: a beam of light runs along the walkways from room to room through the Brain */}
            <svg className="beams" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden>
              {recent.map((h) => <Beam key={h.id} from={h.from} to={h.to} />)}
            </svg>

            {labels && !focus && DEPARTMENTS.map((dep) => <RoomLabel key={dep.id} d={dep} s={s} />)}
            {d && d.screen && !SCENES[d.id] && <RoomScreen d={d} s={s} />}

            {/* robots */}
            {live.map((a) => <Robot key={a.id} a={a} mode={mode} hidden={!!scene} refCb={(el) => { els.current[a.id] = el; }} />)}

            {recent.map((h) => <Packet key={h.id} from={h.from} to={h.to} label={h.taskId} />)}
          </div>
        </div>
        {!focus && <TvScreen s={s} />}
        {scene && d && <DeptScene key={scene} d={d} s={s} area={area} mode={mode} />}

        {/* toolbar */}
        <div className="absolute top-3 left-3 z-30 flex gap-2">
          <button className="btn btn-ghost btn-sm glass" onClick={() => setMode((m) => (m === "body" ? "head" : "body"))} title={tx("شكل الإيجنتس في المكتب")}>
            {mode === "body" ? <ScanFace size={15} /> : <Bot size={15} />}<span className="hidden sm:inline">{mode === "body" ? tx("رؤوس بس") : tx("روبوتات كاملة")}</span>
          </button>
          <button className="btn btn-ghost btn-sm glass" onClick={() => setLabels((v) => !v)}>{labels ? <EyeOff size={15} /> : <Eye size={15} />}<span className="hidden lg:inline">{labels ? tx("إخفاء الأسامي") : tx("إظهار الأسامي")}</span></button>
          <button className="btn btn-ghost btn-sm glass" onClick={() => setAngles(true)}><Rotate3d size={15} /><span className="hidden lg:inline">{tx("زوايا تانية")}</span></button>
          <button className="btn btn-ghost btn-sm glass" onClick={() => setFull((v) => !v)} aria-label={tx("ملء الشاشة")}>{full ? <Minimize2 size={15} /> : <Maximize2 size={15} />}</button>
        </div>
        {!focus && <div className="absolute top-3 right-3 z-30 hidden md:block glass rounded-xl px-3 py-2 text-xs text-soft"><span className="font-semibold text-ink">{tx("المكتب لايف")}</span>{" "}{tx("· دوس على أي قسم يعمل زووم · دوس على أي روبوت تكلمه")}</div>}

        {d && <RoomPanel d={d} s={s} width={panelW} narrow={narrow} />}
      </div>
      <HandoffTicker s={s} />
      {angles && <Angles onClose={() => setAngles(false)} />}
    </div>
  );
}

/** One robot in the building. Position, facing and the walking step are driven by useRobotMotion through data attributes. */
function Robot({ a, mode, hidden, refCb }: { a: Agent; mode: Mode; hidden: boolean; refCb: (el: HTMLButtonElement | null) => void }) {
  const { key, filter } = robotOf(a);
  const planned = a.kind === "planned";
  return (
    <button ref={refCb} onClick={() => openAgent(a.id)} title={`${a.name} · ${a.codename}`} data-view="front"
      className={cx("robot group", mode === "head" && "heads", planned && "holo", a.status === "error" && "error", hidden && "gone")}
      style={{ ["--c" as string]: planned ? "#a78bfa" : a.color }}>
      {mode === "body" ? <>
        <span className="shadow" />
        <span className="body"><span className="flip" style={{ filter: filter || undefined }}>
          {(["front", "side", "back"] as View[]).map((v) => <img key={v} className={`v-${v}`} src={sprite(key, v, true)} alt="" draggable={false} />)}
        </span></span>
      </> : <>
        <span className="headpin"><img src={head(key)} alt="" draggable={false} style={{ filter: filter || undefined }} /><span className="pip" style={{ background: STATUS_COLOR[a.status] }} /></span>
        <span className="stem" />
      </>}
      <span className="tag">{a.name}{planned ? tx(" (قريب)") : ""}</span>
    </button>
  );
}

/** A light beam along the walkways: sender's door → the Brain → receiver's door. */
function Beam({ from, to }: { from: DeptId; to: DeptId }) {
  const pts = [DEPT[from].seats[0], DOORS[from], SPINE, DOORS[to], DEPT[to].seats[0]];
  const dpath = pts.map((p, i) => `${i ? "L" : "M"}${p.x} ${p.y}`).join(" ");
  return <g>
    <path d={dpath} className="beam-base" style={{ stroke: DEPT[to].color }} vectorEffect="non-scaling-stroke" pathLength={100} />
    <path d={dpath} className="beam-run" style={{ stroke: DEPT[to].color }} vectorEffect="non-scaling-stroke" pathLength={100} />
  </g>;
}

/** The close-up of a room: Tarek's empty department image, with the room's robots standing at their stations and a live screen. */
function DeptScene({ d, s, area, mode }: { d: Department; s: State; area: { left: number; top: number; width: number; height: number }; mode: Mode }) {
  const sc = SCENES[d.id]!;
  const src = useProgressive(`./scenes/${sc.img}-sm.webp`, `./scenes/${sc.img}.webp`);
  const who = d.id === "lounge"
    ? s.agents.filter((a) => a.kind !== "planned" && (a.status === "idle" || a.status === "waiting" || a.status === "offline"))
    : s.agents.filter((a) => a.dept === d.id && (a.status === "working" || a.status === "error" || a.kind === "planned"));
  const away = d.id === "lounge" ? [] : s.agents.filter((a) => a.dept === d.id && !who.includes(a));
  const spots = sc.spots.slice(0, Math.max(1, Math.min(who.length, sc.spots.length)));
  // the window keeps a pleasant shape; the 16:9 picture covers it and is framed on the robots
  const ar = Math.min(Math.max(area.width / area.height, 1.2), ASPECT);
  const W = Math.min(area.width, area.height * ar), H = W / ar;
  const k = Math.max(W / 16, H / 9), Wi = 16 * k, Hi = 9 * k;
  const fx = spots.reduce((n, p) => n + p.x, 0) / spots.length / 100, fy = spots.reduce((n, p) => n + p.y, 0) / spots.length / 100;
  const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
  const ox = clamp(W / 2 - fx * Wi, W - Wi, 0), oy = clamp(H / 2 - (fy - 0.12) * Hi, H - Hi, 0);
  const compact = W < 560;
  const scr = sc.screen && d.id !== "lounge" && !compact ? (() => {
    const sw = clamp((sc.screen.w / 100) * Wi, 220, 300);
    return { w: sw, x: clamp(ox + (sc.screen.x / 100) * Wi, sw / 2 + 12, W - sw / 2 - 12), y: clamp(oy + (sc.screen.y / 100) * Hi, 80, H - 120) };
  })() : null;
  return (
    <div className="scene" style={{ left: area.left + (area.width - W) / 2, top: area.top + (area.height - H) / 2, width: W, height: H, ["--c" as string]: d.color }}>
      <div className="absolute" style={{ left: ox, top: oy, width: Wi, height: Hi }}>
        <img className="scene-img" src={src} alt={tx("{0} من قريب", [d.name])} draggable={false} />
        {who.slice(0, sc.spots.length).map((a, i) => <SceneRobot key={a.id} a={a} at={sc.spots[i]} h={sc.h} i={i} mode={mode} s={s} />)}
      </div>
      <div className="scene-vignette" />
      {scr && <SceneScreen d={d} s={s} at={scr} />}
      {!compact && <div className="absolute bottom-3 left-3 z-[60] flex flex-wrap items-center gap-2 text-sm">
        <span className="glass rounded-xl px-3 py-1.5 font-bold text-ink">
          {d.order > 0 && d.order < 8 && <span className="num me-2 rounded-full px-1.5 text-xs" style={{ background: d.color, color: "#04121a" }}>{d.order}</span>}{d.name}
        </span>
        {away.length > 0 && <span className="glass rounded-xl px-3 py-1.5 text-xs text-soft">{tx("في الاستراحة:")}{" "}{away.map((a) => a.name).join(tx("، "))}</span>}
        {!who.length && <span className="glass rounded-xl px-3 py-1.5 text-xs text-soft">{tx("مفيش حد على مكتبه دلوقتي")}</span>}
      </div>}
    </div>
  );
}

function SceneRobot({ a, at, h, i, mode, s }: { a: Agent; at: Pt; h: number; i: number; mode: Mode; s: State }) {
  const { key, filter } = robotOf(a);
  const planned = a.kind === "planned";
  const t = s.tasks.find((x) => x.id === a.currentTaskId);
  return (
    <button onClick={() => openAgent(a.id)} className={cx("srobot group", planned && "holo", a.status === "error" && "error", mode === "head" && "heads")}
      style={{ left: `${at.x}%`, top: `${at.y}%`, height: mode === "head" ? `${h * 0.38}%` : `${h}%`, zIndex: 10 + Math.round(at.y), animationDelay: `${i * 110}ms`, ["--c" as string]: planned ? "#a78bfa" : a.color }}>
      <span className="shadow" />
      <span className="body"><img src={mode === "head" ? head(key) : sprite(key, "front")} alt="" draggable={false} style={{ filter: filter || undefined }} /></span>
      <span className="stag glass text-[.72rem]">
        <span className="flex items-center gap-1.5 font-bold text-ink"><span className="inline-block size-[7px] rounded-full" style={{ background: STATUS_COLOR[a.status] }} />{a.name}</span>
        <span className="block text-muted">{planned ? tx("قريب: {0}", [a.waitingFor ?? ""]) : t ? <span className="de">{t.id} · {Math.round(t.progress)}%</span> : STATUS_AR[a.status]}</span>
        {t && <span className="mt-1 block h-[3px] overflow-hidden rounded-full bg-line"><span className="block h-full rounded-full transition-[width] duration-700" style={{ width: `${t.progress}%`, background: a.color }} /></span>}
      </span>
    </button>
  );
}

function SceneScreen({ d, s, at }: { d: Department; s: State; at: { x: number; y: number; w: number } }) {
  const c = deptCounts(s, d.id);
  return (
    <div className="glass scan absolute z-[50] overflow-hidden rounded-xl p-3 fade-in" style={{ left: at.x, top: at.y, width: at.w, transform: "translate(-50%,-50%)", borderColor: d.color + "99", boxShadow: `0 0 40px -8px ${d.color}` }}>
      <div className="flex items-center justify-between text-xs font-bold" style={{ color: d.color }}><span className="flex items-center gap-1.5"><span className="pulse-dot size-1.5 rounded-full bg-bad" />{d.short} · LIVE</span><span className="num">{new Date().toLocaleTimeString("de-DE", { hour: "2-digit", minute: "2-digit" })}</span></div>
      <div className="mt-2 grid grid-cols-3 gap-1.5 text-center text-[.66rem]">
        {[[tx("شغال"), c.running, "#34d399"], [tx("مستني"), c.queued, "#e8eef8"], [tx("مراجعة"), c.review, "#a78bfa"]].map(([l, v, col]) => (
          <div key={l as string} className="rounded-lg bg-bg/60 py-1"><div className="num text-base font-bold" style={{ color: col as string }}>{v as number}</div><div className="text-muted">{l as string}</div></div>
        ))}
      </div>
      <div className="mt-2 space-y-1.5">
        {c.tasks.slice(0, 3).map((t) => (
          <div key={t.id} className="text-[.68rem]">
            <div className="flex justify-between gap-2 text-ink"><span className="truncate de">{t.title}</span><span className="num text-muted">{Math.round(t.progress)}%</span></div>
            <div className="mt-0.5 h-1 rounded-full bg-line"><div className="h-full rounded-full transition-[width] duration-700" style={{ width: `${t.progress}%`, background: d.color }} /></div>
          </div>
        ))}
        {!c.tasks.length && <div className="text-[.68rem] text-muted">{tx("مفيش شغل مفتوح في القسم ده")}</div>}
      </div>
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
    <button onClick={() => go(`office/${d.id}`)} className="absolute z-[1500] text-start" style={{ left: `${d.label.x}%`, top: `${d.label.y}%`, transform: tr, padding: side === "left" ? "0 .5cqw 0 0" : side === "right" ? "0 0 0 .5cqw" : ".4cqw 0" }}>
      <span className="glass flex items-center gap-[.5cqw] rounded-[.6cqw] px-[.7cqw] py-[.45cqw] transition hover:border-accent/60" style={{ borderColor: d.color + "55" }}>
        {d.order > 0 && <span className="num grid shrink-0 place-items-center rounded-full font-bold" style={{ width: "1.5cqw", height: "1.5cqw", fontSize: ".8cqw", background: d.color, color: "#04121a" }}>{d.order}</span>}
        {d.order === 0 && <Icon name="BrainCircuit" size={16} style={{ color: d.color, width: "1.4cqw", height: "1.4cqw" }} />}
        <span className="leading-tight">
          <span className="block font-bold text-ink" style={{ fontSize: ".98cqw" }}>{d.name}</span>
          <span className="mt-[.2cqw] flex gap-[.5cqw] text-soft" style={{ fontSize: ".66cqw" }}>
            {d.id === "lounge" ? <span>{idle}{" "}{tx("إيجنت مستني شغل")}</span> : d.id === "brain" ? <span>{tx("كل الأقسام متوصلة هنا")}</span> : <>
              <span><b className="num text-ok">{c.working}</b>{" "}{tx("شغال")}</span>
              <span><b className="num text-ink">{c.queued}</b>{" "}{tx("مستني")}</span>
              {c.error && <span className="text-bad">{tx("⚠ مشكلة")}</span>}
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
    <div className="absolute z-[1400] glass scan overflow-hidden rounded-[.35cqw] fade-in" style={{ left: `${d.screen!.x}%`, top: `${d.screen!.y}%`, width: `${w}%`, transform: "translate(-50%,-50%)", padding: ".35cqw .45cqw", borderColor: d.color + "88" }}>
      <div className="flex items-center justify-between font-bold" style={{ fontSize: ".42cqw", color: d.color }}><span>{d.name} · LIVE</span><span className="num">{new Date().toLocaleTimeString("de-DE", { hour: "2-digit", minute: "2-digit" })}</span></div>
      <div className="mt-[.2cqw] space-y-[.18cqw]">
        {c.tasks.slice(0, 4).map((t) => (
          <div key={t.id} style={{ fontSize: ".34cqw" }}>
            <div className="flex justify-between gap-[.3cqw] text-ink"><span className="truncate de">{t.title}</span><span className="num text-muted">{Math.round(t.progress)}%</span></div>
            <div className="mt-[.08cqw] h-[.12cqw] rounded-full bg-line"><div className="h-full rounded-full transition-[width] duration-700" style={{ width: `${t.progress}%`, background: d.color }} /></div>
          </div>
        ))}
        {!c.tasks.length && <div className="text-muted" style={{ fontSize: ".34cqw" }}>{tx("مفيش شغل مفتوح في القسم ده")}</div>}
      </div>
    </div>
  );
}

function Packet({ from, to, label }: { from: DeptId; to: DeptId; label: string }) {
  const [p, setP] = useState<Pt>(DEPT[from].seats[0]);
  const [gone, setGone] = useState(false);
  useEffect(() => {
    const steps = [DOORS[from], SPINE, DOORS[to], DEPT[to].seats[0]];
    const ts = steps.map((q, i) => window.setTimeout(() => setP(q), 40 + i * 650));
    ts.push(window.setTimeout(() => setGone(true), 3300));
    return () => ts.forEach(clearTimeout);
  }, [from, to]);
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
  if (!open) return <button onClick={() => setOpen(true)} className="glass absolute left-3 top-14 z-20 flex items-center gap-2 rounded-xl px-3 py-2 text-xs font-semibold"><span className="pulse-dot size-2 rounded-full bg-bad" />{tx("شاشة العمليات")}</button>;
  return (
    <section className="glass scan absolute left-3 top-14 z-20 w-[min(390px,calc(100%-24px))] rounded-2xl p-3.5 fade-in" aria-label={tx("شاشة العمليات")}>
      <div className="flex items-center justify-between">
        <span className="flex items-center gap-2 font-bold"><span className="pulse-dot size-2 rounded-full bg-bad" />{tx("شاشة العمليات · النهارده")}</span>
        <span className="flex items-center gap-2"><span className="num text-xs text-muted">{new Date().toLocaleDateString("de-DE")}</span><button onClick={() => setOpen(false)} className="text-muted hover:text-ink" aria-label={tx("تصغير")}><X size={14} /></button></span>
      </div>
      <div className="mt-3 grid grid-cols-4 gap-2">
        {[[tx("التاسكات"), s.tasks.length, "#e8eef8"], [tx("خلص"), done, "#34d399"], [tx("شغال"), running, "#67e8f9"], [tx("لسه"), waiting + review, "#fbbf24"]].map(([l, v, c]) => (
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
        <span className="truncate">{s.handoffs[0] ? <>{tx("آخر تسليم:")}{" "}<b style={{ color: DEPT[s.handoffs[0].from].color }}>{DEPT[s.handoffs[0].from].short}</b> {dir === "rtl" ? "←" : "→"} <b style={{ color: DEPT[s.handoffs[0].to].color }}>{DEPT[s.handoffs[0].to].short}</b> · {ago(s.handoffs[0].at)}</> : tx("لسه مفيش تسليمات")}</span>
        <span className="shrink-0 text-accent">{more ? tx("أقل") : tx("التفاصيل")}</span>
      </button>
      {more && <div className="mt-3 border-t border-line pt-2.5">
        <div className="label">{tx("آخر التسليمات بين الأقسام")}</div>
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
      {more && review > 0 && <a href={href("review")} className="mt-3 flex items-center justify-between rounded-lg bg-violet/10 px-3 py-2 text-xs text-violet hover:bg-violet/15"><span><b className="num">{review}</b>{" "}{tx("حاجة مستنية مراجعة بشرية قبل العميل")}</span><ArrowLeft size={12} /></a>}
    </section>
  );
}

function RoomPanel({ d, s, width, narrow }: { d: Department; s: State; width: number; narrow: boolean }) {
  const c = deptCounts(s, d.id);
  const agents = d.id === "lounge" ? s.agents.filter((a) => a.status === "idle") : d.id === "brain" ? [] : c.agents;
  const idx = WORK_DEPTS.findIndex((x) => x.id === d.id);
  const prev = WORK_DEPTS[idx - 1], next = WORK_DEPTS[idx + 1];
  return (
    <aside className={cx("glass absolute bottom-3 left-3 z-30 flex flex-col overflow-hidden rounded-2xl fade-in", narrow ? "h-[46%]" : "top-14")} style={{ width }}>
      <header className="border-b border-line/80 p-4">
        <div className="flex items-start justify-between gap-2">
          <div className="flex items-center gap-3">
            <span className="grid size-10 place-items-center rounded-xl" style={{ background: d.color + "22", color: d.color }}><Icon name={d.icon} size={20} /></span>
            <div><div className="text-xs text-muted">{d.order > 0 && d.order < 8 ? tx("خطوة {0} من 7", [d.order]) : ""}</div><h2 className="text-lg font-bold">{d.name}</h2></div>
          </div>
          <a href={href("office")} className="btn btn-ghost btn-sm" aria-label={tx("رجوع للمبنى")}><X size={15} /></a>
        </div>
        <p className="mt-3 text-sm leading-relaxed text-soft">{d.description}</p>
        {d.id !== "lounge" && d.id !== "brain" && <div className="mt-3 grid grid-cols-3 gap-2 text-center">
          <div className="rounded-lg bg-bg/60 py-2"><div className="num text-lg font-bold text-ok">{c.running}</div><div className="text-[.68rem] text-muted">{tx("شغال")}</div></div>
          <div className="rounded-lg bg-bg/60 py-2"><div className="num text-lg font-bold">{c.queued}</div><div className="text-[.68rem] text-muted">{tx("مستني")}</div></div>
          <div className="rounded-lg bg-bg/60 py-2"><div className="num text-lg font-bold text-violet">{c.review}</div><div className="text-[.68rem] text-muted">{tx("مراجعة")}</div></div>
        </div>}
      </header>
      <div className="flex-1 space-y-4 overflow-y-auto p-4">
        {d.id === "brain" ? <BrainInfo s={s} /> : <>
          <div>
            <div className="label mb-2">{tx("الإيجنتس (")}{agents.length})</div>
            <ul className="space-y-2">
              {agents.map((a) => {
                const t = s.tasks.find((x) => x.id === a.currentTaskId);
                return (
                  <li key={a.id}><button onClick={() => openAgent(a.id)} className="card-flat flex w-full items-start gap-3 p-3 text-start transition hover:border-line-2">
                    <AgentAvatar agent={a} size={34} />
                    <span className="min-w-0 flex-1">
                      <span className="flex items-center justify-between gap-2"><span className="font-semibold">{a.name}</span><StatusBadge status={a.status} /></span>
                      <span className="block truncate text-xs text-muted">{t ? <span className="de">{t.id} · {t.title}</span> : a.waitingFor ? tx("مستني: {0}", [a.waitingFor]) : a.role}</span>
                      {t && <span className="mt-1.5 block"><Progress value={t.progress} color={a.color} /></span>}
                    </span>
                  </button></li>
                );
              })}
              {!agents.length && <li className="text-sm text-muted">{tx("مفيش إيجنتس هنا دلوقتي.")}</li>}
            </ul>
          </div>
          {c.tasks.length > 0 && <div>
            <div className="label mb-2">{tx("التاسكات في القسم")}</div>
            <ul className="space-y-1.5">
              {c.tasks.slice(0, 8).map((t) => <li key={t.id} className="flex items-center justify-between gap-2 rounded-lg bg-bg/50 px-3 py-2 text-sm"><span className="truncate de">{t.title}</span><StageBadge stage={t.stage} /></li>)}
            </ul>
          </div>}
          {d.order >= 1 && d.order <= 7 && <div className="rounded-xl border border-line bg-bg/40 p-3 text-xs text-soft">
            <div className="label mb-1.5">{tx("مكانه في خط الشغل")}</div>
            <div className="flex items-center gap-2">{prev ? <a className="text-accent hover:underline" href={href(`office/${prev.id}`)}>{prev.name}</a> : <span>{tx("طارق / العميل")}</span>}<ArrowLeft size={12} /><b className="text-ink">{d.name}</b><ArrowLeft size={12} />{next ? <a className="text-accent hover:underline" href={href(`office/${next.id}`)}>{next.name}</a> : <span>{tx("العميل (بعد المراجعة)")}</span>}</div>
          </div>}
        </>}
      </div>
      <footer className="flex gap-2 border-t border-line/80 p-3">
        <a className="btn btn-ghost btn-sm flex-1" href={href("office")}><ZoomIn size={14} className="rotate-180" />{tx("رجوع للمبنى")}</a>
        {d.order >= 1 && d.order <= 7 && <a className="btn btn-primary btn-sm flex-1" href={href(`dept/${d.id}`)}>{tx("تاب القسم")}</a>}
      </footer>
    </aside>
  );
}

function BrainInfo({ s }: { s: State }) {
  return (
    <div className="space-y-3 text-sm text-soft">
      <p className="leading-relaxed">{tx("كل إيجنت بيقرا ويكتب هنا بس، من خلال أدوات")}{" "}<span className="ltr">brain.*</span>{tx(". مفيش إيجنت بيكلم التاني مباشرة: التاسك بيتسجل، والمدير بيوزعه.")}</p>
      <div className="grid grid-cols-2 gap-2">
        {[[tx("تاسكات"), s.tasks.length], [tx("تسليمات بين الأقسام"), s.handoffs.length], [tx("مستني موافقة"), s.reviews.filter((r) => r.status === "pending").length], [tx("ملاحظات المدير"), s.flags.filter((f) => f.status === "open").length]].map(([l, v]) => (
          <div key={l as string} className="rounded-lg bg-bg/60 p-3"><div className="num text-xl font-bold text-ink">{v as number}</div><div className="text-xs text-muted">{l as string}</div></div>
        ))}
      </div>
      <div className="rounded-lg border border-line p-3 text-xs leading-relaxed"><b className="text-ink">{tx("الجداول:")}</b> <span className="ltr">clients · leads · projects · deliveries · tasks · approvals · artifacts · agent_runs · daily_log · outbox</span>{" "}{tx("+ الجديد للكونسول:")}{" "}<span className="ltr">console_users · employees · leave_requests · payslips · mail_summaries · agent_messages · manager_flags</span></div>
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
      <span className="z-10 flex h-full shrink-0 items-center gap-2 bg-panel px-4 text-xs font-semibold text-accent"><Icon name="Radio" size={14} />{tx("تسليمات لايف")}</span>
      <div className="relative flex-1 overflow-hidden"><div className="ticker inline-flex whitespace-nowrap">{row}{row}</div></div>
    </div>
  );
}

function Angles({ onClose }: { onClose: () => void }) {
  return (
    <div className="fixed inset-0 z-[60] grid place-items-center bg-black/80 p-4" role="dialog" aria-modal="true" onClick={onClose}>
      <div className="relative max-h-full max-w-6xl" onClick={(e) => e.stopPropagation()}>
        <img src="./office/views.webp" alt={tx("المبنى من 4 زوايا")} className="max-h-[85vh] w-auto rounded-2xl border border-line" />
        <button className="btn btn-ghost btn-sm glass absolute end-3 top-3" onClick={onClose} aria-label={tx("إغلاق")}><X size={15} /></button>
        <p className="mt-2 text-center text-xs text-muted">{tx("المبنى من 4 زوايا (صورة مرجعية).")}</p>
      </div>
    </div>
  );
}
