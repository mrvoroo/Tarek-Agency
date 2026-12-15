import { useState } from "react";
import { Card, Icon, PageHeader } from "../components/ui";
import { cx } from "../lib/format";
import { href } from "../lib/router";
import { tx, lang } from "../i18n";
import { useMe } from "../data/store";
import { seesFinance } from "../data/scope";

// The admin's manual. Screenshots are taken from this console by scripts/guide-shots.mjs (npm run shots).
const STEPS: { title: string; why: string; do: string[]; tip?: string; img: string; link: string; icon: string }[] = [
  { title: tx("ادخل بحسابك"), icon: "LogIn", img: "01-login", link: "dashboard",
    why: tx("كل واحد ليه حساب وصلاحية. اللي بتشوفه في القائمة على اليمين بيتغير حسب صلاحيتك."),
    do: [tx("افتح لينك السيستم من الكمبيوتر أو الموبايل."), tx("اكتب الإيميل والباسورد (في وضع التجربة اختار أي شخص من القايمة)."), tx("لو نسيت الباسورد كلم طارق أو أحمد يعملولك واحد جديد.")] },
  { title: tx("ابدأ يومك من لوحة التحكم"), icon: "LayoutDashboard", img: "02-dashboard", link: "dashboard",
    why: tx("دي أول حاجة تشوفها كل يوم. فيها كل اللي محتاج قرارك، والشغل ماشي فين."),
    do: [tx("بص على المربعات اللي فوق: كام تاسك مفتوح، كام خلص، كام مستني مراجعة."), tx("ابدأ بـ «مستني قرارك»: دي الحاجات الواقفة عليك."), tx("اقرا «المدير بيقول»: ملخص اليوم وأي إيجنت فيه مشكلة.")],
    tip: tx("لو المربع الأحمر «ناقص معلومات» فيه حاجة، ده معناه إن إيجنت وقف عشان مش عايز يألّف معلومة. كمّلها له.") },
  { title: tx("شوف المكتب: كل قسم وإيجنتس"), icon: "Building2", img: "03-office", link: "office",
    why: tx("المبنى ده هو الوكالة. فوق مكتب المدير، وتحته الأقسام بترتيب الشغل لحد التسليم للعميل. كل روبوت = إيجنت، والدايرة المنورة تحت رجله بلونه. لو عايز شكل أبسط، دوس «رؤوس بس»."),
    do: [tx("الشاشة الكبيرة فوق على الشمال بتقولك: كام تاسك النهارده، كام خلص، كام لسه، وآخر تسليمات بين الأقسام."), tx("الإيجنت اللي شغال قاعد على مكتبه. اللي فاضي بيروح الاستراحة. لما تاسك يخلص، هتشوف خط نور ماشي في الممرات للقسم اللي بعده، والروبوت بيمشي من الممرات مش من الحيطان."), tx("دوس على أي قسم: الكاميرا تقرّب عليه، وبعدين تفتح صورة القسم من قريب والروبوتات واقفة على مكاتبها وشاشته لايف.")],
    tip: tx("دوس Esc أو «رجوع للمبنى» عشان ترجع للصورة الكاملة.") },
  { title: tx("زووم على قسم"), icon: "ZoomIn", img: "04-office-zoom", link: "office/dev",
    why: tx("جوه القسم تشوف مين شغال على إيه ووصل لكام في المية."),
    do: [tx("على الشمال: قايمة الإيجنتس والتاسكات بتاعة القسم."), tx("تحت: القسم اللي قبله واللي بعده في خط الشغل."), tx("«تاب القسم» يفتحلك لوحة التاسكات كاملة.")] },
  { title: tx("كلّم أي إيجنت وادّيله أمر"), icon: "MessageCircle", img: "05-agent-chat", link: "chat",
    why: tx("تقدر تسأل أي إيجنت «وصلت لإيه؟» أو تقوله يعمل حاجة. أي أمر بيتحول لتاسك متسجل."),
    do: [tx("دوس على الإيجنت في المكتب أو في أي قايمة."), tx("اكتب بالعربي العادي، أو دوس على زرار من الأزرار الجاهزة."), tx("جارفيس (البوت) بيفهم: /brief و /tasks و /approvals، وأي طلب تاني بيحوله للقسم الصح.")],
    tip: tx("الإيجنت مش هيبعت حاجة لعميل لوحده أبدًا، حتى لو قلتله. لازم تعدي على المراجعة.") },
  { title: tx("اعمل تاسك جديد"), icon: "SquarePlus", img: "06-new-task", link: "tasks",
    why: tx("لما عميل يطلب حاجة، أو عندك فكرة لشغل."),
    do: [tx("من «كل التاسكات» أو من تاب أي قسم دوس «تاسك جديد»."), tx("اكتب المطلوب ببساطة واختار النوع: Landing Page كاملة، حملة إعلانات، أو تاسك في قسم واحد."), tx("دوس «ابعت للمدير». المدير يوزعه على الإيجنت الفاضي.")] },
  { title: tx("راجع ووافق قبل ما يروح للعميل"), icon: "ShieldCheck", img: "07-review", link: "review",
    why: tx("دي أهم شاشة للموظفين. أي حاجة رايحة لعميل (إيميل، لينك، حملة) بتقف هنا."),
    do: [tx("اختار حاجة من القايمة واقرا ملخص الإيجنت."), tx("اقرا النص الألماني. لو فيه غلط دوس «عدّل النص»."), tx("علّم على كل نقطة في الـ checklist."), tx("دوس «راجعته وتمام». لو فيها فلوس أو نشر، طارق هيدي الموافقة الأخيرة ويبعت."), tx("لو مش مظبوطة: اكتب ملاحظة ودوس «رجّعه بتعديل»، وهترجع للقسم اللي عملها.")],
    tip: tx("مفيش أي حاجة بتتبعت من غير ضغطة بشرية. ده مكتوب في الكود نفسه، مش بس في الشاشة.") },
  { title: tx("عاين الموقع ووافق أو اطلب تعديل"), icon: "MonitorPlay", img: "13-previews", link: "previews",
    why: tx("كل موقع الإيجنتس خلصوه بيستناك هنا قبل ما العميل يشوفه."),
    do: [tx("افتح «معاينة المواقع» واختار الموقع."), tx("بص عليه على الكمبيوتر والتابلت والموبايل."), tx("اقرا نتيجة الـ QA. لو فيه ملاحظات علّم إنك شفتها."), tx("دوس «موافقة» أو «طلب تعديل» بملاحظة أو «رفض كلي» بالسبب.")],
    tip: tx("بعد الموافقة، إيميل اللينك بيستنى «ابعت» منك في المراجعة. مفيش حاجة بتتبعت لوحدها.") },
  { title: tx("الإيميل"), icon: "Mail", img: "08-mail", link: "mail",
    why: tx("كل الإيميلات بتدخل هنا متصنفة: عميل محتمل، عميل، فاتورة، رسمي. الإيميل إيجنت بيكتب ملخص ورد."),
    do: [tx("افتح الإيميل واقرا الملخص بالعربي."), tx("لو فيه رد جاهز راجعه، أو دوس «اطلب Draft»."), tx("دوس «ابعت للمراجعة». بعد الموافقة يتبعت من Gmail.")],
    tip: tx("الرسمي (Finanzamt، محاكم) بيروح لطارق مباشرة. ومفيش Cold Email أبدًا (UWG §7).") },
  { title: tx("المدير: مين شغال كويس ومين مقصّر"), icon: "BrainCircuit", img: "09-manager", link: "manager",
    why: tx("المدير بيراقب كل الإيجنتس طول الوقت. أي إيجنت يفشل أو يتأخر بيتعلّم عليه."),
    do: [tx("بص على جدول التقييم: الأخضر تمام، الأصفر يتابع، الأحمر مشكلة."), tx("«اللي المدير علّم عليه» فيها السبب بالتفصيل."), tx("«ابعت التقرير لطارق» يبعته على Telegram.")] },
  { title: tx("الموظفين والإجازات والرواتب"), icon: "Users", img: "10-hr", link: "hr",
    why: tx("لما يبقى عندنا موظفين، كل بياناتهم هنا."),
    do: [tx("«موظف جديد»: الاسم والوظيفة والصلاحية على السيستم."), tx("«الإجازات»: الموظف يطلب، والأدمن أو طارق يوافق، والرصيد يتحدث لوحده."), tx("«الرواتب» (طارق بس): يدخل الـ Brutto، والمحاسب يطلع القسيمة، ونرفعها PDF.")],
    tip: tx("السيستم مابيحسبش الضرايب ولا التأمينات. دي شغلة المحاسب / DATEV / Lexware.") },
  { title: tx("الصلاحيات"), icon: "KeyRound", img: "11-users", link: "users",
    why: tx("تحدد مين يشوف إيه ومين يوافق على إيه."),
    do: [tx("المالك = طارق: كل حاجة."), tx("أدمن: يشغل السيستم يوميًا من غير الرواتب."), tx("مراجع: يراجع شغل الإيجنتس ويوافق أو يرجّع."), tx("مطور = أحمد: الإيجنتس والربط التقني."), tx("مشاهد: يتفرج بس.")] },
  { title: tx("الربط والـ Keys"), icon: "PlugZap", img: "12-settings", link: "settings",
    why: tx("كل حاجة لسه ناقصة (Claude، Telegram، Gmail، Twilio، Google Ads، Meta، Lexware) ليها مكان هنا وبيتقال مين المسؤول عنها."),
    do: [tx("الأصفر «تجربة» = شغال بس من غير Key حقيقي."), tx("لما الـ Key ييجي، أحمد يحطه في .env على السيرفر."), tx("الجزء ده يقلب أخضر ويشتغل حقيقي من غير ما حد يغيّر كود.")] },
];

