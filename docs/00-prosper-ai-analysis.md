# 00 — تحليل فولدر Prosper AI: إيه اللي يفيدنا وإزاي

> تاريخ: 15 ديسمبر 2026 · كاتبها: Claude مع أحمد (المطور)
> الفولدر: `Tarek/Prosper Ai/` (مش هيترفع على GitHub — شوف آخر الملف)

## الخلاصة في 5 سطور

1. الكورس **مش كود جاهز** للوكالة، هو **منهجية**: كل خدمة بتتحول لملفات (`service-spec.md`، `delivery.md`، `issue-log.csv`) + Prompts لـ Claude Code + **بوابات (Gates)** بحالات واضحة (`READY / BLOCKED / NEEDS INFORMATION / HUMAN DECISION REQUIRED`). ده بالظبط الشكل اللي الـ Agents بتوعنا هتشتغل بيه.
2. الحاجة الوحيدة اللي فيها **كود حقيقي** هي **AI Lead Machine v2.1.0** (Next.js 15 + TypeScript + zod + Vitest). منها نقدر ناخد **منطق** الـ Website Auditor والـ Google Places search والـ Proposal PDF ونحطه في الـ Sales Agent.
3. أقسام **Ad Agency (01)** هي أقرب حاجة لـ "Skills" الإعلانات: Angle → Copy → Creative → Campaign Prep → Analytics → Optimization → Reporting، وكل خطوة بقاعدة "مفيش أرقام مخترعة" و"Preparation ≠ Launch".
4. أقسام **AI Agency (03)** صفحة 14–18 هي هيكل الـ Delivery والـ Onboarding والـ Reporting اللي الـ QA/Delivery Agent هيشغله.
5. الكورس معمول للسوق الأمريكي: أي حاجة فيه عن **Cold Email / Cold DM / Scraping إيميلات** ممنوعة عندنا في ألمانيا (UWG §7) — بنستخدم المنهجية ونغير القناة.

---

## 1. خريطة الفولدر

| القسم | الحجم | فيه إيه | الفايدة لينا |
|---|---|---|---|
| `00 - كل البرومبتات` | 8 ملفات (~900KB) | كل الـ Prompts بتاعة كل قسم في ملف واحد | **مكتبة System Prompts** نختار منها ونترجمها لـ Skills |
| `01 - AI Ad Agency` | 18 درس + Fast Track | نظام وكالة إعلانات كامل | **Marketing Agent** (Agent 4) — أهم قسم بعد 03 |
| `02 - AI Business Brain` | 26 ملف | "عقل" البيزنس (معرفة + قرارات) | فكرة الـ Agency Brain (عندنا Postgres) |
| `03 - AI Agency` | 18 درس + Scale | الوكالة من الـ Niche للـ Launch | **الهيكل الأساسي** لكل الـ Agents |
| `04 - AI Agent Business` | 18 درس | تصميم/بناء/اختبار Agent | **طريقة بناء كل Agent** (Spec → Prototype → Tools → Test) |
| `05 - Content Machine` | 26 ملف | إنتاج محتوى | محتوى الوكالة نفسها + Creatives |
| `06 - E-Commerce` | 26 ملف | — | مش أولوية |
| `07 - AI Lead Machine` | 60 ملف | شرح التطبيق + 18 درس Lead Gen | **Sales Agent** (Agent 2) |
| `08 - 7-Day Challenge` | فيديوهات/صور | — | مش أولوية |
| `09 - Digital Products` | 26 ملف | — | مش أولوية |
| `10 / 11` | Start Here + Guide Vault | أدلة عامة | مرجع |
| `12 - Germany AI Agency Plan` | ملف واحد | **الخطة الأصلية** (Jarvis + 7 Agents + فريلانسرز) | الأساس اللي بنعدل عليه |
| `AI-Lead-Machine-v2.1.0/` | ~18.7 ألف ملف (أغلبها `node_modules` و`.next`) | تطبيق Next.js شغال | **كود نعيد استخدامه** |

