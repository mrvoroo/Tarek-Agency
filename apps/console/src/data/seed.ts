import type { Agent, Delivery, Employee, Integration, LeaveRequest, MailThread, Payslip, ReviewItem, State, Task, User, DeptId } from "./types";

// Demo data. Everything here is marked as demo in the UI. Real data comes from the Brain (agency-core) once it is connected.
// No real salaries, prices or client results are invented: those fields stay empty until Tarek enters them.

const now = Date.now();
const ago = (min: number) => new Date(now - min * 60_000).toISOString();
const inH = (h: number) => new Date(now + h * 3_600_000).toISOString();

export const USERS: User[] = [
  { id: "u_tarek", name: "طارق", role: "owner", email: "tarek@agentur.example", title: "صاحب الوكالة", color: "#67e8f9", active: true },
  { id: "u_ahmad", name: "أحمد", role: "developer", email: "ahmad@agentur.example", title: "المطور", color: "#a78bfa", active: true },
  { id: "u_admin", name: "مسؤول النظام (تجريبي)", role: "admin", email: "admin@agentur.example", title: "أدمن", color: "#fbbf24", active: true, demo: true },
  { id: "u_lena", name: "Lena (تجريبي)", role: "reviewer", email: "lena@agentur.example", title: "مراجعة جودة", color: "#34d399", active: true, demo: true },
  { id: "u_view", name: "مشاهد (تجريبي)", role: "viewer", email: "viewer@agentur.example", title: "قراءة بس", color: "#94a3b8", active: false, demo: true },
];

const A = (a: Partial<Agent> & Pick<Agent, "id" | "name" | "codename" | "dept" | "role" | "model" | "color">): Agent => ({
  kind: "agent", status: "idle", currentTaskId: null, seat: 0, score: 90, tasksDone: 0, tasksFailed: 0, costTodayUsd: 0, avgMinutes: 6, skills: [], ...a,
});

