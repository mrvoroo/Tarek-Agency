import { useState } from "react";
import { Card, Icon, PageHeader } from "../components/ui";
import { cx } from "../lib/format";
import { href } from "../lib/router";

// The admin's manual. Screenshots are taken from this console by scripts/guide-shots.mjs (npm run shots).
const STEPS: { title: string; why: string; do: string[]; tip?: string; img: string; link: string; icon: string }[] = [
  { title: "ادخل بحسابك", icon: "LogIn", img: "01-login", link: "dashboard",
    why: "كل واحد ليه حساب وصلاحية. اللي بتشوفه في القائمة على اليمين بيتغير حسب صلاحيتك.",
    do: ["افتح لينك السيستم من الكمبيوتر أو الموبايل.", "اكتب الإيميل والباسورد (في وضع التجربة اختار أي شخص من القايمة).", "لو نسيت الباسورد كلم طارق أو أحمد يعملولك واحد جديد."] },
  { title: "ابدأ يومك من لوحة التحكم", icon: "LayoutDashboard", img: "02-dashboard", link: "dashboard",
    why: "دي أول حاجة تشوفها كل يوم. فيها كل اللي محتاج قرارك، والشغل ماشي فين.",
    do: ["بص على المربعات اللي فوق: كام تاسك مفتوح، كام خلص، كام مستني مراجعة.", "ابدأ بـ «مستني قرارك»: دي الحاجات الواقفة عليك.", "اقرا «المدير بيقول»: ملخص اليوم وأي إيجنت فيه مشكلة."],
    tip: "لو المربع الأحمر «ناقص معلومات» فيه حاجة، ده معناه إن إيجنت وقف عشان مش عايز يألّف معلومة. كمّلها له." },
  { title: "شوف المكتب: كل قسم وإيجنتس", icon: "Building2", img: "03-office", link: "office",
    why: "المبنى ده هو الوكالة. فوق مكتب المدير، وتحته الأقسام بترتيب الشغل لحد التسليم للعميل. كل روبوت = إيجنت، والدايرة المنورة تحت رجله بلونه. لو عايز شكل أبسط، دوس «رؤوس بس».",
    do: ["الشاشة الكبيرة فوق على الشمال بتقولك: كام تاسك النهارده، كام خلص، كام لسه، وآخر تسليمات بين الأقسام.", "الإيجنت اللي شغال قاعد على مكتبه. اللي فاضي بيروح الاستراحة. لما تاسك يخلص، هتشوف خط نور ماشي في الممرات للقسم اللي بعده، والروبوت بيمشي من الممرات مش من الحيطان.", "دوس على أي قسم: الكاميرا تقرّب عليه، وبعدين تفتح صورة القسم من قريب والروبوتات واقفة على مكاتبها وشاشته لايف."],
    tip: "دوس Esc أو «رجوع للمبنى» عشان ترجع للصورة الكاملة." },
  { title: "زووم على قسم", icon: "ZoomIn", img: "04-office-zoom", link: "office/dev",
    why: "جوه القسم تشوف مين شغال على إيه ووصل لكام في المية.",
    do: ["على الشمال: قايمة الإيجنتس والتاسكات بتاعة القسم.", "تحت: القسم اللي قبله واللي بعده في خط الشغل.", "«تاب القسم» يفتحلك لوحة التاسكات كاملة."] },
  { title: "كلّم أي إيجنت وادّيله أمر", icon: "MessageCircle", img: "05-agent-chat", link: "chat",
    why: "تقدر تسأل أي إيجنت «وصلت لإيه؟» أو تقوله يعمل حاجة. أي أمر بيتحول لتاسك متسجل.",
    do: ["دوس على الإيجنت في المكتب أو في أي قايمة.", "اكتب بالعربي العادي، أو دوس على زرار من الأزرار الجاهزة.", "جارفيس (البوت) بيفهم: /brief و /tasks و /approvals و /spend، وأي طلب تاني بيحوله للقسم الصح."],
    tip: "الإيجنت مش هيبعت حاجة لعميل لوحده أبدًا، حتى لو قلتله. لازم تعدي على المراجعة." },
  { title: "اعمل تاسك جديد", icon: "SquarePlus", img: "06-new-task", link: "tasks",
    why: "لما عميل يطلب حاجة، أو عندك فكرة لشغل.",
    do: ["من «كل التاسكات» أو من تاب أي قسم دوس «تاسك جديد».", "اكتب المطلوب ببساطة واختار النوع: Landing Page كاملة، حملة إعلانات، أو تاسك في قسم واحد.", "دوس «ابعت للمدير». المدير يوزعه على الإيجنت الفاضي."] },
  { title: "راجع ووافق قبل ما يروح للعميل", icon: "ShieldCheck", img: "07-review", link: "review",
    why: "دي أهم شاشة للموظفين. أي حاجة رايحة لعميل (إيميل، لينك، حملة، عرض سعر) بتقف هنا.",
    do: ["اختار حاجة من القايمة واقرا ملخص الإيجنت.", "اقرا النص الألماني. لو فيه غلط دوس «عدّل النص».", "علّم على كل نقطة في الـ checklist.", "دوس «راجعته وتمام». لو فيها فلوس أو نشر، طارق هيدي الموافقة الأخيرة ويبعت.", "لو مش مظبوطة: اكتب ملاحظة ودوس «رجّعه بتعديل»، وهترجع للقسم اللي عملها."],
    tip: "مفيش أي حاجة بتتبعت من غير ضغطة بشرية. ده مكتوب في الكود نفسه، مش بس في الشاشة." },
  { title: "الإيميل", icon: "Mail", img: "08-mail", link: "mail",
    why: "كل الإيميلات بتدخل هنا متصنفة: عميل محتمل، عميل، فاتورة، رسمي. الإيميل إيجنت بيكتب ملخص ورد.",
    do: ["افتح الإيميل واقرا الملخص بالعربي.", "لو فيه رد جاهز راجعه، أو دوس «اطلب Draft».", "دوس «ابعت للمراجعة». بعد الموافقة يتبعت من Gmail."],
    tip: "الرسمي (Finanzamt، محاكم) بيروح لطارق مباشرة. ومفيش Cold Email أبدًا (UWG §7)." },
  { title: "المدير: مين شغال كويس ومين مقصّر", icon: "BrainCircuit", img: "09-manager", link: "manager",
    why: "المدير بيراقب كل الإيجنتس طول الوقت. أي إيجنت يفشل أو يتأخر بيتعلّم عليه.",
    do: ["بص على جدول التقييم: الأخضر تمام، الأصفر يتابع، الأحمر مشكلة.", "«اللي المدير علّم عليه» فيها السبب بالتفصيل.", "«ابعت التقرير لطارق» يبعته على Telegram."] },
  { title: "الموظفين والإجازات والرواتب", icon: "Users", img: "10-hr", link: "hr",
    why: "لما يبقى عندنا موظفين، كل بياناتهم هنا.",
    do: ["«موظف جديد»: الاسم والوظيفة والصلاحية على السيستم.", "«الإجازات»: الموظف يطلب، والأدمن أو طارق يوافق، والرصيد يتحدث لوحده.", "«الرواتب» (طارق بس): يدخل الـ Brutto، والمحاسب يطلع القسيمة، ونرفعها PDF."],
    tip: "السيستم مابيحسبش الضرايب ولا التأمينات. دي شغلة المحاسب / DATEV / Lexware." },
  { title: "الصلاحيات", icon: "KeyRound", img: "11-users", link: "users",
    why: "تحدد مين يشوف إيه ومين يوافق على إيه.",
    do: ["المالك = طارق: كل حاجة.", "أدمن: يشغل السيستم يوميًا من غير الرواتب.", "مراجع: يراجع شغل الإيجنتس ويوافق أو يرجّع.", "مطور = أحمد: الإيجنتس والربط التقني.", "مشاهد: يتفرج بس."] },
  { title: "الربط والـ Keys", icon: "PlugZap", img: "12-settings", link: "settings",
    why: "كل حاجة لسه ناقصة (Claude، Telegram، Gmail، Twilio، Google Ads، Meta، Lexware) ليها مكان هنا وبيتقال مين المسؤول عنها.",
    do: ["الأصفر «تجربة» = شغال بس من غير Key حقيقي.", "لما الـ Key ييجي، أحمد يحطه في .env على السيرفر.", "الجزء ده يقلب أخضر ويشتغل حقيقي من غير ما حد يغيّر كود."] },
];