---

## 2. الأفكار اللي هناخدها من الكورس (ومين يستخدمها)

### 2.1 من `04 - AI Agent Business` → طريقة بناء كل Agent
كل Agent عندنا هيعدي على نفس الدورة اللي الكورس بيقولها (الدروس 06–09):

```
agent-spec.md  →  prototype  →  integration-plan (tools)  →  testing (UNTESTED = إجابة مقبولة)
```

- **"Human Approval Is a Feature"** (درس 06): الموافقة البشرية جزء من التصميم مش عيب. ده بيتطابق مع قاعدة الخطة الأصلية: أي حاجة رايحة لبرّه = Approval.
- **"Small + Working Beats Big + Fragile"** (درس 07): بالظبط فلسفة الـ MVP بتاعة 16 يوم.
- **Three-Tier Automation** (درس 17، ونفسه في Ad Agency 17):
  - 🟢 Tier 1 — ثابت ومتكرر → أوتوماتيك (تصنيف إيميل، Lighthouse، screenshots)
  - 🟡 Tier 2 — AI + مراجعة بشرية (نص الموقع، الإعلانات، العروض)
  - 🔴 Tier 3 — حكم بشري (السعر، الكلام مع العميل، صرف فلوس، أي حاجة ضرايب)
  - هنكتب الـ Tier جنب كل Action في كل Agent (شوف `01-architecture.md`).

### 2.2 من `03 - AI Agency` صفحة 15 (Delivery System) → QA & Delivery Agent
اللوب ده هيبقى قلب الشغل بعد ما شيلنا الفريلانسرز:

```
CLIENT INPUT → INPUT VALIDATION → DELIVERY JOB (DEL-001) → AI WORKFLOW
→ OUTPUT VALIDATION → HUMAN QA → APPROVAL → CLIENT OUTPUT → FEEDBACK → REVISION → LOG
```

- **Delivery Readiness Gate** قبل ما الـ Web Builder يبدأ (scope + inputs + access + success criteria).
- **Input Validation Gate**: "Do not repair missing factual information by guessing" → الـ Agent يرجّع `NEEDS INFORMATION` بدل ما يخترع.
- **Delivery ID** لكل تسليم + `revision_count` → جدول `deliveries` في الـ Brain.
- **Core Service + Client Configuration**: الخدمة واحدة (Skill)، والفرق بين العملاء في `clients/<slug>/delivery.md` بس. ده بالظبط فصل "Skill عام" عن "Brief العميل".

### 2.3 من `03 - AI Agency` صفحات 14، 16، 17، 18
- **14 Onboarding** → Client Success Agent: checklist الصلاحيات والبيانات.
- **16 Reporting** → تقارير شهرية بالألماني (Agent 4 + 7).
- **17 Retention & Referral** → طلب Review بعد 90 يوم.
- **18 Launch & Operate** → `agency-dashboard.md` + `operating-rhythm.md` + `command-center.md` = ده **الـ Briefing بتاع Jarvis** بشكل تاني. هنبني الـ Briefing من نفس الأقسام: Pipeline / Outreach / Sales / Clients / Delivery / Reporting.

### 2.4 من `01 - AI Ad Agency` → Marketing Agent + Skills الإعلانات
الترتيب ده هيبقى الـ Pipeline بتاع Marketing Agent، وأحمد هيدّينا Skills بتقوّي كل مرحلة:

| درس | المرحلة | قاعدة مهمة من الكورس |
|---|---|---|
| 05 | Competitor Ad Research | (Meta Ad Library، Google Ads Transparency) |
| 06 | Offer Research | "Never invent a better offer" |
| 07 | Ad Angle Generator | |
| 08 | Ad Copy | `CLAIM → SOURCE → SUPPORT → KEEP / REWRITE / REMOVE` |
| 09 | Creative System | "A creative brief is not a finished ad" — كل Creative = `CANDIDATE — UNTESTED` |
| 11 | Campaign Preparation | **"PREPARATION ≠ LAUNCH" / "DO NOT LAUNCH"** |
| 12–13 | Analytics + Optimization | "No real data = no performance numbers" |
| 14 | Client Reporting | "The report doesn't need good news. It needs the truth." |

