// Copies the skills each agent needs (agents/<name>/skills.json) into agents/<name>/.claude/skills/,
// where the Claude Agent SDK loads them. Copies, not symlinks, so it works on Windows. Run after adding or changing a skill.
import { cp, mkdir, readFile, readdir, rm, stat } from "node:fs/promises";
import path from "node:path";

const root = path.resolve(import.meta.dirname, "..");
const exists = (p: string) => stat(p).then(() => true, () => false);
const missing = new Set<string>();

for (const agent of await readdir(path.join(root, "agents"))) {
  const manifest = path.join(root, "agents", agent, "skills.json");
  if (!(await exists(manifest))) continue;
  const { skills } = JSON.parse(await readFile(manifest, "utf8")) as { skills: string[] };
  const target = path.join(root, "agents", agent, ".claude", "skills");
  await rm(target, { recursive: true, force: true });
  await mkdir(target, { recursive: true });
  const got: string[] = [];
  for (const s of skills) {
    const src = path.join(root, "skills", s);
    if (!(await exists(path.join(src, "SKILL.md")))) { missing.add(s); continue; }
    await cp(src, path.join(target, s), { recursive: true, filter: (p) => !/[\\/](node_modules|\.next)([\\/]|$)/.test(p) });
    got.push(s);
  }
  console.log(`${agent.padEnd(15)} ${got.length ? got.join(", ") : "-"}`);
}
if (missing.size) console.log(`\nnot written yet (slots): ${[...missing].join(", ")}`);
