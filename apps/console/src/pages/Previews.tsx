import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { Ban, BadgeCheck, CornerUpRight, ExternalLink, Monitor, Smartphone, Tablet } from "lucide-react";
import { useStore, useMe, deliveryAction, canDecideDelivery, type DeliveryDecision } from "../data/store";
import { authedSrc } from "../data/api";
import type { Delivery, DeliveryStage, QaCheck } from "../data/types";
import { Card, DemoNote, Empty, Icon, PageHeader, Tabs } from "../components/ui";
import { ago, cx } from "../lib/format";
import { tx } from "../i18n";

const STAGE: Record<DeliveryStage, { t: string; c: string }> = {
  building: { t: tx("بيتبني"), c: "text-sky-300 bg-sky-400/10 border-sky-400/30" },
  qa: { t: tx("في الـ QA"), c: "text-violet-300 bg-violet-400/10 border-violet-400/30" },
  review: { t: tx("مستني قرارك"), c: "text-warn bg-warn/10 border-warn/30" },
  approved: { t: tx("اتوافق عليه"), c: "text-ok bg-ok/10 border-ok/30" },
  rejected: { t: tx("اترفض"), c: "text-bad bg-bad/10 border-bad/30" },
  delivered: { t: tx("اتسلم"), c: "text-accent bg-accent/10 border-accent/30" },
};
const DEVICES = [
  { w: 1280, label: tx("كمبيوتر"), icon: Monitor },
  { w: 768, label: tx("تابلت"), icon: Tablet },
  { w: 360, label: tx("موبايل"), icon: Smartphone },
] as const;

/** The QA robot's check ids, in plain words. The raw technical detail stays visible underneath. */
function checkLabel(c: QaCheck): string {
  const px = /-(\d+)$/.exec(c.id)?.[1];
  const raw = /^(?:page|placeholders)-(.+?)-?$/.exec(c.id)?.[1];
  const page = raw ? raw.charAt(0).toUpperCase() + raw.slice(1) : raw;
  if (c.id.startsWith("overflow-")) return tx("مفيش حاجة خارجة عن الشاشة على عرض {0}px", [px ?? ""]);
  if (c.id.startsWith("tap-")) return tx("الزراير سهل تتداس على عرض {0}px", [px ?? ""]);
  if (c.id.startsWith("placeholders-") && page) {
    const n = /has (\d+)/.exec(c.detail)?.[1];
    return c.ok ? tx("صفحة {0} مفيهاش بيانات ناقصة", [page]) : tx("صفحة {0} لسه فيها {1} خانة ناقصة: محتاجين البيانات الحقيقية من العميل", [page, n ?? "?"]);
  }
  if (c.id.startsWith("page-") && page) return tx("صفحة {0} شغالة", [page]);
  const fixed: Record<string, string> = {
    h1: tx("عنوان رئيسي واحد (H1)"), lang: tx("لغة الصفحة ألماني"), meta: tx("عنوان ووصف لجوجل"), labels: tx("كل خانات الفورم ليها اسم"),
    "legal-links": tx("لينكات Impressum و Datenschutz في آخر الصفحة"), placeholders: tx("الصفحة الرئيسية مفيهاش بيانات ناقصة"),
    "no-tracking-before-consent": tx("مفيش تتبع قبل موافقة الزائر (DSGVO)"), "external-requests": tx("كل الملفات على سيرفرنا"), "console-errors": tx("مفيش أخطاء برمجية في الصفحة"),
  };
  return fixed[c.id] ?? c.id;
}