دي قواعد هنحطها حرفيًا في الـ `CLAUDE.md` بتاع الـ Marketing Agent.

### 2.5 من `00 - كل البرومبتات`
- ملف `03 - وكالة الذكاء الاصطناعي.md` (~210KB) و`07 - ماكينة الليدز.md` (~175KB) فيهم Prompts كاملة بصيغة ROLE / CONTEXT / RULES / OUTPUT FORMAT / UNCERTAINTY HANDLING.
- هنستخدمهم **مرجع** لكتابة الـ Skills، مش هننسخهم في الريبو (حقوق الكورس).

---

## 3. AI Lead Machine v2.1.0 — الكود اللي ممكن نعيد استخدامه

**الـ Stack:** Next.js 15.5 · React 19 · TypeScript 5.9 · zod 4 · Tailwind 4 · Vitest · pdf-lib · cheerio · Node ≥ 22.

| الملف | بيعمل إيه | هنستخدمه إزاي |
|---|---|---|
| `_engine/lib/auditor.ts` | يفحص موقع عميل محتمل: يجيب الصفحة بأمان (حماية SSRF: يمنع IPs داخلية، يثبت الـ DNS، حد أقصى للحجم)، ويطلع Observations | **ننقل المنطق** لأداة `audit_website` في الـ Sales Agent ونزود فحوصات ألمانية: Impressum، Datenschutz، Cookie Banner، Google Fonts خارجي، SSL، PageSpeed |
| `_engine/lib/providers.ts` | `searchPlaces(niche, city)` + `scoreWithTeam` + `writeWithTeam` بـ Claude | أداة `find_leads` (Google Places) + Lead Scoring |
| `_engine/lib/proposal.ts` | يبني Proposal PDF بـ pdf-lib | قالب **Angebot** بالألماني (Sales/Finance) |
| `_engine/lib/schema.ts` | zod schemas للـ Lead/Audit/Stages | نبني عليها جداول `leads` في الـ Brain |
| `Upgrades/01–10` | Prompts لإضافة features (follow-up، call prep، weekly report، onboarding checklist، delivery tracker، referral) | أفكار جاهزة لـ Client Success و Sales |
| `CLAUDE.md` | قواعد: ممنوع إرسال تلقائي/Bulk، ممنوع أرقام مخترعة، ممنوع حفظ محتوى Google listings | **متوافقة مع القانون الألماني** — هناخد نفس القواعد للـ Sales Agent |

⚠️ **ملاحظات:**
- التطبيق "Local workspace" لشخص واحد وبيحفظ في `data/workspace.json` — مش هنشغله زي ما هو؛ هناخد الـ functions ونربطها بالـ Brain (Postgres).
- ده كود من كورس مدفوع: هنعيد كتابة المنطق في الريبو بتاعنا بدل ما ننسخ الملفات حرفيًا (اتأكد من الـ License مع الكورس لو هتنسخ — سؤال مفتوح).
- شرط Google: ما نحفظش محتوى الـ listing (تقييمات/صور)، بس `place_id` والبيانات اللي اتأكدنا منها.

---

## 4. الخطة الأصلية (قسم 12) — إيه اللي فضل وإيه اللي اتغير

