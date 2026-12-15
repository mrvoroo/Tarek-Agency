import { useState } from "react";
import { Check, CornerUpRight, Send, X } from "lucide-react";
import { useStore, useMe, reviewAction, set, liveHooks, notify } from "../data/store";
import type { ReviewItem } from "../data/types";
import { AgentAvatar, Card, DemoNote, Empty, Icon, PageHeader, ReviewBadge, Tabs } from "../components/ui";
import { ago, cx } from "../lib/format";
import { can } from "../lib/perm";
import { tx } from "../i18n";

const KIND: Record<ReviewItem["kind"], { t: string; i: string }> = {
  email: { t: tx("إيميل"), i: "Mail" }, preview: { t: tx("لينك Preview"), i: "Eye" }, campaign: { t: tx("حملة إعلانات"), i: "Megaphone" }, quote: { t: tx("عرض سعر"), i: "Receipt" }, publish: { t: tx("نشر Production"), i: "Rocket" }, report: { t: tx("تقرير"), i: "FileText" },
};

export default function Review() {
  const s = useStore((x) => x);
  const me = useMe()!;
  const [tab, setTab] = useState<"todo" | "owner" | "done">("todo");
  const initial = window.location.hash.split("?")[1];
  const [sel, setSel] = useState<string | null>(initial ?? s.reviews.find((r) => r.status === "pending")?.id ?? null);
  const list = s.reviews.filter((r) => tab === "todo" ? ["pending", "changes"].includes(r.status) : tab === "owner" ? ["checked", "approved"].includes(r.status) : ["sent", "rejected", "failed"].includes(r.status));
  const r = s.reviews.find((x) => x.id === sel) ?? list[0];
  return (
    <>
      <PageHeader title={tx("المراجعة والموافقات")} icon="ShieldCheck" sub={tx("هنا البوابة اللي قبل العميل. كل حاجة الإيجنتس عملوها ورايحة لبرّه بتقف هنا: المراجع يتأكد منها، وطارق يدي الموافقة الأخيرة على أي حاجة فيها فلوس أو نشر.")} />
      <div className="mb-4 grid gap-3 md:grid-cols-3">
        {[["1", tx("الإيجنت يجهز"), tx("إيميل، لينك Preview، حملة"), "Bot"], ["2", tx("الموظف يراجع"), tx("يمشي على الـ checklist ويوافق أو يرجّعه بتعديل"), "UserCheck"], ["3", s.settings.reviewerCanSend ? tx("الإرسال") : tx("طارق يوافق ويتبعت"), s.settings.reviewerCanSend ? tx("المراجع يقدر يبعت (إلا الفلوس والنشر)") : tx("الموافقة الأخيرة عند طارق دلوقتي"), "Send"]].map(([n, t, d, i]) => (
          <div key={n} className="card-flat flex items-start gap-3 p-4"><span className="num grid size-8 shrink-0 place-items-center rounded-full bg-accent/15 font-bold text-accent">{n}</span><div><div className="flex items-center gap-2 font-semibold"><Icon name={i} size={15} className="text-muted" />{t}</div><div className="mt-0.5 text-xs text-muted">{d}</div></div></div>
        ))}
      </div>
      <div className="mb-4"><Tabs value={tab} onChange={setTab} items={[
        { id: "todo", label: tx("محتاج مراجعة"), count: s.reviews.filter((x) => ["pending", "changes"].includes(x.status)).length },
        { id: "owner", label: tx("مستني الموافقة الأخيرة / الإرسال"), count: s.reviews.filter((x) => ["checked", "approved"].includes(x.status)).length },
        { id: "done", label: tx("خلصت") },
      ]} /></div>
      <div className="grid gap-5 xl:grid-cols-[360px_1fr]">
        <div className="space-y-2">
          {list.map((x) => (
            <button key={x.id} onClick={() => setSel(x.id)} className={cx("card-flat w-full p-3.5 text-start transition", r?.id === x.id ? "border-accent/50 bg-accent/5" : "hover:border-line-2")}>
              <div className="flex items-center justify-between gap-2"><span className="flex items-center gap-1.5 text-xs text-muted"><Icon name={KIND[x.kind].i} size={13} />{KIND[x.kind].t}</span><ReviewBadge status={x.status} /></div>
              <div className="mt-1.5 text-sm font-medium de">{x.title}</div>
              <div className="mt-1 text-xs text-muted de">{x.client} · {ago(x.createdAt)}</div>
            </button>
          ))}
          {!list.length && <div className="card-flat"><Empty icon="PartyPopper" title={tx("مفيش حاجة هنا")} text={tx("كل حاجة اتراجعت.")} /></div>}
        </div>
        {r ? <ReviewDetail r={r} me={me} reviewerCanSend={s.settings.reviewerCanSend} demo={s.mode === "demo"} /> : <div />}
      </div>
    </>
  );
}

