import { useEffect, type ReactNode } from "react";
import { ICONS } from "./icons";
import { X } from "lucide-react";
import type { Agent, AgentStatus, TaskStage, ReviewStatus } from "../data/types";
import { cx } from "../lib/format";
import { tx, LANGS, lang, setLang } from "../i18n";

export function Icon({ name, size = 18, className, style }: { name: string; size?: number; className?: string; style?: React.CSSProperties }) {
  const C = (ICONS as Record<string, React.ComponentType<{ size?: number; className?: string; style?: React.CSSProperties }>>)[name] ?? ICONS.Circle;
  return <C size={size} className={className} style={style} />;
}

export function PageHeader({ title, sub, icon, actions }: { title: string; sub?: ReactNode; icon?: string; actions?: ReactNode }) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-4 mb-6">
      <div className="flex items-start gap-3">
        {icon && <div className="mt-1 grid size-10 place-items-center rounded-xl bg-accent/10 text-accent ring-1 ring-accent/25"><Icon name={icon} size={20} /></div>}
        <div>
          <h1 className="text-[1.6rem] font-bold leading-tight tracking-tight">{title}</h1>
          {sub && <p className="mt-1 text-sm text-soft max-w-3xl leading-relaxed">{sub}</p>}
        </div>
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </div>
  );
}

export function Card({ title, icon, action, children, className, pad = true }: { title?: ReactNode; icon?: string; action?: ReactNode; children: ReactNode; className?: string; pad?: boolean }) {
  return (
    <section className={cx("card", className)}>
      {title && (
        <header className="flex items-center justify-between gap-3 px-5 pt-4 pb-3 border-b border-line/70">
          <h2 className="flex items-center gap-2 text-[.95rem] font-semibold">{icon && <Icon name={icon} size={16} className="text-accent" />}{title}</h2>
          {action}
        </header>
      )}
      <div className={pad ? "p-5" : ""}>{children}</div>
    </section>
  );
}

export function Stat({ label, value, hint, icon, tone = "accent", onClick }: { label: string; value: ReactNode; hint?: ReactNode; icon: string; tone?: "accent" | "ok" | "warn" | "bad" | "violet"; onClick?: () => void }) {
  const c = { accent: "text-accent bg-accent/10 ring-accent/20", ok: "text-ok bg-ok/10 ring-ok/20", warn: "text-warn bg-warn/10 ring-warn/20", bad: "text-bad bg-bad/10 ring-bad/20", violet: "text-violet bg-violet/10 ring-violet/20" }[tone];
  return (
    <button onClick={onClick} disabled={!onClick} className="card group text-start p-4 transition hover:border-line-2 disabled:cursor-default">
      <div className="flex items-center justify-between">
        <span className="label">{label}</span>
        <span className={cx("grid size-8 place-items-center rounded-lg ring-1", c)}><Icon name={icon} size={16} /></span>
      </div>
      <div className="mt-2 text-[1.9rem] font-bold leading-none num">{value}</div>
      {hint && <div className="mt-2 text-xs text-muted">{hint}</div>}
    </button>
  );
}

const STATUS: Record<AgentStatus, { t: string; c: string }> = {
  working: { t: tx("شغال"), c: "#34d399" }, idle: { t: tx("فاضي"), c: "#94a3b8" }, waiting: { t: tx("مستني"), c: "#fbbf24" },
  error: { t: tx("فيه مشكلة"), c: "#fb7185" }, offline: { t: tx("مقفول"), c: "#475569" }, planned: { t: tx("لسه هيتضاف"), c: "#a78bfa" },
};
export const statusInfo = (s: AgentStatus) => STATUS[s];

export function StatusBadge({ status }: { status: AgentStatus }) {
  const s = STATUS[status];
  return <span className="chip" style={{ color: s.c, background: s.c + "14", borderColor: s.c + "33" }}><span className={cx("size-1.5 rounded-full", status === "working" && "pulse-dot")} style={{ background: s.c }} />{s.t}</span>;
}

const STAGE: Record<TaskStage, { t: string; c: string }> = {
  queued: { t: tx("في الطابور"), c: "#94a3b8" }, running: { t: tx("شغال"), c: "#67e8f9" }, needs_info: { t: tx("ناقص معلومات"), c: "#fbbf24" },
  review: { t: tx("مستني مراجعة"), c: "#a78bfa" }, approved: { t: tx("اتوافق"), c: "#34d399" }, done: { t: tx("خلص"), c: "#34d399" }, failed: { t: tx("فشل"), c: "#fb7185" },
};
export const stageInfo = (s: TaskStage) => STAGE[s];
export function StageBadge({ stage }: { stage: TaskStage }) {
  const s = STAGE[stage];
  return <span className="chip" style={{ color: s.c, background: s.c + "14", borderColor: s.c + "33" }}>{s.t}</span>;
}

const RSTATUS: Record<ReviewStatus, { t: string; c: string }> = {
  pending: { t: tx("مستني مراجعة"), c: "#fbbf24" }, checked: { t: tx("اتراجع · مستني طارق"), c: "#67e8f9" }, changes: { t: tx("رجع للتعديل"), c: "#fb923c" },
  approved: { t: tx("اتوافق · جاهز يتبعت"), c: "#34d399" }, rejected: { t: tx("اترفض"), c: "#fb7185" }, sent: { t: tx("اتبعت للعميل"), c: "#34d399" },
  failed: { t: tx("اتوافق بس التنفيذ فشل"), c: "#fb7185" },
};
export const reviewInfo = (s: ReviewStatus) => RSTATUS[s] ?? RSTATUS.pending;
export function ReviewBadge({ status }: { status: ReviewStatus }) {
  const s = RSTATUS[status] ?? { t: String(status), c: "#94a3b8" };
  return <span className="chip" style={{ color: s.c, background: s.c + "14", borderColor: s.c + "33" }}>{s.t}</span>;
}

