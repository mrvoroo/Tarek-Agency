# 02 — خطة التنفيذ يوم بيوم (15 → 31 ديسمبر 2026)

> الهدف: يوم **31.12.2026** الوكالة شغالة والـ Agents بتسلّم شغل (موقع + حملة) من غير فريلانسرز.
> الواقعية: 16 يوم، مطور واحد (أحمد) + Claude، وفيهم الكريسماس (24–26). يعني **MVP مركّز** والباقي يناير.

## 1. يعني إيه "جاهز" يوم 31 ديسمبر (Definition of Done)

| # | المعيار | إزاي نتأكد |
|---|---|---|
| 1 | السيرفر على Hetzner + Brain + core شغالين، Backups يومية | `/health` + restore تجريبي |
| 2 | Jarvis بيتصل بطارق 8:00 ببريفينج حقيقي من الـ Brain، ويقبل أوامر → Tasks | 3 أيام متتالية من 29–31 |
| 3 | Telegram: أوامر + Approve/Reject شغالين | كل approval اتعمل منه |
| 4 | Inbox Agent بيصنف ويكتب Drafts بالألماني | 20 إيميل تجريبي، دقة ≥ 90% |
| 5 | **Web Builder + QA** سلّموا: موقع الوكالة نفسه (Live) + 2 Demo Landing Pages | Lighthouse ≥ 90، Legal checklist ✅، تعديلات أحمد اليدوية < 30 دقيقة لكل صفحة |
| 6 | **Marketing Agent** سلّم Campaign Package كامل لـ demo واحد (Google Search + Meta) | CSV بيعمل Import في Google Ads Editor بدون أخطاء |
| 7 | Sales Agent: 20 Lead حقيقي + Audit + Score + Audit PDF ألماني | مراجعة طارق |
| 8 | Dress rehearsal: "عميل وهمي" من أول إيميل لحد Preview + Campaign Package | يوم 30 |
| 9 | Skills أحمد (web + ads) متركبة ومتجربة على Demo Brief | قبل/بعد |
| 10 | Runbook: إزاي نشغّل/نوقف/نصلّح، وإيه اللي محتاج موافقة | `docs/runbook.md` |

## 2. اللي **مش** هيخلص قبل 31.12 (ومتأجل لـ يناير)

| البند | السبب | البديل لحد ما يخلص |
|---|---|---|
| رقم تليفون **ألماني** على Twilio | محتاج Regulatory Bundle (عنوان + Gewerbe/هوية) والمراجعة ممكن تاخد أيام–أسابيع | نقدّم يوم 16 · مؤقتًا رقم Twilio غير ألماني أو Verified Caller ID · وTelegram voice كـ fallback |
| Google Ads API (إنشاء حملات Drafts) | Developer Token محتاج Basic Access من Google | Campaign Package + Google Ads Editor CSV (Import يدوي) |
| Meta Marketing API | App Review + Business Verification | Bulk-import sheet + رفع يدوي |
| WhatsApp Business API | Business verification | Telegram + إيميل |
| Lexware Office API | يعتمد على باقة طارق | PDF من قالبنا |
| أول عميل **مدفوع** متسلّم | المبيعات بتاخد وقت + ألمانيا شبه واقفة في الأعياد | الـ Demos تبقى Portfolio وCase Study للبيع في يناير |
| إرسال خطابات ورقية بالـ API (Pingen) | مش أولوية | طارق يطبع/يبعت أول دفعة |
| Inbound calls لـ Jarvis، End-of-day call، Chatbot للعملاء | Phase 2 | Telegram |
| **أي حاجة ضرايب/Gewerbe/قانوني** | مسؤولية طارق | شوف `04-...md` |

## 3. الجدول اليومي

> كل يوم بيخلص بـ: commit + push، وتحديث `docs/progress.md`، ورسالة قصيرة لطارق بالمنجز.
> 🧑‍💻 = أحمد · 🤖 = Claude يبني · 👔 = محتاج طارق

### الأسبوع 1 — الأساس

**الثلاثاء 15.12 — التخطيط (النهارده)** ✅
- تحليل Prosper AI + الخطة القديمة → المعمارية الجديدة → الخطة دي → الريبو.
- 🧑‍💻 أحمد يراجع الخطة ويجاوب على الأسئلة المفتوحة (`04-...md`).