export const AGENTS_SEED: Agent[] = [
  A({ id: "manager", name: "المدير", codename: "Brain Manager", dept: "exec", seat: 0, role: "بيوزع التاسكات على كل الإيجنتس، يراقبهم، ويعلّم على اللي بيقصر ويبعت تقرير لطارق", model: "code + claude-opus-5-5", color: "#67e8f9", skills: ["assign", "monitor", "report"], score: 98 }),
  A({ id: "jarvis", name: "جارفيس", codename: "Jarvis", dept: "exec", seat: 1, role: "Chief of Staff: بريفينج 8 الصبح، أوامر صوتية، بيكتب تاسكات", model: "claude-opus-5-5", color: "#38bdf8", skills: ["briefing", "voice"], score: 95 }),
  A({ id: "finance", name: "المالية", codename: "Finance", dept: "exec", seat: 2, role: "فواتير ومصاريف وتذكير بالمدفوعات. الضرايب عند طارق والمحاسب", model: "claude-sonnet-5-5", color: "#22d3ee", skills: ["invoice-draft"], score: 92 }),
  A({ id: "inbox", name: "الإيميل", codename: "Inbox", dept: "sales", seat: 0, role: "بيقرا الإيميل، يصنفه، يكتب ملخص ورد ألماني (Draft بس)", model: "claude-haiku-5-5", color: "#a78bfa", skills: ["inbox-triage-de", "reply-drafts-de"], score: 94 }),
  A({ id: "sales", name: "المبيعات", codename: "Sales & Leads", dept: "sales", seat: 1, role: "Leads + Audit + Score + Angebot draft (الأسعار من الجدول)", model: "claude-sonnet-5-5", color: "#c4b5fd", skills: ["lead-audit-de", "angebot-de"], score: 88 }),
  A({ id: "designer", name: "المصمم", codename: "UI/UX Designer", dept: "uiux", seat: 0, kind: "subagent", role: "Design System، ألوان، خطوط، Wireframes", model: "claude-sonnet-5-5", color: "#f0abfc", skills: ["agency-premium-web"], score: 91 }),
  A({ id: "copywriter", name: "كاتب المحتوى", codename: "Copywriter DE", dept: "uiux", seat: 1, kind: "subagent", role: "نصوص ألماني Sie-Form للموقع والإعلانات", model: "claude-sonnet-5-5", color: "#f5d0fe", skills: ["web-landing-copy"], score: 89 }),
  A({ id: "web-builder", name: "المبرمج", codename: "Web Builder", dept: "dev", seat: 0, role: "بيبني الموقع Next.js + Tailwind ويرفعه Preview", model: "claude-sonnet-5-5", color: "#60a5fa", skills: ["agency-premium-web", "agency-pro-video"], score: 90 }),
  A({ id: "seo-legal", name: "SEO والقانوني", codename: "SEO & Legal DE", dept: "dev", seat: 1, kind: "planned", status: "planned", role: "Impressum، Datenschutz، Cookie، Local SEO", model: "claude-sonnet-5-5", color: "#93c5fd", skills: ["web-legal-de", "web-seo-local-de"], waitingFor: "Skill من أحمد: web-legal-de و web-seo-local-de" }),
  A({ id: "marketing", name: "التسويق", codename: "Marketing", dept: "marketing", seat: 0, role: "Campaign Package + CSV لـ Google Ads و Meta", model: "claude-sonnet-5-5", color: "#fbbf24", skills: ["ads-google-search", "ads-meta"], score: 86 }),
  A({ id: "ads-creative", name: "الكريتيف", codename: "Ads Creative", dept: "marketing", seat: 1, kind: "planned", status: "planned", role: "صور وفيديوهات الإعلانات (مع علامة AI)", model: "claude-sonnet-5-5", color: "#fde68a", skills: ["ads-creative"], waitingFor: "Skill الإعلانات من أحمد" }),
  A({ id: "qa-delivery", name: "الجودة", codename: "QA & Delivery", dept: "qa", seat: 0, role: "Playwright + Lighthouse + axe، ويقرر PASS / REVISE", model: "claude-opus-5-5", color: "#34d399", skills: ["qa-web", "qa-ads"], score: 93 }),
  A({ id: "auditor", name: "الأوديتور", codename: "Auditor", dept: "qa", seat: 1, kind: "subagent", role: "بيراجع الـ claims والقانون الألماني (UWG، DSGVO) قبل الجودة", model: "claude-opus-5-5", color: "#6ee7b7", skills: ["ads-compliance-de"], score: 90 }),
  A({ id: "client-success", name: "خدمة العملاء", codename: "Client Success", dept: "delivery", seat: 0, role: "بيجهز رسالة التسليم، يتابع التعديلات، تقرير شهري", model: "claude-sonnet-5-5", color: "#fb7185", skills: ["ads-reporting-de"], score: 87 }),
];

const T = (t: Partial<Task> & Pick<Task, "id" | "title" | "client" | "kind" | "pipeline">): Task => ({
  dept: t.pipeline[t.step ?? 0], agent: null, stage: "queued", priority: 3, progress: 0, step: 0,
  createdAt: ago(120), updatedAt: ago(5), history: [], createdBy: "manager", ...t,
});

const LP: DeptId[] = ["sales", "uiux", "dev", "qa", "delivery"];
const ADS: DeptId[] = ["sales", "marketing", "qa", "delivery"];

