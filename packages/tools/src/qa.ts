import { createServer, type Server } from "node:http";
import { readFile, stat, mkdir } from "node:fs/promises";
import path from "node:path";
import type { AddressInfo } from "node:net";
import { chromium } from "playwright-core";

export interface QaCheck { id: string; ok: boolean; level: "fail" | "warn"; detail: string }
export interface QaReport { status: "PASS" | "FAIL" | "HUMAN_REVIEW"; checks: QaCheck[]; screenshots: string[] }

const TYPES: Record<string, string> = { ".html": "text/html; charset=utf-8", ".js": "text/javascript", ".css": "text/css", ".svg": "image/svg+xml", ".woff2": "font/woff2", ".woff": "font/woff", ".txt": "text/plain", ".xml": "application/xml", ".json": "application/json", ".png": "image/png", ".jpg": "image/jpeg", ".webp": "image/webp", ".ico": "image/x-icon" };

/** Serves a static export folder on a random local port (no dependencies). basePath: the sub-path the build was made for (e.g. /demo-zahnarzt). */
export async function serveStatic(root: string, basePath = ""): Promise<{ url: string; server: Server }> {
  const server = createServer(async (req, res) => {
    let p = decodeURIComponent((req.url ?? "/").split("?")[0]);
    if (basePath && (p === basePath || p.startsWith(basePath + "/"))) p = p.slice(basePath.length) || "/";
    let file = path.join(root, p);
    if (!path.resolve(file).startsWith(path.resolve(root))) { res.writeHead(403).end(); return; }
    try { if ((await stat(file)).isDirectory()) file = path.join(file, "index.html"); } catch { if (!path.extname(file)) file += ".html"; }
    let body: Buffer;
    try { body = await readFile(file); } catch { res.writeHead(404).end("not found"); return; }
    res.writeHead(200, { "Content-Type": TYPES[path.extname(file)] ?? "application/octet-stream" }).end(body);
  });
  await new Promise<void>((r) => server.listen(0, "127.0.0.1", r));
  return { url: `http://127.0.0.1:${(server.address() as AddressInfo).port}`, server };
}

const PAGE_PROBE = `(() => {
  const vis = (e) => { const b = e.getBoundingClientRect(); return b.width > 0 && b.height > 0; };
  return {
    over: document.documentElement.scrollWidth - document.documentElement.clientWidth,
    h1: document.querySelectorAll("h1").length,
    lang: document.documentElement.lang,
    title: document.title,
    desc: (document.querySelector('meta[name="description"]') || { getAttribute: () => "" }).getAttribute("content") || "",
    unlabeled: [...document.querySelectorAll("input,select,textarea")].filter((i) => i.type !== "hidden" && !(i.labels && i.labels.length) && !i.getAttribute("aria-label") && !i.closest("[aria-hidden=true]")).length,
    smallTaps: [...document.querySelectorAll("button, a.btn, select, input:not([type=checkbox]):not([type=radio])")].filter((e) => vis(e) && !e.closest("[aria-hidden=true],[inert]") && e.getBoundingClientRect().height < 44).length,
    footerLinks: [...document.querySelectorAll("footer a")].map((a) => a.getAttribute("href") || ""),
    placeholders: (document.body.innerText.match(/\\[[^\\]\\n]{2,40}\\]/g) || []).length,
  };
})()`;

const BLOCKED = /(fonts\.googleapis|fonts\.gstatic|googletagmanager|google-analytics|connect\.facebook|facebook\.net|hotjar|youtube\.com|maps\.google)/;

/**
 * Automated QA for a German static site: the 🟢 tier. The AI review (qa-delivery agent) only runs after this passes.
 * Checks: layout at 3 widths, one h1, lang=de, labels, tap targets, console errors, no third-party requests before consent,
 * Impressum + Datenschutz reachable, title + description, unfilled placeholders.
 */
