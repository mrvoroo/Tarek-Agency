// Takes the screenshots for the in-app guide (public/guide/*.webp) from a running console.
// Usage: npm run build && npx vite preview --port 4173 &  then  CONSOLE_URL=http://localhost:4173 npm run shots
// One set per language: public/guide/<en|de|ar>/*.png (convert to .webp afterwards, e.g. with cwebp or Pillow).
import { createRequire } from "node:module";
const require = createRequire(import.meta.url);
// playwright-core is a dev dependency of the repo root; BROWSER_EXECUTABLE points at Chromium (same as the QA agent).
let pw; try { pw = require("playwright"); } catch { pw = require("playwright-core"); }
const { chromium } = pw;
import { mkdirSync } from "node:fs";

const URL = process.env.CONSOLE_URL ?? "http://localhost:4173";
const LANGS = (process.env.SHOTS_LANGS ?? "en,de,ar").split(",");
const ROOT = process.env.SHOTS_DIR ?? "public/guide";
const SCALE = Number(process.env.SHOTS_SCALE ?? 1);

const shots = [
  ["01-login", null],
  ["02-dashboard", "dashboard"],
  ["03-office", "office"],
  ["04-office-zoom", "office/dev"],
  ["05-agent-chat", "chat"],
  ["06-new-task", "tasks", async (p) => { await p.getByRole("button", { name: /تاسك جديد|New task|Neue Aufgabe/ }).first().click(); }],
  ["07-review", "review"],
  ["08-mail", "mail"],
  ["09-manager", "manager"],
  ["10-hr", "hr"],
  ["11-users", "users"],
  ["12-settings", "settings"],
  ["13-previews", "previews"],
];

const browser = await chromium.launch(process.env.BROWSER_EXECUTABLE ? { executablePath: process.env.BROWSER_EXECUTABLE } : {});
for (const lang of LANGS) {
  const OUT = `${ROOT}/${lang}`;
  mkdirSync(OUT, { recursive: true });
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: SCALE });
  page.on("pageerror", (e) => console.error("pageerror", e.message));
  await page.goto(URL);
  await page.evaluate((l) => { localStorage.clear(); localStorage.setItem("console-lang", l); }, lang);
  await page.reload();
  for (const [name, hash, act] of shots) {
    if (hash) {
      if (!(await page.locator("aside").count())) await page.getByText(/^(Tarek|طارق)$/).first().click();
      await page.evaluate((h) => { window.location.hash = "/" + h; }, hash);
    }
    await page.waitForTimeout(hash?.startsWith("office") ? 2600 : 700);
    if (act) { await act(page); await page.waitForTimeout(500); }
    await page.screenshot({ path: `${OUT}/${name}.png` });
    if (act) await page.keyboard.press("Escape");
    console.log("shot", lang, name);
  }
  await page.close();
}
await browser.close();