export const TASKS_SEED: Task[] = [
  T({ id: "T-1042", title: "Landing Page: Zahnarztpraxis Muster", client: "Zahnarztpraxis Muster (Demo)", kind: "landing_page", pipeline: LP, step: 2, stage: "running", agent: "web-builder", progress: 45, priority: 2, due: inH(6),
    history: [{ at: ago(180), dept: "sales", agent: "sales", note: "البريف اكتمل وعدى Readiness Gate" }, { at: ago(90), dept: "uiux", agent: "designer", note: "Design system + نصوص ألماني جاهزة" }] }),
  T({ id: "T-1043", title: "Landing Page: Muster Haustechnik", client: "Muster Haustechnik (Demo)", kind: "landing_page", pipeline: LP, step: 1, stage: "running", agent: "designer", progress: 70, priority: 3, due: inH(28),
    history: [{ at: ago(70), dept: "sales", agent: "sales", note: "البريف اكتمل" }] }),
  T({ id: "T-1044", title: "Campaign Package: Google Search (Zahnarzt)", client: "Zahnarztpraxis Muster (Demo)", kind: "ads", pipeline: ADS, step: 1, stage: "running", agent: "marketing", progress: 30, priority: 3,
    history: [{ at: ago(60), dept: "sales", agent: "sales", note: "الهدف: Terminanfragen" }] }),
  T({ id: "T-1045", title: "QA: Landing Page Physio (Demo)", client: "Physio Muster (Demo)", kind: "landing_page", pipeline: LP, step: 3, stage: "running", agent: "qa-delivery", progress: 60, priority: 2,
    history: [{ at: ago(300), dept: "sales", agent: "sales", note: "بريف" }, { at: ago(240), dept: "uiux", agent: "designer", note: "تصميم" }, { at: ago(120), dept: "dev", agent: "web-builder", note: "Build + Preview" }] }),
  T({ id: "T-1046", title: "تصنيف إيميلات الصبح (12)", client: "داخلي", kind: "email", pipeline: ["sales"], step: 0, stage: "running", agent: "inbox", progress: 80, priority: 2 }),
  T({ id: "T-1047", title: "Lead Audit: 5 Physiotherapie-Praxen in Musterstadt", client: "Leads", kind: "lead", pipeline: ["sales"], step: 0, stage: "queued", priority: 4 }),
  T({ id: "T-1048", title: "Rechnung DEL-007 vorbereiten", client: "Muster Haustechnik (Demo)", kind: "finance", pipeline: ["exec", "delivery"], step: 0, stage: "needs_info", agent: "finance", priority: 3, needs: "رقم الضريبة (Steuernummer) وبيانات البنك في الـ Impressum. طارق لازم يدخلها." }),
  T({ id: "T-1049", title: "رسالة تسليم: Physio Muster Preview", client: "Physio Muster (Demo)", kind: "landing_page", pipeline: ["delivery"], step: 0, stage: "review", agent: "client-success", progress: 100, priority: 2 }),
  T({ id: "T-1050", title: "تقرير أداء الإيجنتس الأسبوعي", client: "داخلي", kind: "report", pipeline: ["exec"], step: 0, stage: "queued", priority: 5 }),
  T({ id: "T-1040", title: "Landing Page: Café Muster", client: "Café Muster (Demo)", kind: "landing_page", pipeline: LP, step: 4, stage: "done", agent: "client-success", progress: 100, priority: 3, createdAt: ago(600), updatedAt: ago(200) }),
  T({ id: "T-1041", title: "رد على طلب تعديل: Kontaktformular", client: "Café Muster (Demo)", kind: "email", pipeline: ["sales", "delivery"], step: 1, stage: "done", agent: "client-success", progress: 100, priority: 3, createdAt: ago(400), updatedAt: ago(150) }),
];

