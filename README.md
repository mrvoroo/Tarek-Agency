# Tarek Agency — AI Agency (Germany)

وكالة شخص واحد في ألمانيا (Landing Pages + Digital Marketing) بتشتغل بـ **AI Agents بدل الفريلانسرز**، وعلى راسهم **Jarvis** اللي بيكلّم الأونر كل يوم الساعة 8 الصبح.

**الحالة:** 🟢 السيستم شغال محليًا من غير Keys (15.12.2026) · الهدف: MVP شغال يوم **31.12.2026**

## تشغيل على اللاب

```powershell
npm install
npm test          # 15 test
npm run demo      # brief → بناء موقع → QA → موافقة → preview (من غير أي Keys)
npm run dev       # agency-core على http://localhost:8080/health
npm run console:install && npm run console:dev   # الكونسول (وضع التجربة) على http://localhost:5174
```

أي Key مش موجود في `.env.local` يخلي الجزء ده يشتغل mock. لما الـ Keys تيجي حطها في `.env.local` (أو `.env` على السيرفر) من غير ما تغيّر كود. السيرفر: `infra/bootstrap-hetzner.sh`، وبعدها أي merge على `main` بيتنشر لوحده. التفاصيل: [docs/06-go-live.md](docs/06-go-live.md).

## الخطة

| الملف | فيه إيه |
|---|---|
| [docs/00-prosper-ai-analysis.md](docs/00-prosper-ai-analysis.md) | تحليل كورس Prosper AI والخطة الأصلية: إيه اللي هناخده وإزاي |
| [docs/01-architecture.md](docs/01-architecture.md) | المعمارية، الـ Stack، الـ 8 Agents، أماكن الـ Skills، هيكل الريبو، جداول الـ Brain |
| [docs/02-execution-plan-dec-2026.md](docs/02-execution-plan-dec-2026.md) | الخطة يوم بيوم لحد 31.12 + اللي مش هيخلص |
| [docs/03-costs.md](docs/03-costs.md) | التكاليف الشهرية وتكلفة الـ API لكل تسليم |
| [docs/04-open-questions-and-tarek-handoff.md](docs/04-open-questions-and-tarek-handoff.md) | أسئلة لأحمد + الحسابات + قائمة طارق (ضرايب/قانون) |
| [docs/05-console.md](docs/05-console.md) | الكونسول (نظام تشغيل الوكالة) + المكتب التفاعلي: الشاشات، الصلاحيات، بوابة المراجعة، المراحل |
| [skills/README.md](skills/README.md) | فين وإزاي تتركب الـ Skills (مواقع + إعلانات) |

## الأدوار
- **طارق** (صاحب الوكالة): بيبيع، بيوافق، بيتكلم مع العملاء، ومسؤول عن كل الضرايب والقانون.
- **أحمد** (المطور): بيبني النظام، بيدّي الـ Agents Skills، بيراجع الجودة التقنية.
- **الـ Agents**: Jarvis · Inbox · Sales · Web Builder · Marketing · QA & Delivery · Finance · Client Success.

## قواعد ثابتة
- أي حاجة رايحة لبرّه (عميل، نشر، فلوس) = موافقة بشرية.
- مفيش Cold Email (UWG §7) · مفيش تسجيل مكالمات طرف تالت (§201 StGB).
- الداتا والسيرفر في ألمانيا (DSGVO). كل حاجة للعميل بالألماني (Sie-Form).
- الـ secrets في `.env` على السيرفر بس.
