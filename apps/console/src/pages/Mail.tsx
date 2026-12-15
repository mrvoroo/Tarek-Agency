import { useState } from "react";
import { PenLine } from "lucide-react";
import { useStore, useMe, set, nowIso } from "../data/store";
import type { MailCategory, MailThread } from "../data/types";
import { Card, DemoNote, Drawer, Empty, Icon, PageHeader, Tabs } from "../components/ui";
import { ago, cx, uid } from "../lib/format";
import { can } from "../lib/perm";
import { go } from "../lib/router";

const CAT: Record<MailCategory, { t: string; c: string; i: string }> = {
  lead: { t: "عميل محتمل", c: "#a78bfa", i: "Sparkles" }, client: { t: "عميل", c: "#67e8f9", i: "UserRound" }, invoice: { t: "فاتورة", c: "#fbbf24", i: "Receipt" },
  official: { t: "رسمي", c: "#fb7185", i: "Landmark" }, tools: { t: "أدوات", c: "#94a3b8", i: "Wrench" }, spam: { t: "Spam", c: "#475569", i: "Ban" },
};
const STATUS: Record<MailThread["status"], string> = { new: "جديد", routed: "اتحول", draft_ready: "الرد جاهز", in_review: "في المراجعة", replied: "اترد عليه", archived: "أرشيف" };

export default function Mail() {
  const s = useStore((x) => x);
  const me = useMe()!;
  const [f, setF] = useState<"inbox" | MailCategory | "archived">("inbox");
  const [sel, setSel] = useState<string | null>(s.mails[0]?.id ?? null);
  const [compose, setCompose] = useState(false);
  const list = s.mails.filter((m) => (f === "inbox" ? m.status !== "archived" : f === "archived" ? m.status === "archived" : m.category === f));
  const m = s.mails.find((x) => x.id === sel);
  return (
    <>
      <PageHeader title="بوابة الإيميل" icon="Mail" sub="في ألمانيا كل حاجة بالإيميل. الإيميل إيجنت بيقرا كل رسالة، يكتب ملخص بالعربي، يحولها للقسم الصح، ويجهز رد ألماني. الرد مايتبعتش غير بعد المراجعة."
        actions={can(me.role, "mail.send") && <button className="btn btn-primary" onClick={() => setCompose(true)}><PenLine size={16} />إيميل جديد</button>} />
      <div className="mb-4"><DemoNote>عشان الـ DSGVO: بنحفظ <b>ملخص</b> كل إيميل والبيانات الأساسية بس، مش النص كامل. النص الأصلي بيفضل في Gmail. {s.mode === "demo" && "الإيميلات دي تجريبية لحد ما Gmail يتربط."}</DemoNote></div>
      <div className="mb-4 overflow-x-auto"><Tabs value={f} onChange={setF} items={[
        { id: "inbox", label: "الوارد", count: s.mails.filter((x) => x.unread).length },
        ...(Object.keys(CAT) as MailCategory[]).filter((k) => k !== "spam").map((k) => ({ id: k, label: CAT[k].t })),
        { id: "archived" as const, label: "أرشيف" },
      ]} /></div>
      <div className="grid gap-5 xl:grid-cols-[400px_1fr]">
        <div className="card overflow-hidden">
          <ul className="divide-y divide-line/70">
            {list.map((x) => (
              <li key={x.id}><button onClick={() => { setSel(x.id); set((st) => { st.mails.find((y) => y.id === x.id)!.unread = false; }); }} className={cx("flex w-full items-start gap-3 px-4 py-3.5 text-start transition", sel === x.id ? "bg-accent/5" : "hover:bg-raise/40")}>
                <span className="mt-0.5 grid size-8 shrink-0 place-items-center rounded-lg" style={{ background: CAT[x.category].c + "1a", color: CAT[x.category].c }}><Icon name={CAT[x.category].i} size={15} /></span>
                <span className="min-w-0 flex-1">
                  <span className="flex items-center justify-between gap-2"><span className={cx("truncate text-sm de", x.unread ? "font-bold" : "font-medium text-soft")}>{x.fromName}</span><span className="shrink-0 text-[.7rem] text-muted">{ago(x.receivedAt)}</span></span>
                  <span className="block truncate text-sm de text-soft">{x.subject}</span>
                  <span className="mt-0.5 block truncate text-xs text-muted">{x.summaryAr}</span>
                </span>
                {x.unread && <span className="mt-2 size-2 shrink-0 rounded-full bg-accent" />}
              </button></li>
            ))}
          </ul>
          {!list.length && <Empty icon="Inbox" title="فاضي" />}
        </div>
        {m ? <MailDetail m={m} /> : <div />}
      </div>
      <Compose open={compose} onClose={() => setCompose(false)} />
    </>
  );
}