export default function Previews() {
  const list = useStore((s) => s.deliveries);
  const demo = useStore((s) => s.mode === "demo");
  const [tab, setTab] = useState<"open" | "done">("open");
  const initial = window.location.hash.split("?")[1];
  const [sel, setSel] = useState<string | null>(initial ?? null);
  const open = (d: Delivery) => ["building", "qa", "review"].includes(d.stage);
  const shown = list.filter((d) => (tab === "open" ? open(d) : !open(d)));
  const d = list.find((x) => x.id === sel) ?? shown[0];
  return (
    <>
      <PageHeader title={tx("معاينة المواقع")} icon="MonitorPlay" sub={tx("كل موقع الإيجنتس خلصوه بيظهر هنا قبل ما يروح للعميل. شوفه على الكمبيوتر والتابلت والموبايل، اقرا نتيجة الـ QA، وبعدين اختار: موافقة، طلب تعديل، أو رفض كلي.")} />
      <div className="mb-4"><Tabs value={tab} onChange={setTab} items={[
        { id: "open", label: tx("مستني قرار"), count: list.filter(open).length },
        { id: "done", label: tx("اتقرر") },
      ]} /></div>
      <div className="grid gap-5 xl:grid-cols-[300px_1fr]">
        <div className="space-y-2">
          {shown.map((x) => (
            <button key={x.id} onClick={() => setSel(x.id)} className={cx("card-flat w-full overflow-hidden text-start transition", d?.id === x.id ? "border-accent/50 bg-accent/5" : "hover:border-line-2")}>
              {x.shots[0] && <Shot src={x.shots[0].src} className="h-28 w-full object-cover object-top opacity-90" />}
              <div className="p-3.5">
                <div className="flex items-center justify-between gap-2"><span className="num text-xs text-muted">{x.id}{x.revision ? ` · ${tx("تعديل {0}", [x.revision])}` : ""}</span><StageBadge s={x.stage} /></div>
                <div className="mt-1.5 text-sm font-medium de">{x.client}</div>
                <div className="mt-0.5 text-xs text-muted">{ago(x.updatedAt)}</div>
              </div>
            </button>
          ))}
          {!shown.length && <div className="card-flat"><Empty icon="PartyPopper" title={tx("مفيش مواقع هنا")} text={tab === "open" ? tx("أول ما المبرمج والـ QA يخلصوا موقع، هيظهر هنا.") : tx("لسه مفيش قرارات.")} /></div>}
        </div>
        {d ? <Detail key={d.id} d={d} demo={demo} /> : <div />}
      </div>
    </>
  );
}

function StageBadge({ s }: { s: DeliveryStage }) {
  return <span className={cx("rounded-full border px-2 py-0.5 text-[11px] font-semibold", STAGE[s].c)}>{STAGE[s].t}</span>;
}

/** Screenshot that also works in live mode, where the image needs the session token. */
function Shot({ src, className }: { src: string; className?: string }) {
  const [url, setUrl] = useState<string | null>(src.startsWith("./") ? src : null);
  useEffect(() => {
    if (src.startsWith("./")) { setUrl(src); return; }
    let gone = false, made: string | null = null;
    authedSrc(src).then((u) => { made = u; if (!gone) setUrl(u); }).catch(() => {});
    return () => { gone = true; if (made) URL.revokeObjectURL(made); };
  }, [src]);
  return url ? <img src={url} alt="" loading="lazy" className={className} /> : <div className={cx("animate-pulse bg-raise", className)} />;
}