export const REVIEWS_SEED: ReviewItem[] = [
  {
    id: "R-201", taskId: "T-1049", kind: "preview", title: "Preview-Link an Physio Muster schicken", client: "Physio Muster (Demo)", to: "praxis@physio-muster.example", preparedBy: "client-success",
    summaryAr: "خدمة العملاء جهزت إيميل فيه لينك الـ Preview للعميل. الجودة قالت PASS. راجع النص واللينك قبل ما يتبعت.",
    contentDe: "Sehr geehrte Frau Muster,\n\nIhre neue Website ist als Vorschau fertig. Sie können sie hier ansehen:\nhttps://preview.agentur.example/physio-muster\n\nBitte prüfen Sie Texte, Öffnungszeiten und Kontaktdaten. Änderungswünsche können Sie einfach auf diese E-Mail antworten.\n\nMit freundlichen Grüßen\nTarek Mahfouz",
    checklist: [{ label: "النص ألماني Sie-Form ومفيهوش أخطاء", ok: null }, { label: "اللينك شغال على الموبايل والكمبيوتر", ok: null }, { label: "مفيش أرقام أو وعود مش متأكدين منها", ok: null }, { label: "الـ Impressum والـ Datenschutz موجودين", ok: null }],
    status: "pending", needsOwner: false, createdAt: ago(25), log: [{ at: ago(25), by: "client-success", text: "اتجهز للمراجعة" }], link: "#/office",
  },
  {
    id: "R-202", taskId: null, mailId: "M-1", kind: "email", title: "Antwort: Anfrage Website-Relaunch", client: "Bäckerei Muster (Demo)", to: "info@baeckerei-muster.example", preparedBy: "inbox",
    summaryAr: "عميل محتمل سأل عن تجديد موقعه. الإيميل إيجنت كتب رد بيطلب معاد مكالمة قصيرة. مفيش أسعار في الرد.",
    contentDe: "Guten Tag Herr Muster,\n\nvielen Dank für Ihre Anfrage zum Relaunch Ihrer Website. Damit wir Ihnen ein passendes Angebot machen können, schlagen wir ein kurzes Telefonat von 15 Minuten vor.\n\nWann passt es Ihnen in dieser Woche?\n\nMit freundlichen Grüßen\nTarek Mahfouz",
    checklist: [{ label: "الرد على السؤال الحقيقي للعميل", ok: null }, { label: "مفيش سعر أو وعد", ok: null }, { label: "Sie-Form", ok: null }],
    status: "pending", needsOwner: false, createdAt: ago(48), log: [{ at: ago(48), by: "inbox", text: "Draft اتكتب" }],
  },
  {
    id: "R-203", taskId: null, kind: "quote", title: "Angebot: Landing Page Paket (Muster Haustechnik)", client: "Muster Haustechnik (Demo)", to: "info@haustechnik-muster.example", preparedBy: "sales",
    summaryAr: "عرض سعر. فيه فلوس فـ لازم طارق يوافق في الآخر حتى لو الموظف راجعه. السعر بيتسحب من جدول الباقات، مش من الـ AI.",
    contentDe: "Angebot Nr. A-2026-014\n\nLeistung: Landing Page (Paket laut Preisliste)\nPreis: [aus Preisliste — von Tarek festzulegen]\nLieferzeit: 7 Werktage nach vollständigem Briefing\n\nMit freundlichen Grüßen\nTarek Mahfouz",
    checklist: [{ label: "السعر من جدول الباقات", ok: null }, { label: "بيانات العميل صح", ok: null }, { label: "شروط الدفع واضحة", ok: null }],
    status: "pending", needsOwner: true, createdAt: ago(80), log: [{ at: ago(80), by: "sales", text: "Draft اتعمل" }],
  },
  {
    id: "R-199", taskId: "T-1040", kind: "publish", title: "Café Muster: Production live schalten", client: "Café Muster (Demo)", preparedBy: "qa-delivery",
    summaryAr: "اتنشر بعد موافقة طارق.", contentDe: "Deployment cafe-muster → Production", checklist: [], status: "sent", needsOwner: true, checkedBy: "u_lena", decidedBy: "u_tarek", createdAt: ago(300),
    log: [{ at: ago(300), by: "qa-delivery", text: "QA PASS" }, { at: ago(260), by: "u_lena", text: "اتراجع" }, { at: ago(240), by: "u_tarek", text: "اتوافق واتنشر" }],
  },
];

