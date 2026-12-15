# 01 — المعمارية: وكالة بـ AI Agents بدون فريلانسرز

> تاريخ: 15 ديسمبر 2026 · حالة: **تخطيط** (مفيش كود اتكتب لسه)

## 1. الفكرة في سطرين

طارق (الأونر) بيعمل 3 حاجات: **يبيع، يوافق، يتكلم مع العميل**. أحمد (المطور) بيبني النظام ويراجع الجودة التقنية ويدّي الـ Agents **Skills**. كل التنفيذ (مواقع + إعلانات) بيعمله Agents، وأي حاجة رايحة لبرّه بتستنى موافقة بشرية.

## 2. الصورة الكبيرة

```
   📞 موبايل طارق ◄──► JARVIS (ElevenLabs Agent, مصري)          Telegram Bot ◄──► طارق + أحمد
                          │ server tools (HTTPS webhooks)              │ أوامر نصية + أزرار Approve/Reject
                          ▼                                            ▼
   ┌─────────────────────────────────────────────────────────────────────────────────┐
   │  agency-core  (Node 22 + TypeScript, Hetzner Germany, Docker)                      │
   │  • Fastify API: /jarvis/*  /telegram/webhook  /forms/*  /health                    │
   │  • Scheduler (cron): 07:30 briefing · 08:00 call · كل 10 دقايق inbox               │
   │  • Job queue (pg-boss على Postgres): task لكل Agent                                │
   │  • Agent Runner: Claude Agent SDK  query({cwd: agents/<name>, skills, mcp})         │
   │  • Approval Gate: أي external action = approval row → تتنفذ بعد الموافقة بس         │
   └───────┬───────────┬───────────┬───────────┬───────────┬───────────┬───────────┬──┘
           ▼           ▼           ▼           ▼           ▼           ▼           ▼
        1 Inbox     2 Sales   3 Web Builder 4 Marketing 5 QA&Delivery 6 Finance 7 Client Success
           │           │           │           │           │           │           │
           └───────────┴───────────┴─────┬─────┴───────────┴───────────┴───────────┘
                                         ▼
                ┌──────────────────────────────────────────────────┐
                │  AGENCY BRAIN — Postgres 16 (+pgvector لاحقًا)     │
                │  clients · leads · projects · deliveries · tasks │
                │  approvals · artifacts · daily_log · agent_runs  │
                └──────────────────────────────────────────────────┘
                                         │
              workspaces/<client-slug>/  (git repo لكل موقع عميل) → Preview (Caddy) → Production
```

### 2.1 ليه Claude Agent SDK ومش n8n (في الـ MVP)

| | Claude Agent SDK + Node service | n8n |
|---|---|---|
| Skills (اللي أحمد هيدّيها) | **Native**: `.claude/skills/<name>/SKILL.md` بتتحمل تلقائي | محتاج نلف عليها بـ prompts |
| بناء موقع فعلي (ملفات، build، tests) | **Built-in**: Read/Write/Edit/Bash + subagents | محتاج Claude Code برّه على أي حال |
| عدد الحاجات اللي نشغلها | خدمة واحدة + Postgres + Caddy | n8n + Postgres + خدمة للـ Agents |
| الوقت المتاح | 16 يوم | |

**القرار:** خدمة واحدة `agency-core`. n8n ممكن نضيفه في يناير لو طارق عايز يشوف/يعدل Workflows بشكل مرئي.

