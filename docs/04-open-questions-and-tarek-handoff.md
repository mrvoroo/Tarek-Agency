# 04 — أسئلة مفتوحة لأحمد + قائمة طارق

## ✅ إجابات أحمد (15.12.2026)

| # | الإجابة | اللي هنعمله |
|---|---|---|
| 1 | Skills المواقع على **Next.js + React + Tailwind**، وعايز أكتر من framework، كل واحد لنوع مشروع | `skills/agency-premium-web/references/frameworks.md`: Next.js للـ Landing pages والـ 3D، Astro للمواقع الثابتة الصغيرة، CMS للمواقع اللي العميل بيعدلها، Shopify للمتاجر |
| 2 | Skills هتيجي قريب. وصل منها 2: مواقع + فيديو | اتخصصوا للوكالة: `skills/agency-premium-web` و `skills/agency-pro-video` |
| 3 | Jarvis: Telegram ولا رقم طارق الألماني الحقيقي؟ **هيتقرر بعد ما أحمد يسأل طارق** | نبني Telegram الأول (أرخص)، والمكالمة الصوتية على رقم طارق تتعمل لو وافق |
| 4 | أحمد = التقني بس. الوكالة بتاعة طارق وهو صاحب القرار النهائي | كل الموافقات غير التقنية = طارق |
| 5 | (السؤال ماكانش واضح) — "نفّذ الاقتراح" | الـ Demos: موقع تجريبي لعيادة أسنان + موقع تجريبي لفني سباكة وتدفئة |
| 6 | Hetzner (سيرفرات في ألمانيا) | ✅ |
| 7 | الاسم والدومين بعدين | الموقع شغال باسم مؤقت "Agenturname" لحد ما يتحدد |
| 8 | كود الفولدر: قيّمه من 10، أكتر من 7 اعتمده وعدّل عليه | التقييم في `docs/00` قسم 4.5 |
| 9 | استضافة العملاء بعدين؛ غالبًا سيرفر لكل عميل كبير أو سيرفر كبير مشترك | المواقع تتبني بحيث تنتقل بين أي سيرفر من غير تعديل كود |
| 10 | (مافيش رد) | n8n يتأجل لشهر يناير |

## أ. الأسئلة الأصلية

| # | السؤال | الاقتراح لو مفيش رد |
|---|---|---|
| 1 | Skills المواقع: هتيجي بأي framework؟ (Astro / Next.js / HTML+Tailwind / WordPress / Framer) | **Astro + Tailwind** static |
| 2 | إمتى تقريبًا هتسلّم Skills المواقع؟ والإعلانات؟ | مواقع 19.12 · إعلانات 27.12 |
| 3 | Jarvis بيكلّم مين الصبح؟ طارق بس، ولا انت كمان (بريفينج تقني)؟ | طارق = مكالمة · أحمد = Telegram |
| 4 | مين يوافق على إيه؟ (اقتراحي: المحتوى والعميل والفلوس = طارق، التقني = أحمد) | زي الجدول في 01 |
| 5 | الـ Niche الأولى للـ Demos؟ (Zahnärzte / Handwerker / Physiotherapie / Restaurants) | Zahnarzt + Handwerker |
| 6 | السيرفر: Hetzner جديد ولا عندكم سيرفر؟ ومين يدفع الاشتراكات (حساب طارق ولا أحمد)؟ | Hetzner جديد باسم الوكالة |
| 7 | الدومين واسم الوكالة النهائي؟ | — (محتاجينه يوم 22.12 لموقع الوكالة) |
| 8 | نعيد استخدام كود Lead Machine (كورس مدفوع) ولا نكتب المنطق من الصفر؟ | نكتبه من جديد مستوحى منه |
| 9 | تستضيف مواقع العملاء على السيرفر بتاعنا (Caddy) ولا Cloudflare Pages/Netlify؟ | Previews على السيرفر · Production يتحدد مع طارق |
| 10 | n8n: محتاجه في الـ MVP ولا يناير؟ | يناير لو احتجناه |

## ب. الحسابات اللي هتتفتح يوم 16.12

| الحساب | مين يفتحه | ليه |
|---|---|---|
| Anthropic Console + API key + spend limit | أحمد/طارق | كل الـ Agents |
| Hetzner Cloud | أحمد | السيرفر |
| الدومين | طارق | موقع الوكالة + إيميل |
| Google Workspace | طارق | إيميل الوكالة + Gmail API |
| Google Cloud project (Places API, PageSpeed API) | أحمد | Sales Agent |
| ElevenLabs | أحمد | Jarvis (المشروع متوصل بالفعل بـ ElevenLabs MCP) |
| Twilio + Regulatory Bundle لرقم ألماني | طارق (بيانات الهوية/العنوان) | مكالمة الصبح |
| Telegram Bot (BotFather) | أحمد | Approvals |
| Google Ads Manager (MCC) + طلب Developer Token | طارق | Marketing API (يناير) |
| Meta Business + Developer App | طارق | Marketing API (يناير) |
| Tally | أحمد | Onboarding form |

> ⚠️ الـ API keys تتحط في `.env` على السيرفر بس — **أبدًا** في الريبو أو في الشات.

## ج. قائمة طارق 👔 (ضرايب، قانون، وقرارات بيزنس)

أحمد مش محتاج يفهم أي حاجة هنا. الـ Finance Agent بيوقف ويبعت Task لطارق في أي حاجة من دي. التفاصيل الكاملة في الخطة الأصلية (`Prosper Ai/.../12 - خطة الوكالة في ألمانيا/AI-Agency-Germany-Master-Plan.md`، الأقسام 2، 3، 5).

1. **Steuerberater:** Gewerbe ولا Freiberuf؟ Kleinunternehmer ولا Regelbesteuerung؟ (ملحوظة: بعد شيل الفريلانسرز حجة الـ Reverse Charge بقت أضعف — بس لسه فيه اشتراكات أدوات أجنبية زي Anthropic/ElevenLabs/Twilio).
2. Gewerbeanmeldung + USt-IdNr. لو لازم.
3. Geschäftskonto + برنامج المحاسبة (Lexware Office / sevDesk) — وهل الباقة فيها API؟
4. **Impressum + Datenschutzerklärung + AGB** لموقع الوكالة (محتاجين بيانات الـ Impressum يوم 22.12).
5. AV-Verträge/DPAs مع المزودين: Anthropic، ElevenLabs، Twilio، Hetzner، Google.
6. قالب عقد العميل + AV-Vertrag مع العملاء.
7. Betriebshaftpflicht / Vermögensschadenhaftpflicht.
8. الأسعار والباقات النهائية (Start / Pro / Premium / Care / Marketing) — الـ Agents بتاخدها من جدول ثابت.
9. AI Act: نص الإفصاح إن المحتوى/الصور معمولة بالـ AI (Art. 50) — في الـ AGB وعلى المواقع.
10. هل نقول للعملاء إن التنفيذ بـ AI؟ (اقتراح: آه، كـ Selling point مع "مراجعة بشرية لكل تسليم").