export const MAILS_SEED: MailThread[] = [
  { id: "M-1", fromName: "Bäckerei Muster", fromEmail: "info@baeckerei-muster.example", subject: "Anfrage Website-Relaunch", summaryAr: "عايز يجدد موقعه ويسأل عن المدة والتكلفة. محتاج رد خلال يومين.", category: "lead", receivedAt: ago(52), status: "in_review", routedTo: "sales", draftDe: REVIEWS_SEED[1].contentDe, unread: true, priority: 1, client: "Bäckerei Muster (Demo)" },
  { id: "M-2", fromName: "Physio Muster", fromEmail: "praxis@physio-muster.example", subject: "Öffnungszeiten ändern", summaryAr: "العميل عايز يغير مواعيد الجمعة على الموقع. تعديل صغير.", category: "client", receivedAt: ago(95), status: "routed", routedTo: "client-success", unread: true, priority: 2, client: "Physio Muster (Demo)" },
  { id: "M-3", fromName: "Finanzamt Musterstadt", fromEmail: "poststelle@finanzamt.example", subject: "Umsatzsteuer-Voranmeldung", summaryAr: "جواب رسمي من مكتب الضرايب. اتحول لطارق مباشرة. مفيش Agent بيرد على حاجة رسمية.", category: "official", receivedAt: ago(140), status: "routed", routedTo: "u_tarek", unread: true, priority: 1 },
  { id: "M-4", fromName: "Hetzner Online", fromEmail: "billing@hetzner.example", subject: "Rechnung Dezember", summaryAr: "فاتورة السيرفر. اتسجلت في المالية.", category: "invoice", receivedAt: ago(300), status: "routed", routedTo: "finance", unread: false, priority: 3 },
  { id: "M-5", fromName: "Vercel", fromEmail: "notifications@vercel.example", subject: "Preview deployment ready", summaryAr: "إشعار تقني. اتأرشف تلقائي.", category: "tools", receivedAt: ago(320), status: "archived", unread: false, priority: 3 },
  { id: "M-6", fromName: "SEO Ranking Pro", fromEmail: "offer@seo-spam.example", subject: "Platz 1 bei Google garantiert!!!", summaryAr: "Spam.", category: "spam", receivedAt: ago(400), status: "archived", unread: false, priority: 3 },
];

export const EMPLOYEES_SEED: Employee[] = [
  { id: "E-1", name: "طارق محفوظ", title: "Inhaber", dept: "management", type: "Inhaber", start: "", email: "tarek@agentur.example", userId: "u_tarek", grossMonthly: null, vacationDays: 0, vacationUsed: 0, status: "active" },
  { id: "E-2", name: "أحمد", title: "Entwickler", dept: "dev", type: "Freelancer", start: "", email: "ahmad@agentur.example", userId: "u_ahmad", grossMonthly: null, vacationDays: 0, vacationUsed: 0, status: "active" },
  { id: "E-3", name: "Lena Beispiel (تجريبي)", title: "Qualitätsprüferin", dept: "qa", type: "Teilzeit", start: "2027-02-01", email: "lena@agentur.example", userId: "u_lena", grossMonthly: null, vacationDays: 24, vacationUsed: 3, status: "onboarding", demo: true },
  { id: "E-4", name: "مكان فاضي: مراجع محتوى", title: "Content-Reviewer (Werkstudent)", dept: "uiux", type: "Werkstudent", start: "2027-03-01", email: "", grossMonthly: null, vacationDays: 20, vacationUsed: 0, status: "open_position", demo: true },
];

export const LEAVES_SEED: LeaveRequest[] = [
  { id: "L-1", employeeId: "E-3", from: "2027-02-20", to: "2027-02-24", days: 3, type: "Urlaub", status: "pending", note: "إجازة عائلية (تجريبي)" },
  { id: "L-2", employeeId: "E-3", from: "2027-02-10", to: "2027-02-10", days: 1, type: "Homeoffice", status: "approved", decidedBy: "u_tarek" },
];

export const PAYSLIPS_SEED: Payslip[] = [
  { id: "P-1", employeeId: "E-3", month: "2027-02", gross: null, net: null, status: "waiting_accountant" },
];