export function AgentAvatar({ agent, size = 36, ring = true }: { agent: Pick<Agent, "name" | "color" | "status" | "kind">; size?: number; ring?: boolean }) {
  const st = STATUS[agent.status];
  return (
    <span className="relative inline-grid shrink-0 place-items-center rounded-xl font-bold" style={{ width: size, height: size, background: `linear-gradient(140deg, ${agent.color}, ${agent.color}88)`, color: "#04121a", fontSize: size * 0.4, opacity: agent.kind === "planned" ? 0.55 : 1 }}>
      {agent.name.replace(/^ال/, "").slice(0, 1)}
      {ring && <span className={cx("absolute -bottom-0.5 -start-0.5 size-3 rounded-full ring-2 ring-panel", agent.status === "working" && "pulse-dot")} style={{ background: st.c }} />}
    </span>
  );
}

export function UserAvatar({ name, color, size = 32 }: { name: string; color: string; size?: number }) {
  return <span className="inline-grid shrink-0 place-items-center rounded-full font-bold" style={{ width: size, height: size, background: color + "26", color, fontSize: size * 0.42, boxShadow: `inset 0 0 0 1.5px ${color}55` }}>{name.slice(0, 1)}</span>;
}

export function Progress({ value, color = "#67e8f9" }: { value: number; color?: string }) {
  return <div className="h-1.5 w-full overflow-hidden rounded-full bg-line"><div className="h-full rounded-full transition-[width] duration-700" style={{ width: `${Math.max(2, Math.min(100, value))}%`, background: color }} /></div>;
}

export function Drawer({ open, onClose, title, children, wide }: { open: boolean; onClose: () => void; title: ReactNode; children: ReactNode; wide?: boolean }) {
  useEffect(() => {
    if (!open) return;
    const k = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", k); return () => window.removeEventListener("keydown", k);
  }, [open, onClose]);
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex" role="dialog" aria-modal="true">
      <button aria-label={tx("إغلاق")} className="absolute inset-0 bg-black/55 backdrop-blur-[2px]" onClick={onClose} />
      <aside className={cx("relative ms-auto h-full w-full overflow-y-auto border-s border-line bg-panel shadow-2xl fade-in", wide ? "max-w-3xl" : "max-w-xl")}>
        <header className="sticky top-0 z-10 flex items-center justify-between gap-3 border-b border-line bg-panel/95 px-5 py-4 backdrop-blur">
          <div className="font-semibold">{title}</div>
          <button className="btn btn-ghost btn-sm" onClick={onClose} aria-label={tx("إغلاق")}><X size={16} /></button>
        </header>
        <div className="p-5">{children}</div>
      </aside>
    </div>
  );
}

export function Empty({ icon, title, text, action }: { icon: string; title: string; text?: string; action?: ReactNode }) {
  return (
    <div className="flex flex-col items-center justify-center py-10 text-center">
      <div className="grid size-12 place-items-center rounded-2xl bg-raise text-muted"><Icon name={icon} size={22} /></div>
      <div className="mt-3 font-semibold">{title}</div>
      {text && <p className="mt-1 max-w-sm text-sm text-muted">{text}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

export function Tabs<T extends string>({ value, onChange, items }: { value: T; onChange: (v: T) => void; items: { id: T; label: ReactNode; count?: number }[] }) {
  return (
    <div className="flex flex-wrap gap-1 rounded-xl border border-line bg-panel p-1" role="tablist">
      {items.map((i) => (
        <button key={i.id} role="tab" aria-selected={value === i.id} onClick={() => onChange(i.id)} className={cx("flex h-8 items-center gap-2 rounded-lg px-3 text-sm font-medium transition", value === i.id ? "bg-raise text-ink shadow" : "text-muted hover:text-ink")}>
          {i.label}{i.count != null && <span className="num rounded-md bg-line px-1.5 text-[.7rem]">{i.count}</span>}
        </button>
      ))}
    </div>
  );
}

export function DemoNote({ children }: { children: ReactNode }) {
  return <div className="flex items-start gap-2 rounded-xl border border-warn/25 bg-warn/[.06] px-4 py-3 text-sm text-soft"><Icon name="FlaskConical" size={16} className="mt-0.5 shrink-0 text-warn" /><div>{children}</div></div>;
}

export function Locked({ what }: { what: string }) {
  return <Empty icon="Lock" title={tx("مش متاح لصلاحيتك")} text={tx("الجزء ده ({0}) محتاج صلاحية أعلى. كلم طارق لو محتاجه.", [what])} />;
}

/** EN · DE · ع switcher. Changing it reloads the page in the chosen language. */
export function LangSwitch({ className }: { className?: string }) {
  return (
    <div className={cx("flex items-center rounded-lg border border-line bg-panel/70 p-0.5", className)} role="group" aria-label="Language / Sprache / اللغة">
      {LANGS.map((l) => (
        <button key={l.id} onClick={() => setLang(l.id)} title={l.label} aria-pressed={lang === l.id}
          className={cx("num rounded-md px-2 py-1 text-[.7rem] font-bold transition", lang === l.id ? "bg-accent text-[#04202a]" : "text-muted hover:text-ink")}>
          {l.short}
        </button>
      ))}
    </div>
  );
}
