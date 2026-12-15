import { cp, readFile, rm, writeFile, mkdir, stat } from "node:fs/promises";
import { spawn } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";
import type { Brief } from "./brief.js";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../..");
export const TEMPLATE_DE = path.join(ROOT, "skills", "agency-premium-web", "templates", "landing-de");
const exists = (p: string) => stat(p).then(() => true, () => false);

/** Copies the template into workspaces/<slug> (keeps node_modules if already there) and writes the brief into it. */
export async function scaffoldSite(brief: Brief, workspacesDir: string, opts: { siteUrl: string; leadEndpoint?: string }) {
  if (!brief.copy) throw new Error("brief has no copy yet");
  const dir = path.resolve(workspacesDir, brief.slug);
  await mkdir(dir, { recursive: true });
  await cp(TEMPLATE_DE, dir, { recursive: true, force: true, filter: (p) => !/[\\/](node_modules|\.next|out)([\\/]|$)/.test(p) });

  const c = brief.copy, b = brief.business;
  const site = {
    name: b.name,
    locale: "de_DE",
    title: c.title,
    description: c.description,
    whatsapp: b.whatsapp ?? "",
    whatsappText: "Guten Tag, ich habe eine Frage zu Ihrem Angebot.",
    nav: [{ href: "#how", label: "Ablauf" }, { href: "#measure", label: "Transparenz" }, { href: "#faq", label: "Fragen" }],
    hero: c.hero, pain: c.pain, how: c.how, measure: c.measure, faq: c.faq,
    form: { ...c.form, consent: "Ich bin einverstanden, dass Sie mich zu meiner Anfrage kontaktieren.", successTitle: "Danke, Ihre Anfrage ist angekommen", successText: "Wir melden uns über die angegebene Nummer oder E-Mail." },
    impressum: { title: "Impressum", lines: b.impressum?.length ? b.impressum : [b.name, "[Inhaber]", "[Straße Nr.]", `[PLZ] ${b.city}`, b.phone ? `Telefon: ${b.phone}` : "Telefon: [Nummer]", b.email ? `E-Mail: ${b.email}` : "E-Mail: [Adresse]"] },
    privacy: { title: "Datenschutzerklärung", body: [
      "Platzhalter: Diese Seite wird vor der Veröffentlichung durch eine geprüfte Datenschutzerklärung ersetzt.",
      "Wir verarbeiten Name, Telefon oder E-Mail und Ihr Anliegen aus dem Formular, um Ihre Anfrage zu beantworten (Art. 6 Abs. 1 lit. b DSGVO).",
      "Schriftarten werden lokal geladen. Ohne Ihre Einwilligung werden keine Analyse- oder Werbe-Cookies gesetzt.",
    ] },
  };
  const json = JSON.stringify(site, null, 2);
  await writeFile(path.join(dir, "content", "site.ts"),
    `// Generated from the brief by the Web Builder (${new Date().toISOString().slice(0, 10)}). Every claim must be true today.\n` +
    `export const site = {\n  url: process.env.NEXT_PUBLIC_SITE_URL || ${JSON.stringify(opts.siteUrl)},\n  proof: [] as { quote: string; name: string; role: string }[],\n${json.slice(2)};\n` +
    `export const waLink = site.whatsapp ? \`https://wa.me/\${site.whatsapp}?text=\${encodeURIComponent(site.whatsappText)}\` : "";\n`, "utf8");

  if (brief.colors) {
    const css = path.join(dir, "app", "globals.css");
    let s = await readFile(css, "utf8");
    const set = (k: string, v?: string) => { if (v) s = s.replace(new RegExp(`(--color-${k}:\\s*)#[0-9a-fA-F]{6}`), `$1${v}`); };
    set("deep", brief.colors.deep); set("accent", brief.colors.accent); set("glow", brief.colors.glow); set("paper", brief.colors.paper); set("ink", brief.colors.ink);
    s = s.replace(/repeating-linear-gradient\(115deg, #[0-9a-f]{6}/i, `repeating-linear-gradient(115deg, ${brief.colors.deep}`);
    await writeFile(css, s, "utf8");
  }

  // Static mode: no server route; the form posts to agency-core. robots + sitemap become plain files.
  await rm(path.join(dir, "app", "api"), { recursive: true, force: true });
  await rm(path.join(dir, "app", "robots.ts"), { force: true });
  await rm(path.join(dir, "app", "sitemap.ts"), { force: true });
  await mkdir(path.join(dir, "public"), { recursive: true });
  const base = opts.siteUrl.replace(/\/$/, "");
  await writeFile(path.join(dir, "public", "robots.txt"), `User-agent: *\nAllow: /\nSitemap: ${base}/sitemap.xml\n`);
  await writeFile(path.join(dir, "public", "sitemap.xml"), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${["", "impressum/", "datenschutz/"].map((p) => `<url><loc>${base}/${p}</loc></url>`).join("")}</urlset>\n`);
  await writeFile(path.join(dir, ".env.local"), `STATIC_EXPORT=1\nNEXT_PUBLIC_SITE_URL=${opts.siteUrl}\nNEXT_PUBLIC_LEAD_ENDPOINT=${opts.leadEndpoint ?? ""}\n`);
  await writeFile(path.join(dir, "brief.json"), JSON.stringify(brief, null, 2));
  return dir;
}

export interface CmdResult { code: number; out: string }

/** Only what a build needs (PATH, locale, temp, home). No tokens, no DATABASE_URL. */
export function safeEnv(): Record<string, string> {
  const keep = ["PATH", "Path", "HOME", "USERPROFILE", "TMPDIR", "TEMP", "TMP", "LANG", "LC_ALL", "TZ", "SystemRoot", "ComSpec", "APPDATA", "LOCALAPPDATA", "NODE_ENV", "npm_config_cache"];
  return Object.fromEntries(keep.filter((k) => process.env[k] !== undefined).map((k) => [k, process.env[k] as string]));
}

export function run(cmd: string, args: string[], cwd: string, env: Record<string, string> = {}, timeoutMs = 600_000): Promise<CmdResult> {
  return new Promise((resolve) => {
    // Builds run code from the client workspace: they get a minimal env, never the server's secrets.
    const p = spawn(cmd, args, { cwd, env: { ...safeEnv(), ...env }, shell: process.platform === "win32" });
    let out = "";
    const add = (d: Buffer) => { out = (out + d.toString()).slice(-20_000); };
    p.stdout.on("data", add); p.stderr.on("data", add);
    const t = setTimeout(() => p.kill(), timeoutMs);
    p.on("close", (code) => { clearTimeout(t); resolve({ code: code ?? 1, out }); });
  });
}

/** npm install (first time only) + static build. Returns the out/ folder. */
export async function buildSite(dir: string, env: Record<string, string>) {
  if (!(await exists(path.join(dir, "node_modules")))) {
    const i = await run("npm", ["install", "--no-audit", "--no-fund"], dir);
    if (i.code !== 0) return { ok: false as const, log: i.out };
  }
  const b = await run("npx", ["next", "build"], dir, { STATIC_EXPORT: "1", NEXT_TELEMETRY_DISABLED: "1", ...env });
  return b.code === 0 ? { ok: true as const, outDir: path.join(dir, "out"), log: b.out } : { ok: false as const, log: b.out };
}