export const INTEGRATIONS: Integration[] = [
  { id: "claude", name: "Claude API", what: "الإيجنتس تشتغل بجد بدل وضع التجربة", env: ["ANTHROPIC_API_KEY"], status: "mock", owner: "ahmad", phase: 1 },
  { id: "telegram", name: "Telegram Bot", what: "جارفيس يبعت البريفينج وأزرار الموافقة على موبايل طارق", env: ["TELEGRAM_BOT_TOKEN", "TELEGRAM_CHAT_TAREK", "TELEGRAM_CHAT_AHMAD"], status: "mock", owner: "tarek", phase: 1 },
  { id: "elevenlabs", name: "ElevenLabs (صوت جارفيس)", what: "Voice note ومكالمة 8 الصبح بالمصري", env: ["ELEVENLABS_API_KEY", "ELEVENLABS_VOICE_ID"], status: "mock", owner: "tarek", phase: 1 },
  { id: "gmail", name: "Google Workspace (Gmail)", what: "بوابة الإيميل الحقيقية: قراءة + Drafts + إرسال بعد الموافقة", env: ["GOOGLE_CLIENT_ID", "GOOGLE_CLIENT_SECRET", "GMAIL_REFRESH_TOKEN"], status: "waiting", owner: "tarek", phase: 2 },
  { id: "twilio", name: "Twilio (رقم ألماني)", what: "جارفيس يتصل بطارق على رقمه", env: ["TWILIO_ACCOUNT_SID", "TWILIO_AUTH_TOKEN"], status: "waiting", owner: "tarek", phase: 2 },
  { id: "gads", name: "Google Ads API", what: "حملات Draft مباشرة بدل CSV (محتاج Developer Token)", env: ["GOOGLE_ADS_DEVELOPER_TOKEN"], status: "planned", owner: "tarek", phase: 3 },
  { id: "meta", name: "Meta Marketing API", what: "حملات Meta Draft (محتاج App Review)", env: ["META_APP_ID", "META_ACCESS_TOKEN"], status: "planned", owner: "tarek", phase: 3 },
  { id: "lexware", name: "Lexware Office / DATEV", what: "الفواتير والـ Lohnabrechnung من المحاسب. الحساب مش في الكود", env: ["LEXWARE_API_KEY"], status: "planned", owner: "tarek", phase: 3 },
  { id: "hetzner", name: "سيرفر Hetzner (ألمانيا)", what: "الكونسول + الـ Brain + الـ Previews على سيرفر واحد", env: ["DATABASE_URL", "PUBLIC_BASE_URL"], status: "waiting", owner: "ahmad", phase: 1 },
  { id: "skills", name: "Skills أحمد الجاية", what: "SEO/Legal DE، إعلانات Google/Meta، Creative", env: [], status: "waiting", owner: "ahmad", phase: 2 },
];

// The real demo build (npm run demo → skills/agency-premium-web, brief fixtures/briefs/zahnarzt-demo.json). Screenshots and checks are its actual QA output.
export const DELIVERIES_SEED: Delivery[] = [{
  id: "DEL-001", projectId: "prj_demo", title: "Landing Page: Zahnarztpraxis Muster (Demo)", client: "Zahnarztpraxis Muster (Demo)", slug: "demo-zahnarzt",
  stage: "review", qaStatus: "HUMAN_REVIEW", revision: 0, previewUrl: null, updatedAt: ago(25), demo: true, clientEmail: "praxis@example.com",
  shots: [{ w: 1280, src: "./previews/demo-zahnarzt/1280.jpg" }, { w: 768, src: "./previews/demo-zahnarzt/768.jpg" }, { w: 360, src: "./previews/demo-zahnarzt/360.jpg" }],
  checks: [
    { id: "overflow-360", ok: true, level: "fail", detail: "no sideways scroll" },
    { id: "tap-360", ok: true, level: "warn", detail: "touch targets ok" },
    { id: "overflow-768", ok: true, level: "fail", detail: "no sideways scroll" },
    { id: "tap-768", ok: true, level: "warn", detail: "touch targets ok" },
    { id: "overflow-1280", ok: true, level: "fail", detail: "no sideways scroll" },
    { id: "tap-1280", ok: true, level: "warn", detail: "touch targets ok" },
    { id: "h1", ok: true, level: "fail", detail: "1 h1 element(s)" },
    { id: "lang", ok: true, level: "fail", detail: "lang=\"de\"" },
    { id: "meta", ok: true, level: "fail", detail: "title 71 chars, description 127 chars" },
    { id: "labels", ok: true, level: "fail", detail: "all fields labelled" },
    { id: "legal-links", ok: true, level: "fail", detail: "footer: impressum ✓, datenschutz ✓" },
    { id: "placeholders", ok: true, level: "warn", detail: "no placeholders" },
    { id: "page-impressum-", ok: true, level: "fail", detail: "/impressum/ → 200" },
    { id: "placeholders-impressum-", ok: false, level: "warn", detail: "/impressum/ still has 28 [placeholder] fields: real data needed from the owner" },
    { id: "page-datenschutz-", ok: true, level: "fail", detail: "/datenschutz/ → 200" },
    { id: "placeholders-datenschutz-", ok: false, level: "warn", detail: "/datenschutz/ still has 16 [placeholder] fields: real data needed from the owner" },
    { id: "no-tracking-before-consent", ok: true, level: "fail", detail: "no third-party tracking/fonts" },
    { id: "external-requests", ok: true, level: "warn", detail: "all assets self-hosted" },
    { id: "console-errors", ok: true, level: "fail", detail: "none" },
  ],
  log: [
    { at: ago(40), by: "web-builder", text: "اتبنى ونجح الـ build" },
    { at: ago(25), by: "qa-delivery", text: "QA: 17 من 19 تمام. الـ Impressum والـ Datenschutz لسه فيهم بيانات ناقصة من صاحب العيادة" },
  ],
}];