**الأربعاء 16.12 — الحسابات والسيرفر**
- 👔🧑‍💻 فتح الحسابات (قائمة في `04-...md`): Anthropic Console (+ spend limit)، Hetzner، الدومين، Google Workspace، ElevenLabs، Twilio (**تقديم الـ Regulatory Bundle النهارده**)، Telegram Bot (BotFather)، Google Cloud project (Places + PageSpeed API)، **التقديم على Google Ads Developer Token و Meta App** (عشان يكونوا جاهزين يناير).
- 🤖 Scaffold الريبو (pnpm workspace، TS، lint، vitest)، `infra/docker-compose.yml` (postgres + core + caddy)، السيرفر شغال، SSH + firewall + backups.

**الخميس 17.12 — الـ Brain والـ Agent Runner**
- 🤖 Migrations للجداول (قسم 7 في 01)، MCP server `brain.*` (create_task, get_project, save_artifact, request_approval, log)، pg-boss queue.
- 🤖 `runAgent(name, task)` فوق Claude Agent SDK: يحمّل `CLAUDE.md` + Skills، يسجّل `agent_runs` (tokens/cost)، budget لكل run، hook يمنع أي ملف برّه الـ workspace.
- ✅ اختبار: Agent "hello" بيقرا Task ويكتب artifact.

**الجمعة 18.12 — Telegram + Approvals + Jarvis نصّي**
- 🤖 Telegram bot: أوامر (`/brief`, `/tasks`, `/new`)، رسائل approval بأزرار ✅/❌، whitelist لـ IDs طارق وأحمد.
- 🤖 Approval executor: approve → ينفذ الـ action الحقيقي (في الأول: publish preview، save draft).
- 🤖 Briefing generator (Opus 5.5): يقرا الـ Brain ويطلع 1-2-3 بالمصري → يتبعت Telegram كل يوم 8:00.

**السبت 19.12 — Web Builder v0** 🔌 *(أحسن يوم يدّيني فيه أحمد Skills المواقع)*
- 🤖 Brief schema (zod) + Tally form بالألماني + Demo Brief (`fixtures/briefs/zahnarzt-demo.json`).
- 🤖 Pipeline: Readiness Gate → Creative Brief → Sitemap + German copy → Build (Astro+Tailwind) في `workspaces/<slug>`.
- 🔌 تركيب Skills أحمد (`web-design-system`, `web-build`...) — لو لسه موصلتش نشتغل بـ `frontend-design` مؤقتًا.
- ✍️ كتابة `web-legal-de` (Impressum/Datenschutz/Cookie/Fonts محلي/WCAG).

**الأحد 20.12 — Buffer / إكمال Web Builder**
- يوم خفيف: نكمل اللي اتأخر، أول Demo page كاملة على Preview.

### الأسبوع 2 — التسليم يبقى حقيقي

**الاثنين 21.12 — QA & Delivery Agent**
- 🤖 Playwright screenshots (390px / 1440px)، Lighthouse CI، axe-core، link check، فحص طلبات Google Fonts، فحص Impressum/Datenschutz/Cookie.
- 🤖 AI review (Opus 5.5 vision) ضد الـ Brief → `PASS / REVISE / HUMAN_REVIEW`، لوب max 2 جولة، تصعيد لأحمد.
- 🤖 Deliveries (DEL-001…) + Preview deploy على Caddy + لينك في Telegram.

**الثلاثاء 22.12 — End-to-end #1: موقع الوكالة نفسه**
- 🤖 Web Builder يبني موقع الوكالة (Dogfooding) → QA → 👔 طارق يوافق → Production.
- 🧑‍💻 أحمد يقيس: وقت التعديلات اليدوية + تكلفة الـ API للصفحة → نعدّل الـ Skills.
- 👔 طارق يدّي بيانات الـ Impressum الحقيقية (اسم، عنوان، إلخ).

**الأربعاء 23.12 — Jarvis بالصوت**
- 🤖 ElevenLabs Agent: System prompt مصري، قاعدة "كرر الأمر قبل التنفيذ"، server tools → webhooks الـ core (مع توقيع/secret)، dynamic variable `briefing`.
- 🤖 Cron 08:00 → ElevenLabs outbound call عبر Twilio. Fallback: لو ما ردّش → Telegram voice note + نص، ومحاولة تانية بعد 30 دقيقة.
- ✅ اختبار مع طارق: مكالمة حقيقية + أمر → Task اتعمل.

