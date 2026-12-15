import type { Role } from "../data/types";
import { tx } from "../i18n";

// Who can do what. The server (agency-core /console/api) checks the same rules; the UI only hides what you can't use.
export type Perm =
  | "dashboard" | "office" | "tasks.view" | "tasks.create" | "agents.chat" | "agents.configure"
  | "review.check" | "review.final" | "mail.view" | "mail.send" | "hr.view" | "hr.salary" | "hr.leave.decide"
  | "users.manage" | "settings" | "integrations" | "manager.report";

export const ROLE_INFO: Record<Role, { name: string; desc: string; color: string }> = {
  owner: { name: tx("المالك"), desc: tx("طارق. كل حاجة، والموافقة الأخيرة على أي حاجة فيها فلوس أو نشر أو قانون."), color: "#67e8f9" },
  admin: { name: tx("أدمن"), desc: tx("بيشغّل السيستم يوميًا: تاسكات، إيجنتس، موظفين، إجازات. من غير رواتب ومن غير صلاحيات المالك."), color: "#fbbf24" },
  reviewer: { name: tx("مراجع"), desc: tx("موظف بيراجع شغل الإيجنتس قبل ما يروح للعميل: يوافق، يرجّعه بتعديل، أو يرفض."), color: "#34d399" },
  developer: { name: tx("مطور"), desc: tx("أحمد. إعدادات الإيجنتس، الـ Skills، الربط التقني، والموافقات التقنية."), color: "#a78bfa" },
  viewer: { name: tx("مشاهد"), desc: tx("يتفرج بس. مفيش أي تعديل."), color: "#94a3b8" },
};

const ALL: Perm[] = ["dashboard", "office", "tasks.view", "tasks.create", "agents.chat", "agents.configure", "review.check", "review.final", "mail.view", "mail.send", "hr.view", "hr.salary", "hr.leave.decide", "users.manage", "settings", "integrations", "manager.report"];

export const MATRIX: Record<Role, Perm[]> = {
  owner: ALL,
  admin: ["dashboard", "office", "tasks.view", "tasks.create", "agents.chat", "review.check", "mail.view", "mail.send", "hr.view", "hr.leave.decide", "settings", "manager.report"],
  reviewer: ["dashboard", "office", "tasks.view", "agents.chat", "review.check", "mail.view"],
  developer: ["dashboard", "office", "tasks.view", "tasks.create", "agents.chat", "agents.configure", "review.check", "mail.view", "integrations", "settings", "manager.report"],
  viewer: ["dashboard", "office", "tasks.view"],
};

export const PERM_LABEL: Record<Perm, string> = {
  dashboard: tx("يشوف لوحة التحكم"), office: tx("يشوف المكتب"), "tasks.view": tx("يشوف التاسكات"), "tasks.create": tx("يعمل تاسك جديد"),
  "agents.chat": tx("يكلم الإيجنتس ويديهم أوامر"), "agents.configure": tx("يعدّل إعدادات الإيجنتس"), "review.check": tx("يراجع شغل الإيجنتس"),
  "review.final": tx("الموافقة الأخيرة قبل العميل"), "mail.view": tx("يشوف الإيميل"), "mail.send": tx("يبعت إيميل (بعد المراجعة)"),
  "hr.view": tx("يشوف الموظفين والإجازات"), "hr.salary": tx("يشوف ويعدل الرواتب"), "hr.leave.decide": tx("يوافق على الإجازات"),
  "users.manage": tx("يضيف مستخدمين ويغير صلاحيات"), settings: tx("الإعدادات"), integrations: tx("الربط (Keys)"), "manager.report": tx("تقارير المدير"),
};

export const can = (role: Role | undefined, p: Perm) => !!role && MATRIX[role].includes(p);
