// Three UI languages. The Arabic text in the source is the key; en.ts and de.ts hold the translations.
// Switching language reloads the page, so text evaluated at module load (menus, department names) is always current.
import en from "./en";
import de from "./de";

export type Lang = "en" | "de" | "ar";
export const LANGS: { id: Lang; label: string; short: string }[] = [
  { id: "en", label: "English", short: "EN" },
  { id: "de", label: "Deutsch", short: "DE" },
  { id: "ar", label: "العربية", short: "AR" },
];
const KEY = "console-lang";

function initial(): Lang {
  const saved = typeof localStorage !== "undefined" ? localStorage.getItem(KEY) : null;
  return saved === "en" || saved === "de" || saved === "ar" ? saved : "en"; // English is the default
}
export const lang: Lang = initial();
export const dir = lang === "ar" ? "rtl" : "ltr";
export const locale = lang === "ar" ? "ar-EG" : lang === "de" ? "de-DE" : "en-GB";

export function setLang(l: Lang) {
  if (l === lang) return;
  localStorage.setItem(KEY, l);
  window.location.reload();
}

if (typeof document !== "undefined") {
  document.documentElement.lang = lang;
  document.documentElement.dir = dir;
}

type Dict = Record<string, string>;
const DICT: Dict | null = lang === "en" ? en : lang === "de" ? de : null;
const AR = /[؀-ۿ]/;

// Keys with {0}, {1}, … are templates: they also translate text the app built at runtime
// (e.g. "فشل {0} مرات"), so stored Arabic strings show in the reader's language.
interface Tpl { re: RegExp; out: string }
const TEMPLATES: Tpl[] = DICT
  ? Object.entries(DICT).filter(([k]) => /\{\d+\}/.test(k)).sort((a, b) => b[0].length - a[0].length).map(([k, v]) => ({
      re: new RegExp("^" + k.split(/(\{\d+\})/).map((p) => (/^\{\d+\}$/.test(p) ? `(?<g${p.slice(1, -1)}>[^\\n]+?)` : p.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"))).join("") + "$"),
      out: v,
    }))
  : [];

const fill = (s: string, vars?: (string | number)[] | Record<string, string | number>) =>
  vars ? s.replace(/\{(\w+)\}/g, (m, k) => { const v = (vars as Record<string, string | number>)[k]; return v === undefined ? m : String(v); }) : s;

const memo = new Map<string, string>();

/** Translate an Arabic UI string. vars fill {0}/{name} placeholders. Text without Arabic is returned as is. */
export function t(s: string, vars?: (string | number)[] | Record<string, string | number>): string {
  if (!DICT || !s || !AR.test(s)) return fill(s, vars);
  const hit = DICT[s] ?? DICT[s.trim()];
  if (hit !== undefined) return fill(s === s.trim() || hit === "" ? hit : s.replace(s.trim(), hit), vars);
  return fill(tr(s), vars);
}

/** Runtime text (from the state or the server): exact match, then templates, else the original. */
export function tr(s: string): string {
  if (!DICT || !s || !AR.test(s)) return s;
  const c = memo.get(s); if (c !== undefined) return c;
  let out = DICT[s] ?? DICT[s.trim()];
  // multi-line text (briefings, reports): translate line by line
  if (out === undefined && s.includes("\n")) out = s.split("\n").map(tr).join("\n");
  if (out === undefined) {
    for (const tp of TEMPLATES) {
      const m = tp.re.exec(s);
      if (m) { out = tp.out.replace(/\{(\d+)\}/g, (_, i) => tr(m.groups?.[`g${i}`] ?? "")); break; }
    }
  }
  out ??= s;
  memo.set(s, out);
  return out;
}

// ---------- read-only translated view of the state ----------
// The stored state keeps the Arabic text (it is the source of truth for every language).
// Components read through this view, so names, roles, logs and summaries appear in the chosen language.
const views = new WeakMap<object, unknown>();
const SKIP = new Set(["contentDe", "draftDe", "title", "client", "fromName", "subject", "email", "fromEmail", "to", "id", "taskId", "codename", "model"]);

export function view<T>(x: T): T {
  if (!DICT || x === null || typeof x !== "object") return x;
  const o = x as unknown as object;
  const hit = views.get(o); if (hit) return hit as T;
  const p = new Proxy(o, {
    get(target, key, recv) {
      const v = Reflect.get(target, key, recv);
      if (typeof v === "string") return typeof key === "string" && SKIP.has(key) && !AR.test(v) ? v : tr(v);
      if (v && typeof v === "object") return view(v);
      return v;
    },
  });
  views.set(o, p);
  return p as T;
}
export const tx = t;