export function seedState(): State {
  const spend = Array.from({ length: 14 }, (_, i) => ({ day: new Date(now - (13 - i) * 86_400_000).toISOString().slice(0, 10), usd: 0 }));
  const agents = AGENTS_SEED.map((a) => ({ ...a }));
  const tasks = TASKS_SEED.map((t) => ({ ...t, history: [...t.history] }));
  for (const t of tasks) if (t.stage === "running" && t.agent) { const a = agents.find((x) => x.id === t.agent); if (a) { a.status = "working"; a.currentTaskId = t.id; } }
  return {
    version: 6, mode: "demo", me: null,
    users: USERS, agents, tasks, handoffs: [
      { id: "H-1", at: ago(90), taskId: "T-1042", title: "Landing Page: Zahnarztpraxis Muster", from: "uiux", to: "dev", fromAgent: "designer", toAgent: "web-builder" },
      { id: "H-2", at: ago(120), taskId: "T-1045", title: "QA: Landing Page Physio", from: "dev", to: "qa", fromAgent: "web-builder", toAgent: "qa-delivery" },
      { id: "H-3", at: ago(70), taskId: "T-1043", title: "Landing Page: Muster Haustechnik", from: "sales", to: "uiux", fromAgent: "sales", toAgent: "designer" },
      { id: "H-4", at: ago(60), taskId: "T-1044", title: "Campaign Package (Zahnarzt)", from: "sales", to: "marketing", fromAgent: "sales", toAgent: "marketing" },
      { id: "H-5", at: ago(30), taskId: "T-1049", title: "Physio Muster Preview", from: "qa", to: "delivery", fromAgent: "qa-delivery", toAgent: "client-success" },
    ],
    reviews: REVIEWS_SEED.map((r) => ({ ...r })), deliveries: DELIVERIES_SEED.map((d) => structuredClone(d)), mails: MAILS_SEED.map((m) => ({ ...m })),
    employees: EMPLOYEES_SEED.map((e) => ({ ...e })), leaves: LEAVES_SEED.map((l) => ({ ...l })), payslips: PAYSLIPS_SEED.map((p) => ({ ...p })),
    chats: [
      { id: "c1", agentId: "manager", from: "agent", text: "صباح الخير. النهارده عندنا 11 تاسك: 5 شغالين، 3 مستنيين مراجعة، وواحد ناقصه معلومات من طارق (رقم الضريبة). كل الإيجنتس شغالين كويس.", at: ago(30) },
      { id: "c2", agentId: "jarvis", from: "agent", text: "أنا جارفيس. اكتبلي أي طلب وأنا أحوله لتاسك للإيجنت الصح. أو جرّب: /brief أو /tasks أو /approvals", at: ago(60) },
    ],
    flags: [
      { id: "F-1", agentId: "sales", severity: "low", reason: "بطء", detail: "متوسط Lead Audit بقى 14 دقيقة بدل 8 النهارده. هيتابع.", at: ago(40), status: "open" },
    ],
    integrations: INTEGRATIONS.map((i) => ({ ...i })), spend,
    settings: { reviewerCanSend: false, simSpeed: 1, simOn: true, dailyBudgetUsd: 5 },
    tick: 0,
  };
}