export async function qaStaticSite(outDir: string, shotsDir: string, browserPath?: string, basePath = ""): Promise<QaReport> {
  const { url: origin, server } = await serveStatic(outDir, basePath);
  const url = origin + basePath;
  await mkdir(shotsDir, { recursive: true });
  const checks: QaCheck[] = [], screenshots: string[] = [];
  const add = (id: string, ok: boolean, detail: string, level: "fail" | "warn" = "fail") => checks.push({ id, ok, level, detail });
  const browser = await chromium.launch({ headless: true, ...(browserPath ? { executablePath: browserPath } : {}) });
  try {
    const external = new Set<string>(), errors: string[] = [];
    for (const [w, h] of [[360, 740], [768, 1024], [1280, 800]] as const) {
      const page = await browser.newPage({ viewport: { width: w, height: h } });
      page.on("request", (r) => { const u = new URL(r.url()); if (!["127.0.0.1", "localhost"].includes(u.hostname) && !u.protocol.startsWith("data")) external.add(u.hostname); });
      page.on("pageerror", (e) => errors.push(String(e)));
      page.on("console", (m) => { if (m.type() === "error") errors.push(m.text()); });
      await page.goto(url + "/", { waitUntil: "networkidle" });
      // reveal animations run on scroll: scroll through once
      const H = (await page.evaluate("document.documentElement.scrollHeight")) as number;
      for (let y = 0; y < H; y += h / 2) { await page.evaluate(`scrollTo(0, ${y})`); await page.waitForTimeout(80); }
      await page.evaluate("scrollTo(0, 0)"); await page.waitForTimeout(400);
      // Passed as a string: tsx/esbuild would otherwise inject helpers (__name) that do not exist in the page.
      const r = (await page.evaluate(PAGE_PROBE)) as { over: number; h1: number; lang: string; title: string; desc: string; unlabeled: number; smallTaps: number; footerLinks: string[]; placeholders: number };
      add(`overflow-${w}`, r.over <= 1, r.over <= 1 ? "no sideways scroll" : `page is ${r.over}px wider than the screen`);
      add(`tap-${w}`, r.smallTaps === 0, r.smallTaps ? `${r.smallTaps} touch targets under 44px` : "touch targets ok", "warn");
      const shot = path.join(shotsDir, `${w}.jpg`);
      await page.screenshot({ path: shot, fullPage: true, type: "jpeg", quality: 70 });
      screenshots.push(shot);
      if (w === 1280) {
        add("h1", r.h1 === 1, `${r.h1} h1 element(s)`);
        add("lang", r.lang === "de", `lang="${r.lang}"`);
        add("meta", r.title.length > 10 && r.desc.length > 50, `title ${r.title.length} chars, description ${r.desc.length} chars`);
        add("labels", r.unlabeled === 0, r.unlabeled ? `${r.unlabeled} form fields without a label` : "all fields labelled");
        const links = r.footerLinks.map((h) => (basePath && h.startsWith(basePath) ? h.slice(basePath.length) : h));
        const imp = links.some((h) => h.startsWith("/impressum")), ds = links.some((h) => h.startsWith("/datenschutz"));
        add("legal-links", imp && ds, `footer: impressum ${imp ? "✓" : "✗"}, datenschutz ${ds ? "✓" : "✗"}`);
        add("placeholders", r.placeholders === 0, r.placeholders ? `${r.placeholders} [placeholder] texts still visible (Impressum data from the owner?)` : "no placeholders", "warn");
      }
      await page.close();
    }
    for (const p of ["/impressum/", "/datenschutz/"]) {
      const res = await fetch(url + p);
      add(`page${p.replace(/\//g, "-")}`, res.ok, `${p} → ${res.status}`);
      const open = ((await res.text()).replace(/<[^>]+>/g, " ").match(/\[[^\]<]{2,40}\]/g) ?? []).length;
      if (open) add(`placeholders${p.replace(/\//g, "-")}`, false, `${p} still has ${open} [placeholder] fields: real data needed from the owner`, "warn");
    }
    const bad = [...external].filter((hst) => BLOCKED.test(hst));
    add("no-tracking-before-consent", bad.length === 0, bad.length ? `requests to ${bad.join(", ")}` : "no third-party tracking/fonts");
    add("external-requests", external.size === 0, external.size ? `other hosts: ${[...external].join(", ")}` : "all assets self-hosted", "warn");
    add("console-errors", errors.length === 0, errors.length ? errors.slice(0, 3).join(" | ").slice(0, 300) : "none");
  } finally {
    await browser.close();
    server.close();
  }
  const fails = checks.filter((c) => !c.ok && c.level === "fail").length;
  const warns = checks.filter((c) => !c.ok && c.level === "warn").length;
  return { status: fails ? "FAIL" : warns ? "HUMAN_REVIEW" : "PASS", checks, screenshots };
}
