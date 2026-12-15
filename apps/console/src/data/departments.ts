import type { Department, DeptId } from "./types";
import { tx } from "../i18n";

// Departments in workflow order: from the Director (top floor) to the one furthest from him (where work leaves to the client).
// All coordinates are percent of the office image (public/office/hq-*.webp, 16:9).
export const DEPARTMENTS: Department[] = [
  {
    id: "exec", order: 1, name: tx("مكتب المدير"), nameEn: "Executive Command", short: tx("الإدارة"),
    description: tx("المدير (العقل المدبر) بيوزع التاسكات ويراقب كل الإيجنتس. جارفيس بيكلم طارق كل يوم 8 الصبح. المالية جنبهم."),
    color: "#67e8f9", icon: "Crown",
    hotspot: { x: 37.2, y: 9.4, w: 25, h: 21.2 }, label: { x: 64.2, y: 13 }, labelSide: "right",
    seats: [{ x: 49.6, y: 21.4 }, { x: 45.4, y: 23.4 }, { x: 55.6, y: 23.6 }, { x: 52.6, y: 19.2 }],
    screen: { x: 43.5, y: 15.2 },
  },
  {
    id: "sales", order: 2, name: tx("المبيعات والإيميل"), nameEn: "Sales & Inbox", short: tx("المبيعات"),
    description: tx("هنا الشغل بيدخل: إيميلات، طلبات من الموقع، Leads. بيتصنف ويتحول لبريف واضح."),
    color: "#a78bfa", icon: "Inbox",
    hotspot: { x: 23.4, y: 27.6, w: 16.6, h: 18.2 }, label: { x: 22.2, y: 34.4 }, labelSide: "left",
    seats: [{ x: 27.2, y: 38.6 }, { x: 32.8, y: 41.2 }, { x: 36.6, y: 37.6 }, { x: 30.2, y: 35.4 }],
    screen: { x: 30.5, y: 31.2 },
  },
  {
    id: "uiux", order: 3, name: tx("UI/UX والمحتوى"), nameEn: "UI/UX & Content", short: "UI/UX",
    description: tx("التصميم والـ Design System والنصوص الألماني (Sie-Form) قبل ما البرمجة تبدأ."),
    color: "#f0abfc", icon: "PenTool",
    hotspot: { x: 60.3, y: 25.6, w: 16, h: 17.7 }, label: { x: 77.5, y: 31.1 }, labelSide: "right",
    seats: [{ x: 67.4, y: 40.4 }, { x: 63.2, y: 36.8 }, { x: 70.8, y: 36.4 }],
    screen: { x: 71.5, y: 31 },
  },
  {
    id: "dev", order: 4, name: tx("البرمجة"), nameEn: "Development", short: tx("البرمجة"),
    description: tx("Web Builder بيبني الموقع (Next.js + Tailwind) ويرفعه Preview على السيرفر في ألمانيا."),
    color: "#60a5fa", icon: "Code2",
    hotspot: { x: 63.1, y: 41.7, w: 17.2, h: 15.5 }, label: { x: 81.6, y: 46.7 }, labelSide: "right",
    seats: [{ x: 65.2, y: 47.2 }, { x: 68.6, y: 51.6 }, { x: 77.2, y: 50.4 }],
    screen: { x: 70.5, y: 42.2 },
  },
  {
    id: "marketing", order: 5, name: tx("التسويق والإعلانات"), nameEn: "Marketing & Ads", short: tx("التسويق"),
    description: tx("Campaign Package: الزوايا، النصوص، الكريتيف، و CSV لـ Google Ads و Meta. مفيش صرف من غير موافقة."),
    color: "#fbbf24", icon: "Megaphone",
    hotspot: { x: 18.3, y: 45.8, w: 17.7, h: 16.4 }, label: { x: 17, y: 51.9 }, labelSide: "left",
    seats: [{ x: 24.8, y: 56.6 }, { x: 30, y: 57.4 }, { x: 26.8, y: 52.2 }],
    screen: { x: 22.6, y: 48.6 },
  },
  {
    id: "qa", order: 6, name: tx("الأوديت والجودة"), nameEn: "Audit & QA Lab", short: tx("الجودة"),
    description: tx("كل حاجة بتتفحص هنا: Lighthouse، الموبايل، الـ Impressum، الـ claims. لو فيه مشكلة بترجع للقسم اللي قبلها."),
    color: "#34d399", icon: "ShieldCheck",
    hotspot: { x: 21, y: 62.2, w: 15.9, h: 18.3 }, label: { x: 16.8, y: 73 }, labelSide: "left",
    seats: [{ x: 29.6, y: 74 }, { x: 23.8, y: 70.2 }, { x: 32.6, y: 70.8 }],
    screen: { x: 31, y: 65.6 },
  },
  {
    id: "delivery", order: 7, name: tx("التسليم وخدمة العملاء"), nameEn: "Delivery & Client Success", short: tx("التسليم"),
    description: tx("آخر محطة: بعد مراجعة الموظف وموافقة طارق، الشغل بيتبعت للعميل وبنتابع معاه."),
    color: "#fb7185", icon: "Send",
    hotspot: { x: 63.4, y: 58.3, w: 15.6, h: 18.3 }, label: { x: 83.4, y: 66.4 }, labelSide: "right",
    seats: [{ x: 71.8, y: 70.2 }, { x: 67.4, y: 67.6 }, { x: 75.2, y: 66.6 }],
    screen: { x: 69, y: 62 },
  },
  {
    id: "lounge", order: 8, name: tx("الاستراحة"), nameEn: "Lounge", short: tx("استراحة"),
    description: tx("الإيجنت اللي مفيش عليه تاسك بيستنى هنا. ومكان الموظفين لما يتعينوا."),
    color: "#94a3b8", icon: "Coffee",
    hotspot: { x: 36.3, y: 52.2, w: 26.8, h: 22.2 }, label: { x: 50.8, y: 77.6 }, labelSide: "bottom",
    seats: [{ x: 46.5, y: 65.5 }, { x: 54.5, y: 64.8 }, { x: 50.5, y: 68.8 }, { x: 42.2, y: 64.6 }, { x: 55.8, y: 69.8 }, { x: 47.2, y: 59.8 }],
  },
  {
    id: "brain", order: 0, name: tx("الـ Brain"), nameEn: "Agency Brain", short: "Brain",
    description: tx("العمود اللي في النص: قاعدة بيانات واحدة (Postgres في ألمانيا) كل الأقسام بتقرا وتكتب فيها."),
    color: "#22d3ee", icon: "BrainCircuit",
    hotspot: { x: 46.2, y: 31, w: 8.2, h: 18 }, label: { x: 50.6, y: 88.5 }, labelSide: "bottom",
    seats: [{ x: 50.3, y: 44.6 }],
  },
];

export const DEPT: Record<DeptId, Department> = Object.fromEntries(DEPARTMENTS.map((d) => [d.id, d])) as Record<DeptId, Department>;
export const WORK_DEPTS = DEPARTMENTS.filter((d) => d.order >= 1 && d.order <= 7).sort((a, b) => a.order - b.order);
/** Agents walk through the central spine (the Brain) when they change floors. */
export const SPINE = { x: 50.3, y: 46 };