export default function Guide() {
  const [open, setOpen] = useState(0);
  return (
    <>
      <PageHeader title="دليل التشغيل" icon="BookOpenCheck" sub="الخطوات دي بالترتيب. لو مشيت عليها هتعرف تشغّل الوكالة كلها لوحدك. كل خطوة فيها صورة من الشاشة الحقيقية ولينك يوديك عليها." />
      <Card className="mb-5" title="السيستم في 30 ثانية" icon="Sparkles">
        <div className="grid gap-3 text-sm md:grid-cols-5">
          {[["1", "الشغل بيدخل", "إيميل، فورم الموقع، أو أمر منك لجارفيس"], ["2", "المدير يوزعه", "على الإيجنت الصح في القسم الصح"], ["3", "الإيجنتس يشتغلوا", "قسم ورا قسم: تصميم ← برمجة ← جودة"], ["4", "موظف يراجع", "والموافقة الأخيرة عند طارق"], ["5", "يتبعت للعميل", "ومتسجل كل حاجة في الـ Brain"]].map(([n, t, d]) => (
            <div key={n} className="rounded-xl border border-line bg-bg/40 p-3"><span className="num grid size-7 place-items-center rounded-full bg-accent text-sm font-bold text-[#04202a]">{n}</span><div className="mt-2 font-semibold">{t}</div><div className="text-xs text-muted">{d}</div></div>
          ))}
        </div>
      </Card>
      <ol className="space-y-3">
        {STEPS.map((s, i) => (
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
                  <a href={href(s.link)} className="btn btn-primary mt-4">افتح الشاشة دي<Icon name="ArrowLeft" size={15} /></a>
                </div>
                <a href={href(s.link)} className="group block overflow-hidden rounded-xl border border-line bg-bg">
                  <img src={`./guide/${s.img}.webp`} alt={`صورة: ${s.title}`} loading="lazy" className="w-full transition group-hover:scale-[1.01]" onError={(e) => { (e.target as HTMLImageElement).style.display = "none"; }} />
                </a>
              </div>
            )}
          </li>
        ))}
      </ol>
      <Card className="mt-5" title="لو حاجة وقفت" icon="LifeBuoy">
        <ul className="grid gap-3 text-sm md:grid-cols-3">
          <li className="rounded-xl border border-line bg-bg/40 p-3"><b>إيجنت أحمر في المكتب؟</b><p className="mt-1 text-muted">المدير هيعيد التاسك لوحده. لو فضل أحمر، افتح «المدير» وشوف السبب، وابعت لأحمد.</p></li>
          <li className="rounded-xl border border-line bg-bg/40 p-3"><b>تاسك واقف «ناقص معلومات»؟</b><p className="mt-1 text-muted">افتحه من «كل التاسكات» واكتب المعلومة الناقصة ودوس «كمّل».</p></li>
          <li className="rounded-xl border border-line bg-bg/40 p-3"><b>مش لاقي صفحة؟</b><p className="mt-1 text-muted">دوس Ctrl + K واكتب اسمها. لو مش ظاهرة، صلاحيتك مش بتسمح، كلم طارق.</p></li>
        </ul>
      </Card>
    </>
  );
}