function ReviewDetail({ r, me, reviewerCanSend, demo }: { r: ReviewItem; me: NonNullable<ReturnType<typeof useMe>>; reviewerCanSend: boolean; demo: boolean }) {
  const agent = useStore((s) => s.agents.find((a) => a.id === r.preparedBy));
  const users = useStore((s) => s.users);
  const agents = useStore((s) => s.agents);
  const [note, setNote] = useState("");
  const [edit, setEdit] = useState(false);
  const [text, setText] = useState(r.contentDe);
  const canCheck = can(me.role, "review.check");
  const live = useStore((s) => s.mode === "live");
  const isOwner = me.role === "owner";
  const finalOk = isOwner || (reviewerCanSend && !r.needsOwner && canCheck);
  const allChecked = r.checklist.every((c) => c.ok === true);
  const open = ["pending", "changes", "checked", "approved"].includes(r.status);
  const name = (id?: string) => users.find((u) => u.id === id)?.name ?? agents.find((a) => a.id === id)?.name ?? id;
  return (
    <Card title={<span className="de">{r.title}</span>} icon={KIND[r.kind].i} action={<ReviewBadge status={r.status} />}>
      <div className="space-y-5">
        <div className="flex items-start gap-3 rounded-xl bg-raise/50 p-4">
          {agent && <AgentAvatar agent={agent} size={34} />}
          <div className="text-sm"><div className="font-semibold">{agent?.name}{" "}{tx("جهّزه")}</div><p className="mt-1 leading-relaxed text-soft">{r.summaryAr}</p>
            {r.needsOwner && <p className="mt-2 flex items-center gap-1.5 text-xs text-accent"><Icon name="Crown" size={13} />{tx("فيه فلوس أو نشر: الموافقة الأخيرة لازم تكون من طارق.")}</p>}
          </div>
        </div>
        <div>
          <div className="mb-2 flex items-center justify-between"><span className="label">{tx("اللي هيوصل للعميل")}{" "}{r.to && <span className="ltr">→ {r.to}</span>}</span>
            {open && canCheck && <button className="text-xs text-accent hover:underline" onClick={() => {
              if (edit) {
                if (live && liveHooks.edit) void liveHooks.edit(r.id, text).then(() => notify("النص اتحفظ.", "ok")).catch((e: Error) => notify(e.message, "bad"));
                else set((s) => { const x = s.reviews.find((y) => y.id === r.id)!; x.contentDe = text; x.log.push({ at: new Date().toISOString(), by: me.id, text: tx("النص اتعدل") }); });
              }
              setEdit(!edit);
            }}>{edit ? tx("حفظ التعديل") : tx("عدّل النص")}</button>}
          </div>
          {edit ? <textarea className="input de min-h-56" value={text} onChange={(e) => setText(e.target.value)} dir="ltr" /> :
            <pre className="de whitespace-pre-wrap rounded-xl border border-line bg-[#f8fafc] p-5 font-sans text-[.9rem] leading-relaxed text-[#0f172a]">{r.contentDe}</pre>}
        </div>
        {r.checklist.length > 0 && (
          <div>
            <div className="label mb-2">{tx("قبل ما توافق، اتأكد من:")}</div>
            <ul className="space-y-1.5">{r.checklist.map((c, i) => (
              <li key={i}><label className={cx("flex cursor-pointer items-center gap-3 rounded-lg border px-3 py-2.5 text-sm", c.ok ? "border-ok/30 bg-ok/5" : "border-line")}>
                <input type="checkbox" disabled={!open || !canCheck} checked={!!c.ok} onChange={(e) => set((s) => { s.reviews.find((y) => y.id === r.id)!.checklist[i].ok = e.target.checked; })} className="size-4 accent-emerald-400" />{c.label}
              </label></li>))}
            </ul>
          </div>
        )}
        {open && canCheck && (
          <div className="space-y-3 rounded-xl border border-line bg-bg/40 p-4">
            {/\[[^\]\n]{2,80}\]/.test(r.contentDe) && <div className="rounded-lg border border-bad/30 bg-bad/5 px-3 py-2 text-sm text-bad">{tx("النص لسه فيه [خانة فاضية]. عدّلها الأول.")}</div>}
            <input className="input" value={note} onChange={(e) => setNote(e.target.value)} placeholder={tx("ملاحظة (مطلوبة لو هترجّعه أو ترفضه)")} />
            <div className="flex flex-wrap gap-2">
              {(r.status === "pending" || r.status === "changes") && <button className="btn btn-ok" disabled={!allChecked} onClick={() => reviewAction(r.id, "check", me, note)} title={!allChecked ? tx("علّم على كل نقط الـ checklist الأول") : ""}><Check size={16} />{tx("راجعته وتمام")}</button>}
              {finalOk && r.status !== "approved" && <button className="btn btn-primary" disabled={!allChecked || /\[[^\]\n]{2,80}\]/.test(r.contentDe)} onClick={() => reviewAction(r.id, "approve", me, note)}><Icon name="BadgeCheck" size={16} />{tx("موافقة نهائية")}</button>}
              {(r.status === "approved" || (finalOk && r.status === "checked")) && <button className="btn btn-primary" onClick={() => reviewAction(r.id, "send", me)}><Send size={16} className="rotate-180" />{tx("ابعت للعميل")}</button>}
              <button className="btn btn-ghost" disabled={!note.trim()} onClick={() => reviewAction(r.id, "changes", me, note)}><CornerUpRight size={16} />{tx("رجّعه بتعديل")}</button>
              <button className="btn btn-bad" disabled={!note.trim()} onClick={() => reviewAction(r.id, "reject", me, note)}><X size={16} />{tx("رفض")}</button>
            </div>
            {!finalOk && r.status === "checked" && <p className="text-xs text-muted">{tx("اتراجع. دلوقتي مستني موافقة طارق الأخيرة (هتوصله على Telegram كمان).")}</p>}
            {demo && <DemoNote>{tx("في وضع التجربة «ابعت» بيسجل الرسالة في السجل بس. في الحقيقي بيتبعت من Gmail بعد الموافقة، ومفيش إيجنت يقدر يبعت لوحده.")}</DemoNote>}
          </div>
        )}
        <div>
          <div className="label mb-2">{tx("السجل")}</div>
          <ul className="space-y-1 text-xs">{r.log.slice().reverse().map((l, i) => <li key={i} className="flex gap-2"><span className="w-24 shrink-0 text-muted">{ago(l.at)}</span><b className="text-soft">{name(l.by)}</b><span className="text-muted">{l.text}</span></li>)}</ul>
        </div>
      </div>
    </Card>
  );
}