| البند | الخطة الأصلية | الخطة الجديدة |
|---|---|---|
| التنفيذ | فريلانسرز من برّه (25–35% من سعر المشروع) | **AI Agents بتنفذ بنفسها** + مراجعة بشرية (أحمد/طارق) |
| Agent 5 | Delivery & Freelancer Manager | **QA & Delivery Manager**: يخطط التسليم، يراجع شغل الـ Web Builder والـ Marketing، ويدير لوب التعديلات |
| Web Builder | يكتب Spec للفريلانسر أو يبني AI-first والفريلانسر يلمّع | **يبني وينشر بنفسه** بالـ Skills اللي أحمد هيدّيها |
| Marketing | Drafts عبر Google/Meta API | **Campaign Package كامل** (نصوص + Creatives + Targeting + ملف Import) — الـ API Live بعد يناير |
| Orchestration | n8n | **Claude Agent SDK + خدمة Node واحدة** (أبسط وأسرع في 16 يوم، والـ Skills شغالة native). n8n اختياري بعدين |
| الضرايب والقانون | جزء كبير من الخطة | **كله مع طارق** — شوف `04-open-questions-and-tarek-handoff.md` |
| الجدول الزمني | 4–5 شهور | **MVP في 16 يوم** (لحد 31.12.2026) والباقي في يناير |

**اللي فضل زي ما هو:** Jarvis على ElevenLabs بالمصري + Briefing 1-2-3 الساعة 8، الـ Agency Brain كمصدر حقيقة واحد، Task Queue، Human-in-the-loop، ممنوع Cold Email، ممنوع تسجيل مكالمات طرف تالت، السيرفر في ألمانيا (Hetzner)، كل حاجة للعميل بالألماني (Sie-Form).

**ميزة جانبية من شيل الفريلانسرز:** مفيش Reverse Charge على فريلانسرز أجانب، مفيش Künstlersozialabgabe عليهم، مفيش SCCs/AVV فرعي مع ناس في دول بدون Adequacy. (التفاصيل الضريبية عند طارق.)

---

## 4.5 تقييم الأجزاء الجاهزة من 10 (قاعدة أحمد: أكتر من 7 = نعتمده ونعدّل عليه)

> تقييم أولي من مراجعة سريعة للكود يوم 15.12. هيتأكد لما ننقل كل جزء.

| الجزء | التقييم | القرار |
|---|---|---|
| `auditor.ts` (فحص موقع بأمان + Observations) | **8/10** | ✅ نعتمده وننقله لـ `packages/tools/audit_website` ونزود الفحوصات الألمانية |
| `providers.ts` → `searchPlaces` / `getPlace` | **7.5/10** | ✅ نعتمده للـ Sales Agent |
| Prompts الكورس للـ Delivery Gates (قسم 03 صفحة 15) | **8/10** | ✅ نحولها لـ Skills: `delivery-readiness-gate` و `qa-website-checklist-de` |
| Prompts الـ Ad Agency (Copy / Creative / Campaign Prep) | **8/10** | ✅ قواعدها تدخل في `CLAUDE.md` بتاع الـ Marketing Agent |
| `Upgrades/` (follow-up، call prep، weekly report، onboarding، delivery tracker) | **7.5/10** | ✅ نستخدمها كـ Prompts للـ Sales و Client Success (من غير إرسال تلقائي) |
| `schema.ts` (zod للـ Leads والمراحل) | **7/10** | ⚠️ مش أكتر من 7: نستلهم منه ونكتب schema الـ Brain بنفسنا |
| `proposal.ts` (PDF بـ pdf-lib) | **6/10** | ❌ نكتب قالب Angebot ألماني جديد (نفس المكتبة) |
| التطبيق كامل زي ما هو (Next.js + `workspace.json` محلي) | **5/10** | ❌ مش هنشغله؛ بنستخدم الـ Brain بتاعنا |

## 5. ليه فولدر Prosper AI مش هيترفع على GitHub

- ~19 ألف ملف أغلبها `node_modules` و`.next` (مولّدة) و2 ملف zip (~15MB).
- محتوى كورس مدفوع — رفعه على ريبو (حتى لو private) مش فكرة كويسة.
- الحل: الفولدر يفضل على جهازك، ومتضاف في `.gitignore`، والريبو فيه **تحليلنا** ليه بس (الملف ده).