**الخميس 24.12 — Inbox Agent (نص يوم، Heiligabend)**
- 🤖 Gmail API (OAuth)، Haiku للتصنيف → JSON، توجيه للـ Agents، Sonnet يكتب Drafts ألماني في Gmail.
- ✅ 20 إيميل تجريبي.

**الجمعة 25.12 + السبت 26.12 — إجازة (Weihnachten)** 🎄
- مفيش شغل مخطط. لو فيه وقت: Demo page #2 تتبني لوحدها بالنظام (اختبار إنه شغال من غير ما نلمسه).

**الأحد 27.12 — Marketing Agent** 🔌 *(Skills الإعلانات من أحمد)*
- 🔌 تركيب `ads-google-search`, `ads-meta`, `ads-creative`.
- 🤖 Pipeline: Offer research → Angles → Copy (CLAIM→SOURCE) → Creatives (مع AI label) → Campaign Package ألماني.
- 🤖 Exporters: Google Ads Editor CSV + Meta bulk sheet.
- ✍️ `ads-compliance-de`.

**الاثنين 28.12 — Sales Agent (Light)**
- 🤖 نقل منطق `auditor.ts` + `searchPlaces` من Lead Machine لـ `packages/tools` + فحوصات ألمانية.
- 🤖 Score + Audit PDF ألماني ("5 Probleme auf Ihrer Website…") + سكريبت مكالمة + رسالة LinkedIn draft.
- 👔 طارق يختار الـ Niche + المدينة → 20 Lead حقيقي.

**الثلاثاء 29.12 — Client Success + Finance (Light)**
- 🤖 Onboarding: Tally → `client-brief.md` → Readiness Gate → Task لـ QA&Delivery.
- 🤖 قوالب: Welcome, Status update, Change request (ألماني).
- 🤖 Finance: Angebot/Rechnung PDF من الباقات الثابتة، تجميع إيصالات الأدوات. أي حاجة ضريبية → Task لطارق.
- ✅ أول مكالمة Jarvis "حقيقية" (يوم 1 من 3).

**الأربعاء 30.12 — Dress Rehearsal 🎭**
- سيناريو كامل بعميل وهمي: إيميل استفسار → Inbox → Sales (Angebot draft) → 👔 موافقة → Onboarding form → Web Builder → QA → Preview → Marketing Package → Jarvis يقول كل ده في بريفينج الصبح.
- 🤖 مراجعة أمان: secrets في `.env` بس، كل external action ورا approval، rate/budget limits، logs.
- إصلاح الـ bugs.

**الخميس 31.12 — Freeze + Go-Live** 🎆
- ✅ Checklist الـ Definition of Done (قسم 1).
- 🤖 `docs/runbook.md` + `docs/progress.md` + خطة يناير.
- Backup + restore test. Tag `v0.1.0`.

## 4. المخاطر على الجدول

| الخطر | التعامل |
|---|---|
| Skills أحمد تتأخر | نشتغل بـ Skills مؤقتة موجودة (frontend-design / meta-ads-creative) والـ slots جاهزة تتبدل |
| جودة الصفحات أقل من فريلانسر | QA Agent + لوب تعديل + أحمد يراجع أول 5 صفحات بنفسه؛ نقيس "دقايق تعديل يدوي" ونقللها |
| Twilio الألماني يتأخر | Telegram voice + رقم مؤقت |
| تكلفة API أعلى من المتوقع | budget لكل run + تنبيه في Telegram + Sonnet بدل Opus للشغل المتكرر |
| أحمد لوحده والوقت ضيق | الأولويات: P0 = Brain/Telegram/Web Builder/QA/Jarvis، P1 = Inbox/Marketing، P2 = Sales/Finance/CS. لو اتأخرنا، P2 يتنقل يناير |
| الأعياد (24–26، 31) | متحسوبة في الجدول |

## 5. أولويات لو الوقت ضاق

1. **P0:** Brain + core + Telegram approvals · Web Builder · QA&Delivery · Jarvis briefing (Telegram على الأقل)
2. **P1:** Jarvis voice · Inbox · Marketing Package
3. **P2:** Sales · Finance light · Client Success light