المرجع: [Agent SDK — Skills](https://code.claude.com/docs/en/agent-sdk/skills) — الـ Skills بتتحمل من `.claude/skills/` لما `settingSources` فيها `"project"` و`allowedTools` فيها `"Skill"`.

### 2.2 مبادئ التصميم (من الخطة الأصلية + الكورس)

1. **مصدر حقيقة واحد:** كل Agent يقرا ويكتب في الـ Brain عن طريق أدوات MCP بتاعتنا (`brain.*`)، مش SQL مباشر.
2. **Jarvis ما بينفذش:** بيكتب `task` بس. الـ Agents هي اللي بتنفذ.
3. **Approval Gate إجباري في الكود** (مش بس في الـ prompt): الأدوات اللي بتعمل حاجة برّه (`send_email`, `publish_site`, `send_quote`, `send_letter`) مش موجودة أصلًا عند الـ Agent؛ الموجود `request_approval(action, payload)`. الـ Executor (كود عادي) ينفذ بعد ضغطة Approve.
4. **ممنوع الاختراع:** أي معلومة ناقصة → الحالة `NEEDS_INFORMATION` (قاعدة الكورس صفحة 15).
5. **Three Tiers** لكل Action: 🟢 أوتوماتيك · 🟡 AI + مراجعة · 🔴 قرار بشري.
6. **اللغات:** Jarvis وTelegram مع طارق/أحمد = مصري. أي حاجة للعميل = **ألماني Sie-Form**. الكود والـ Skills = إنجليزي.
7. **DSGVO:** السيرفر والداتا في ألمانيا، ما نحفظش نص الإيميلات كامل (ملخص + metadata)، retention: ملخصات 90 يوم، مفيش تسجيل مكالمات طرف تالت.
8. **كل Run متسجل:** `agent_runs` (agent, task_id, model, tokens, cost, duration, status) — للتكلفة والـ debugging.

---

## 3. الـ Stack

| الطبقة | الاختيار | ملاحظة |
|---|---|---|
| Runtime | **Node 22 + TypeScript** | نفس stack الـ Lead Machine (نعيد استخدام منطقه) |
| Agents | **`@anthropic-ai/claude-agent-sdk`** | Skills + subagents + MCP tools + hooks |
| Models | Sonnet 5.5 (شغل يومي/بناء) · Opus 5.5 (QA review + Jarvis briefing) · Haiku 5.5 (تصنيف إيميل) | `claude-sonnet-5-5` / `claude-opus-5-5` / `claude-haiku-5-5` |
| API/Webhooks | Fastify + zod | |
| Queue | pg-boss (على نفس Postgres) | مفيش Redis |
| DB | Postgres 16 (Docker) | pgvector في يناير لو احتجنا ذاكرة |
| Server | Hetzner Cloud CPX31 (4 vCPU / 8GB) — Nürnberg/Falkenstein | |
| Reverse proxy + Previews | Caddy (HTTPS تلقائي) | `preview.<domain>/<slug>` |
| مواقع العملاء | **Next.js + React + Tailwind** (Skill أحمد) للـ Landing pages، ولكل نوع مشروع framework (شوف `skills/agency-premium-web/references/frameworks.md`) | |
| QA | Playwright (screenshots desktop/mobile) + Lighthouse CI + axe-core | |
| Voice | ElevenLabs Agents + Twilio | Outbound call API بـ `dynamic_variables` |
| Chat/Approvals | Telegram Bot API | مجاني، أزرار inline |
| Email | Google Workspace (Gmail API) | للـ Inbox Agent |
| Forms | Tally (Onboarding brief بالألماني) → webhook | |
| Accounting | Lexware Office (لو الـ API متاح في الباقة) — وإلا PDF من عندنا | قرار طارق |

---

## 4. الـ Agents (8 = Jarvis + 7)

> صيغة كل Agent = فولدر `agents/<name>/` فيه `CLAUDE.md` (الدور والقواعد) + `.claude/skills/` + `agent.config.ts` (الموديل، الأدوات المسموحة، الـ budget).
> 🔌 = مكان Skill هيجي من أحمد · ✍️ = Skill هنكتبها احنا

### 🧠 Agent 0 — Jarvis (Chief of Staff)
- **القناة:** مكالمة ElevenLabs الساعة 8:00 (مصري) + Telegram نص/Voice note كـ fallback.
- **بيعمل:** Briefing 1-2-3 (3 عاجل · 3 أرقام · 3 قرارات) من الـ Brain، يستقبل أوامر، **يكرر الأمر قبل التنفيذ**، يكتب Tasks، يجيب الموافقات.
- **Server tools (webhooks للـ core):** `get_briefing` · `create_task(agent, type, target, details, priority)` · `approve(id)` / `reject(id, reason)` · `query(question)` · `schedule_callback(time)`.
- **أمان:** يقبل أوامر من رقم طارق بس (Caller ID) + PIN صوتي لأي approval فيها فلوس.
- **موديل الـ Briefing:** Opus 5.5 (بيتحسب قبل المكالمة ويتبعت كـ dynamic variable).
- **MVP 31.12:** ✅ Telegram + ✅ مكالمة الصبح. ⏳ Inbound calls و End-of-day في يناير.

### 📧 Agent 1 — Inbox
- يقرا Gmail كل 10 دقايق → Haiku يصنف (`lead / client / invoice / official / tools / spam`) ويطلع JSON (ملخص سطر + المطلوب + أولوية + deadline).
- يوجّه: Lead → Sales · طلب تعديل → Client Success · فاتورة → Finance · رسمي/Finanzamt → **طارق مباشرة**.
- يكتب Draft رد بالألماني في Gmail Drafts (Sonnet) — **ما يبعتش**.
- Skills: ✍️ `inbox-triage-de`، ✍️ `reply-drafts-de`.
- **MVP:** ✅ تصنيف + توجيه + Drafts.

### 🎯 Agent 2 — Sales & Leads
- `find_leads(niche, city)` (Google Places) → `audit_website(url)` (منطق Lead Machine + فحوصات ألمانية) → Score 0–100.
- Outreach **قانوني**: Audit PDF بالألماني للبريد العادي، رسالة LinkedIn يبعتها طارق بإيده، سكريبت مكالمة لطارق. **مفيش Cold Email.**
- Angebot draft من الباقات الثابتة (الأسعار من جدول، مش من الـ LLM).
- Skills: ✍️ `lead-audit-de`، ✍️ `angebot-de`، 🔌 (لو أحمد عنده skill sales/outreach).
- **MVP:** ✅ Leads + Audit + Score + Audit PDF. ⏳ إرسال خطابات بـ API (Pingen) في يناير.

### 🌐 Agent 3 — Web Builder (بدل فريلانسر الويب)
**Pipeline:**
```
Brief (Tally/Telegram) → Readiness Gate → Creative Brief → Sitemap + German Copy
→ Design system (ألوان/خطوط/مكونات) → Build (Astro+Tailwind في workspaces/<slug>)
→ self-check (build يعدي، صور مرخصة/AI-labeled، fonts محلي) → يسلّم لـ QA Agent
```
- بيشتغل كـ Agent SDK session بـ `cwd = workspaces/<slug>` و Bash/Edit/Write مسموحين **جوه الفولدر ده بس** (hook يمنع أي path برّه).
- Subagents: `copywriter-de`, `designer`, `builder`.
- **Skills:**
  - ✅ `agency-premium-web` — (من أحمد، متخصص للوكالة) التصميم + البناء + Templates ألماني/عربي + QA
  - ✅ `agency-pro-video` — (من أحمد، متخصص للوكالة) فيديوهات Hero وإعلانات
  - 🔌 `web-landing-copy` — (من أحمد لو موجود) Copywriting للـ conversion
  - ✍️ `web-legal-de` — Impressum/Datenschutz/Cookie Consent/Google Fonts محلي/WCAG AA
  - ✍️ `web-seo-local-de` — Local SEO + Meta + Schema.org
- **Approval:** نشر Production = 🔴 طارق. Preview لينك للعميل = 🟡 طارق.
- **MVP:** ✅ موقع الوكالة نفسه + 2 Demo Landing Pages متبنيين end-to-end.

### 📈 Agent 4 — Marketing (بدل فريلانسر الإعلانات)
**Pipeline (من Ad Agency 05→14):**
```
Client/Offer research → Competitor ads → Angles → Copy (CLAIM→SOURCE check) → Creatives
→ Campaign Package (structure, keywords, audiences, budget proposal) → QA → Approval → يدوي/Import
```
- **Output في الـ MVP = "Campaign Package"**: ملف Markdown/PDF بالألماني للعميل + **Google Ads Editor CSV** + **Meta bulk-import sheet** + الصور. طارق (أو العميل) يعمل Import بإيده.
- **ليه مش API Live:** Google Ads API محتاج Developer Token بـ Basic Access (مراجعة من Google بتاخد وقت)، Meta Marketing API محتاج App Review. نقدّم عليهم من أول يوم ونفعّلهم في يناير.
- Creatives: ElevenLabs image/video (مع علامة AI — AI Act Art. 50) أو Nano Banana — حسب Skill أحمد.
- **Skills:**
  - 🔌 `ads-google-search` — (من أحمد)
  - 🔌 `ads-meta` — (من أحمد)
  - 🔌 `ads-creative` — (من أحمد)
  - ✍️ `ads-compliance-de` — UWG/Heilmittelwerbegesetz للعيادات/ممنوع claims مش متثبتة
  - ✍️ `ads-reporting-de` — تقرير شهري "the truth, not good news"
- **Approval:** أي صرف/تفعيل حملة = 🔴 طارق + العميل.
- **MVP:** ✅ Campaign Package لـ demo واحد. ⏳ API drafts + Monitoring يومي في يناير.

### ✅ Agent 5 — QA & Delivery Manager (بدل Freelancer Manager)
بقى أهم Agent بعد شيل الفريلانسرز — هو "المراجع" اللي كان الفريلانسر الكويس بيعمله لنفسه.
- **Delivery planning:** يفتح `delivery` (DEL-001…) لكل مشروع، يقسمه Tasks لـ Agent 3/4، يتابع الـ deadlines، يصعّد لـ Jarvis.
- **QA آلي (🟢):** build نجح · Lighthouse ≥ 90 (perf/SEO/a11y/best) · axe بدون critical · روابط سليمة · الفورم بيبعت · Impressum + Datenschutz + Cookie موجودين · مفيش طلبات لـ fonts.googleapis.com · screenshots موبايل/ديسكتوب.
- **QA بالـ AI (🟡):** Opus 5.5 يبص على الـ screenshots + النص الألماني ويقارنهم بالـ Brief (Vision) → `PASS / REVISE(notes) / HUMAN_REVIEW`.
- **لوب التعديل:** max 2 جولات آلي بين QA ↔ Builder، بعدها **يصعّد لأحمد** (مش لوب لا نهائي ولا فلوس محروقة).
- **Margin guard:** يجمع تكلفة الـ API لكل مشروع من `agent_runs` وينبّه لو عدّت حد (مثلًا 30€ للـ Landing Page).
- Skills: ✍️ `qa-website-checklist-de`، ✍️ `qa-ads-checklist`، ✍️ `delivery-readiness-gate`.
- **MVP:** ✅ كامل (هو اللي بيضمن إن الشغل يتسلم من غير فريلانسر).

### 💶 Agent 6 — Finance (Light)
- Angebot → Rechnung draft (Lexware لو الـ API متاح، وإلا PDF من قالبنا)، تذكير دفع كـ Draft، يلقط إيصالات الأدوات من الإيميل ويحطها في فولدر/Lexware.
- **أي حاجة ضرايب (USt، Gewerbe، إقرارات، Kleinunternehmer…) = بيعمل Task لطارق ويوقف.** مفيش منطق ضريبي في الكود.
- **MVP:** ✅ Drafts + تجميع إيصالات. ⏳ Lexware API في يناير (حسب قرار طارق).

### 🤝 Agent 7 — Client Success (Light)
- Onboarding: فورم Tally بالألماني → يولّد `clients/<slug>/client-brief.md` ويفحص الـ Readiness Gate.
- طلبات التعديل: يصنفها (ضمن الباقة/إضافي) ويفتح Task لـ QA&Delivery.
- Status update أسبوعي للعميل كـ Draft.
- **MVP:** ✅ Onboarding form + brief + templates. ⏳ Reviews/Referrals/Chatbot في يناير.

### جدول الموافقات

| Action | Tier | مين يوافق |
|---|---|---|
| تصنيف إيميل، Lighthouse، screenshots، Leads، Audit | 🟢 | — |
| Draft رد، نص موقع، Campaign Package، Audit PDF | 🟡 | طارق (المحتوى) / أحمد (التقني) |
| إرسال أي حاجة لعميل، نشر Production، Angebot/Rechnung، تفعيل إعلان، أي فلوس | 🔴 | **طارق** |
| أي سؤال ضريبي/قانوني | 🔴 | **طارق** (والـ Steuerberater) |

---

## 5. الـ Skills: إزاي أحمد يركّبها

### 5.1 الشكل
كل Skill = فولدر فيه `SKILL.md` (frontmatter: `name`, `description`) + ملفات مساعدة (templates, examples, scripts).

```
skills/
  web-design-system/SKILL.md      ← 🔌 أحمد
  web-build/SKILL.md              ← 🔌 أحمد
  ads-google-search/SKILL.md      ← 🔌 أحمد
  ads-meta/SKILL.md               ← 🔌 أحمد
  ads-creative/SKILL.md           ← 🔌 أحمد
  web-legal-de/SKILL.md           ← ✍️ احنا
  qa-website-checklist-de/...     ← ✍️ احنا
  ...
```

### 5.2 مين ياخد إيه
كل Agent عنده `agents/<name>/skills.json`:
```json
{ "skills": ["web-design-system", "web-build", "web-legal-de", "web-seo-local-de"] }
```
سكريبت `scripts/sync-skills.ts` بينسخ الـ Skills المطلوبة لـ `agents/<name>/.claude/skills/` (نسخ مش symlink عشان Windows). الـ Agent SDK بيحملها تلقائي:

```ts
query({
  prompt,
  options: {
    cwd: "agents/web-builder",          // أو workspace العميل + additionalDirectories
    settingSources: ["project"],        // يحمّل .claude/skills و CLAUDE.md
    allowedTools: ["Skill", "Read", "Write", "Edit", "Bash", "mcp__brain__*"],
    model: "claude-sonnet-5-5",
  },
});
```
> التفاصيل الدقيقة للـ API (أسماء الـ options) هنتأكد منها من الـ docs يوم البناء.

### 5.3 قواعد لما أحمد يسلّم Skill
1. اسم واضح بـ prefix (`web-*`, `ads-*`) و `description` بتقول **إمتى** تتستخدم.
2. لو فيها أسعار أو أرقام ثابتة → تتحط في ملف بيانات مش في الكلام.
3. كل Skill جديدة تتجرب على **Demo Brief ثابت** (`fixtures/briefs/zahnarzt-demo.json`) ونقارن النتيجة قبل/بعد (screenshot + Lighthouse + مراجعة).
4. Skills موجودة عندنا في البيئة ممكن تبقى بداية لحد ما Skills أحمد توصل: `frontend-design`، `3d-website-builder`، `meta-ads-creative`، `design-elevation` — **بس Skills أحمد ليها الأولوية**.

---

## 6. هيكل الريبو (المقترح)

```
Tarek-Agency/
├── README.md
├── CLAUDE.md                     # قواعد Claude Code للمشروع كله
├── docs/                         # الخطة (الملفات دي)
├── apps/
│   └── core/                     # Fastify + scheduler + queue + agent runner + telegram + jarvis webhooks
├── packages/
│   ├── brain/                    # schema + migrations + MCP server (brain.*)
│   ├── tools/                    # audit_website, find_leads, lighthouse, screenshots, pdf
│   └── shared/                   # types, zod schemas, config
├── agents/
│   ├── jarvis/                   # ElevenLabs system prompt + tools JSON + briefing template
│   ├── inbox/        { CLAUDE.md, skills.json, agent.config.ts }
│   ├── sales/
│   ├── web-builder/
│   ├── marketing/
│   ├── qa-delivery/
│   ├── finance/
│   └── client-success/
├── skills/                       # مصدر الـ Skills (أحمد + احنا)
├── templates/                    # قوالب ألماني: Angebot, Impressum checklist, emails
├── fixtures/                     # Demo briefs للاختبار
├── infra/                        # docker-compose.yml, Caddyfile, backup script
├── scripts/                      # sync-skills, seed, deploy
└── workspaces/                   # (gitignored) مشاريع العملاء — كل واحد git repo لوحده
```

`Prosper Ai/` و `Ai Agency/` و `workspaces/` و `.env*` كلهم في `.gitignore`.

---

## 7. جداول الـ Brain (أول نسخة)

| جدول | أهم الأعمدة |
|---|---|
| `clients` | id, slug, name, contact, language, status |
| `leads` | id, place_id, name, website, niche, city, score, audit_json, stage |
| `projects` | id, client_id, type (`landing_page` / `ads`), package, status, budget_eur |
| `deliveries` | id (`DEL-001`), project_id, stage, qa_status, revision_count, preview_url |
| `tasks` | id, owner_agent, type, payload, priority, due, status, created_by |
| `approvals` | id, action, payload, requested_by, approver (`tarek`/`ahmad`), status, decided_at |
| `artifacts` | id, project_id, kind (copy/screenshot/pdf/csv), path, version |
| `agent_runs` | id, agent, task_id, model, input_tokens, output_tokens, cost_usd, status, duration |
| `daily_log` | id, date, agent, summary |