export default function Guide() {
  const [open, setOpen] = useState(0);
  const fin = seesFinance(useMe()?.role);
  const steps = fin ? STEPS : STEPS.map((x) => x.img !== "10-hr" ? x : { ...x, title: tx("الموظفين والإجازات"), do: x.do.slice(0, 2), tip: tx("الرواتب وأي حاجة مالية لطارق بس.") });
  return (
    <>
      <PageHeader title={tx("دليل التشغيل")} icon="BookOpenCheck" sub={tx("الخطوات دي بالترتيب. لو مشيت عليها هتعرف تشغّل الوكالة كلها لوحدك. كل خطوة فيها صورة من الشاشة الحقيقية ولينك يوديك عليها.")} />
      <Card className="mb-5" title={tx("السيستم في 30 ثانية")} icon="Sparkles">
        <div className="grid gap-3 text-sm md:grid-cols-5">
          {[["1", tx("الشغل بيدخل"), tx("إيميل، فورم الموقع، أو أمر منك لجارفيس")], ["2", tx("المدير يوزعه"), tx("على الإيجنت الصح في القسم الصح")], ["3", tx("الإيجنتس يشتغلوا"), tx("قسم ورا قسم: تصميم ← برمجة ← جودة")], ["4", tx("موظف يراجع"), tx("والموافقة الأخيرة عند طارق")], ["5", tx("يتبعت للعميل"), tx("ومتسجل كل حاجة في الـ Brain")]].map(([n, t, d]) => (
            <div key={n} className="rounded-xl border border-line bg-bg/40 p-3"><span className="num grid size-7 place-items-center rounded-full bg-accent text-sm font-bold text-[#04202a]">{n}</span><div className="mt-2 font-semibold">{t}</div><div className="text-xs text-muted">{d}</div></div>
          ))}
        </div>
      </Card>
      <ol className="space-y-3">
        {steps.map((s, i) => (
          <li key={s.title} className={cx("card overflow-hidden transition", open === i && "border-accent/40")}>
            <button className="flex w-full items-center gap-4 px-5 py-4 text-start" onClick={() => setOpen(open === i ? -1 : i)} aria-expanded={open === i}>
              <span className={cx("num grid size-9 shrink-0 place-items-center rounded-full text-sm font-bold", open === i ? "bg-accent text-[#04202a]" : "bg-raise text-soft")}>{i + 1}</span>
              <Icon name={s.icon} size={18} className="text-muted" />
              <span className="flex-1 font-semibold">{s.title}</span>
              <Icon name="ChevronDown" size={16} className={cx("text-muted transition", open === i && "rotate-180")} />
            </button>
            {open === i && (
              <div className="grid gap-5 border-t border-line/70 p-5 lg:grid-cols-[1fr_1.35fr] fade-in">
                <div>
                  <p className="leading-relaxed text-soft">{s.why}</p>
                  <ol className="mt-4 space-y-2.5">{s.do.map((d, j) => <li key={j} className="flex gap-3 text-sm"><span className="num mt-0.5 grid size-5 shrink-0 place-items-center rounded-full border border-line-2 text-[.7rem] text-muted">{j + 1}</span><span className="leading-relaxed">{d}</span></li>)}</ol>
                  {s.tip && <div className="mt-4 flex gap-2 rounded-xl bg-accent/5 p-3 text-sm text-soft ring-1 ring-accent/20"><Icon name="Lightbulb" size={16} className="mt-0.5 shrink-0 text-accent" />{s.tip}</div>}
                  <a href={href(s.link)} className="btn btn-primary mt-4">{tx("افتح الشاشة دي")}<Icon name="ArrowLeft" size={15} /></a>
                </div>
                <a href={href(s.link)} className="group block overflow-hidden rounded-xl border border-line bg-bg">
                  <img src={`./guide/${lang}/${s.img}.webp`} alt={tx("صورة: {0}", [s.title])} loading="lazy" className="w-full transition group-hover:scale-[1.01]" onError={(e) => { (e.target as HTMLImageElement).style.display = "none"; }} />
                </a>
              </div>
            )}
          </li>
        ))}
      </ol>
      <Card className="mt-5" title={tx("لو حاجة وقفت")} icon="LifeBuoy">
        <ul className="grid gap-3 text-sm md:grid-cols-3">
          <li className="rounded-xl border border-line bg-bg/40 p-3"><b>{tx("إيجنت أحمر في المكتب؟")}</b><p className="mt-1 text-muted">{tx("المدير هيعيد التاسك لوحده. لو فضل أحمر، افتح «المدير» وشوف السبب، وابعت لأحمد.")}</p></li>
          <li className="rounded-xl border border-line bg-bg/40 p-3"><b>{tx("تاسك واقف «ناقص معلومات»؟")}</b><p className="mt-1 text-muted">{tx("افتحه من «كل التاسكات» واكتب المعلومة الناقصة ودوس «كمّل».")}</p></li>
          <li className="rounded-xl border border-line bg-bg/40 p-3"><b>{tx("مش لاقي صفحة؟")}</b><p className="mt-1 text-muted">{tx("دوس Ctrl + K واكتب اسمها. لو مش ظاهرة، صلاحيتك مش بتسمح، كلم طارق.")}</p></li>
        </ul>
      </Card>
    </>
  );
}