function MailDetail({ m }: { m: MailThread }) {
  const me = useMe()!;
  const agents = useStore((s) => s.agents);
  const users = useStore((s) => s.users);
  const routed = agents.find((a) => a.id === m.routedTo)?.name ?? users.find((u) => u.id === m.routedTo)?.name;
  const [draft, setDraft] = useState(m.draftDe ?? "");
  const toReview = () => set((s) => {
    const x = s.mails.find((y) => y.id === m.id)!; x.draftDe = draft; x.status = "in_review";
    s.reviews.unshift({ id: uid("R"), taskId: null, kind: "email", title: `Antwort: ${m.subject}`, client: m.client ?? m.fromName, to: m.fromEmail, preparedBy: "inbox", summaryAr: `رد على: ${m.summaryAr}`, contentDe: draft, checklist: [{ label: "الرد على السؤال الحقيقي", ok: null }, { label: "مفيش سعر أو وعد مش متأكدين منه", ok: null }, { label: "Sie-Form ومفيش أخطاء", ok: null }], status: "pending", needsOwner: false, createdAt: nowIso(), log: [{ at: nowIso(), by: me.id, text: "اتبعت للمراجعة من بوابة الإيميل" }] });
  });
  const genDraft = () => setDraft(`Guten Tag,\n\nvielen Dank für Ihre Nachricht zum Thema „${m.subject}". Wir melden uns innerhalb von zwei Werktagen mit einer ausführlichen Antwort.\n\nMit freundlichen Grüßen\nTarek Mahfouz`);
  return (
    <Card title={<span className="de">{m.subject}</span>} icon="MailOpen" action={<span className="chip" style={{ color: CAT[m.category].c, background: CAT[m.category].c + "15" }}>{CAT[m.category].t}</span>}>
      <div className="space-y-5">
        <div className="flex flex-wrap items-center gap-x-6 gap-y-1 text-sm"><span><span className="text-muted">من: </span><span className="de">{m.fromName} &lt;{m.fromEmail}&gt;</span></span><span className="text-muted">{ago(m.receivedAt)}</span><span><span className="text-muted">الحالة: </span>{STATUS[m.status]}</span>{routed && <span><span className="text-muted">اتحول لـ: </span><b>{routed}</b></span>}</div>
        <div className="rounded-xl bg-raise/50 p-4"><div className="label mb-1">الملخص (اللي بنحفظه)</div><p className="text-sm leading-relaxed">{m.summaryAr}</p></div>
        {m.category === "official" ? (
          <div className="rounded-xl border border-bad/30 bg-bad/5 p-4 text-sm"><b className="text-bad">رسمي:</b> الإيجنتس مابيردوش على أي حاجة رسمية (Finanzamt، محاكم، عقود). اتحول لطارق مباشرة كتاسك.</div>
        ) : m.category === "spam" || m.category === "tools" ? null : (
          <div>
            <div className="mb-2 flex items-center justify-between"><span className="label">الرد (ألماني · Sie-Form)</span>{!draft && <button className="text-xs text-accent hover:underline" onClick={genDraft}>اطلب Draft من الإيميل إيجنت</button>}</div>
            <textarea dir="ltr" className="input de min-h-48" value={draft} onChange={(e) => setDraft(e.target.value)} placeholder="الرد هيظهر هنا…" disabled={m.status === "in_review" || m.status === "replied"} />
            <div className="mt-3 flex flex-wrap items-center gap-2">
              {m.status === "in_review" ? <button className="btn btn-ghost" onClick={() => go("review")}>الرد في المراجعة · افتحه</button> : m.status === "replied" ? <span className="chip border-ok/30 bg-ok/10 text-ok">اترد عليه</span> :
                <button className="btn btn-primary" disabled={!draft.trim()} onClick={toReview}>ابعت للمراجعة</button>}
              <span className="text-xs text-muted">مفيش «إرسال» مباشر: أي إيميل لعميل بيعدي على بوابة المراجعة.</span>
            </div>
          </div>
        )}
      </div>
    </Card>
  );
}

function Compose({ open, onClose }: { open: boolean; onClose: () => void }) {
  const me = useMe()!;
  const [to, setTo] = useState(""); const [subject, setSubject] = useState(""); const [body, setBody] = useState("");
  const ok = /.+@.+\..+/.test(to) && subject.trim() && body.trim();
  return (
    <Drawer open={open} onClose={onClose} title="إيميل جديد">
      <div className="space-y-3">
        <label className="block"><span className="label">إلى</span><input dir="ltr" className="input mt-1.5 de" value={to} onChange={(e) => setTo(e.target.value)} placeholder="kunde@example.de" /></label>
        <label className="block"><span className="label">الموضوع</span><input dir="ltr" className="input mt-1.5 de" value={subject} onChange={(e) => setSubject(e.target.value)} /></label>
        <label className="block"><span className="label">النص (ألماني Sie-Form)</span><textarea dir="ltr" className="input mt-1.5 de min-h-56" value={body} onChange={(e) => setBody(e.target.value)} placeholder={"Sehr geehrte Damen und Herren,\n\n…\n\nMit freundlichen Grüßen\nTarek Mahfouz"} /></label>
        <p className="rounded-lg bg-raise/60 p-3 text-xs text-muted">مهم: مفيش Cold Email في ألمانيا (UWG §7). ابعت بس لحد طلب منك أو عميل حالي.</p>
        <button className="btn btn-primary w-full" disabled={!ok} onClick={() => {
          set((s) => { s.reviews.unshift({ id: uid("R"), taskId: null, kind: "email", title: subject, client: to, to, preparedBy: me.id, summaryAr: `إيميل جديد كتبه ${me.name}`, contentDe: body, checklist: [{ label: "المستلم طلب يتواصل معانا أو عميل حالي (UWG §7)", ok: null }, { label: "Sie-Form ومفيش أخطاء", ok: null }], status: "pending", needsOwner: false, createdAt: nowIso(), log: [{ at: nowIso(), by: me.id, text: "اتكتب" }] }); });
          setTo(""); setSubject(""); setBody(""); onClose(); go("review");
        }}>ابعت للمراجعة</button>
      </div>
    </Drawer>
  );
}