function Detail({ d, demo }: { d: Delivery; demo: boolean }) {
  const me = useMe()!;
  const users = useStore((s) => s.users);
  const agents = useStore((s) => s.agents);
  const [dev, setDev] = useState<number>(1280);
  const live = !!d.previewUrl && /^https?:\/\//.test(d.previewUrl);
  const [mode, setMode] = useState<"shot" | "live">(d.shots.length ? "shot" : "live");
  const [note, setNote] = useState("");
  const shot = d.shots.find((s) => s.w === dev) ?? d.shots[0];
  const passed = d.checks.filter((c) => c.ok).length;
  const failed = d.checks.filter((c) => !c.ok);
  const decide = d.stage === "review";
  const [seen, setSeen] = useState(false);
  const blocking = failed.some((c) => c.level === "fail");
  const name = (id: string) => users.find((u) => u.id === id)?.name ?? agents.find((a) => a.id === id)?.name ?? id;
  const act = (x: DeliveryDecision) => { deliveryAction(d.id, x, me, note, seen); setNote(""); };
  const domain = live ? d.previewUrl!.replace(/^https?:\/\//, "") : `preview.…/${d.slug}/`;

  return (
    <div className="grid gap-5 2xl:grid-cols-[1fr_380px]">
      <Card pad={false} title={<span className="de">{d.title}</span>} icon="MonitorPlay" action={<StageBadge s={d.stage} />}>
        <div className="flex flex-wrap items-center gap-2 border-b border-line px-4 py-3">
          <div className="flex rounded-xl border border-line bg-bg/40 p-1">
            {DEVICES.map(({ w, label, icon: I }) => (
              <button key={w} onClick={() => setDev(w)} className={cx("flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition", dev === w ? "bg-accent/15 text-accent" : "text-muted hover:text-soft")}><I size={15} />{label}<span className="num text-[10px] opacity-60">{w}</span></button>
            ))}
          </div>
          {live && d.shots.length > 0 && (
            <div className="flex rounded-xl border border-line bg-bg/40 p-1 text-xs">
              <button onClick={() => setMode("shot")} className={cx("rounded-lg px-3 py-1.5", mode === "shot" ? "bg-raise text-soft" : "text-muted")}>{tx("صور الـ QA")}</button>
              <button onClick={() => setMode("live")} className={cx("rounded-lg px-3 py-1.5", mode === "live" ? "bg-raise text-soft" : "text-muted")}>{tx("الموقع نفسه")}</button>
            </div>
          )}
          <div className="ms-auto">
            {live ? <a href={d.previewUrl!} target="_blank" rel="noreferrer" className="btn btn-ghost text-xs"><ExternalLink size={15} />{tx("افتح في تاب جديد")}</a>
              : <span className="text-xs text-muted">{tx("اللينك هيظهر بعد ما أحمد ينشر المعاينة")}</span>}
          </div>
        </div>
        <div className="bg-[radial-gradient(ellipse_at_top,rgba(103,232,249,.06),transparent_60%)] p-4 sm:p-6">
          <div className="mx-auto transition-all duration-500" style={{ maxWidth: dev === 1280 ? "100%" : dev === 768 ? 560 : 300 }}>
            <div className={cx("overflow-hidden border border-line-2 bg-[#0b1220] shadow-2xl shadow-black/40", dev === 360 ? "rounded-[2rem] border-[6px] border-[#1e293b]" : "rounded-xl")}>
              {dev !== 360 && (
                <div className="flex items-center gap-2 border-b border-line bg-raise/70 px-3 py-2">
                  <span className="flex gap-1.5"><i className="size-2.5 rounded-full bg-[#f87171]/70" /><i className="size-2.5 rounded-full bg-[#fbbf24]/70" /><i className="size-2.5 rounded-full bg-[#34d399]/70" /></span>
                  <span className="ltr mx-auto max-w-[70%] truncate rounded-md bg-bg/60 px-3 py-0.5 text-[11px] text-muted"><Icon name="Lock" size={10} className="me-1 inline" />{domain}</span>
                </div>
              )}
              <div className="max-h-[68vh] overflow-y-auto overscroll-contain bg-white">
                {mode === "live" && live ? <LiveFrame url={d.previewUrl!} w={dev} /> : shot ? <Shot src={shot.src} className="block w-full" /> : <Empty icon="ImageOff" title={tx("مفيش صور لسه")} />}
              </div>
            </div>
          </div>
          <p className="mt-3 text-center text-xs text-muted">{mode === "live" && live ? tx("ده الموقع الحقيقي على سيرفر المعاينة (مش متاح لجوجل).") : tx("صور الصفحة كاملة زي ما روبوت الـ QA شافها. اسحب لتحت عشان تشوف الصفحة كلها.")}</p>
        </div>
      </Card>

      <div className="space-y-5">
        <Card title={tx("قرارك")} icon="Gavel">
          {decide ? (
            <div className="space-y-3">
              <textarea className="input min-h-24" value={note} onChange={(e) => setNote(e.target.value)} placeholder={tx("اكتب إيه اللي محتاج يتغير (مطلوب للتعديل أو الرفض)")} />
              {failed.length > 0 && (blocking
                ? <p className="rounded-lg border border-bad/30 bg-bad/10 p-3 text-xs text-bad">{tx("فيه أخطاء QA لازم تتصلح قبل الموافقة. اطلب تعديل.")}</p>
                : <label className="flex cursor-pointer items-start gap-2 rounded-lg border border-warn/30 bg-warn/10 p-3 text-xs text-warn"><input type="checkbox" className="mt-0.5 size-4 accent-amber-400" checked={seen} onChange={(e) => setSeen(e.target.checked)} />{tx("شفت ملاحظات الـ QA ({0}) وموافق إن الموقع يكمل كده", [failed.length])}</label>)}
              <DecisionBtn kind="approve" disabled={!canDecideDelivery(me.role, "approve") || blocking || (failed.length > 0 && !seen)} onClick={() => act("approve")} icon={<BadgeCheck size={17} />} label={tx("موافقة")} hint={tx("الموقع تمام. هيتجهز إيميل باللينك للعميل ويستنى «ابعت» منك في المراجعة.")} />
              <DecisionBtn kind="changes" disabled={!note.trim() || !canDecideDelivery(me.role, "changes")} onClick={() => act("changes")} icon={<CornerUpRight size={17} />} label={tx("طلب تعديل")} hint={tx("يرجع للمبرمج بملاحظتك، وبعدين الـ QA تاني، وبيرجع هنا.")} />
              <DecisionBtn kind="reject" disabled={!note.trim() || !canDecideDelivery(me.role, "reject")} onClick={() => act("reject")} icon={<Ban size={17} />} label={tx("رفض كلي")} hint={tx("الموقع ده مش هيكمل خالص. بيتقفل وبيتسجل السبب.")} />
              {me.role !== "owner" && <p className="flex items-center gap-1.5 text-xs text-muted"><Icon name="Crown" size={13} className="text-accent" />{tx("الموافقة والرفض لطارق بس، لأنها حاجة رايحة للعميل. تقدر تطلب تعديل.")}</p>}
              {demo && <DemoNote>{tx("وضع تجربة: مفيش حاجة بتتبعت لحد. في الحقيقي القرار بيتسجل في الـ Brain.")}</DemoNote>}
            </div>
          ) : (
            <p className="text-sm text-soft">{d.stage === "building" ? tx("المبرمج شغال على التعديل دلوقتي. هيرجع هنا بعد الـ QA.") : tx("اتقرر خلاص. التفاصيل في السجل تحت.")}</p>
          )}
        </Card>

        <Card title={tx("نتيجة الـ QA")} icon="ScanSearch" action={<span className="num text-xs text-muted">{tx("{0} من {1} تمام", [passed, d.checks.length])}</span>}>
          {d.checks.length ? (
            <ul className="space-y-1.5 text-sm">
              {[...failed, ...d.checks.filter((c) => c.ok)].map((c) => (
                <li key={c.id} className={cx("flex items-start gap-2 rounded-lg px-2.5 py-1.5", !c.ok && (c.level === "fail" ? "bg-bad/10" : "bg-warn/10"))}>
                  <Icon name={c.ok ? "CircleCheck" : c.level === "fail" ? "CircleX" : "TriangleAlert"} size={15} className={cx("mt-0.5 shrink-0", c.ok ? "text-ok" : c.level === "fail" ? "text-bad" : "text-warn")} />
                  <span><span className={c.ok ? "text-soft" : "font-medium"}>{checkLabel(c)}</span>{!c.ok && <span dir="ltr" className="mt-0.5 block text-[11px] text-muted">{c.detail}</span>}</span>
                </li>
              ))}
            </ul>
          ) : <p className="text-sm text-muted">{tx("الـ QA لسه ماخلصش.")}</p>}
        </Card>

        <Card title={tx("السجل")} icon="History">
          <ul className="space-y-1.5 text-xs">{d.log.slice().reverse().map((l, i) => <li key={i} className="flex gap-2"><span className="w-20 shrink-0 text-muted">{ago(l.at)}</span><b className="shrink-0 text-soft">{name(l.by)}</b><span className="text-muted">{l.text}</span></li>)}</ul>
          {!d.log.length && <p className="text-xs text-muted">—</p>}
        </Card>
      </div>
    </div>
  );
}

function DecisionBtn({ kind, disabled, onClick, icon, label, hint }: { kind: DeliveryDecision; disabled: boolean; onClick: () => void; icon: React.ReactNode; label: string; hint: string }) {
  const c = kind === "approve" ? "btn-primary" : kind === "changes" ? "btn-ghost" : "btn-bad";
  return (
    <div>
      <button className={cx("btn w-full justify-center", c)} disabled={disabled} onClick={onClick}>{icon}{label}</button>
      <p className="mt-1 px-1 text-[11px] leading-relaxed text-muted">{hint}</p>
    </div>
  );
}

/** The real preview site, rendered at the device width and scaled down to fit. */
function LiveFrame({ url, w }: { url: string; w: number }) {
  const box = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(1);
  useLayoutEffect(() => {
    const el = box.current; if (!el) return;
    const ro = new ResizeObserver(() => setScale(Math.min(1, el.clientWidth / w)));
    ro.observe(el); return () => ro.disconnect();
  }, [w]);
  const h = 2400;
  return (
    <div ref={box} style={{ height: h * scale }} className="relative w-full overflow-hidden">
      <iframe src={url} title="preview" sandbox="allow-scripts allow-same-origin allow-forms" style={{ width: w, height: h, transform: `scale(${scale})`, transformOrigin: "top left" }} className="absolute left-0 top-0 border-0" />
    </div>
  );
}
