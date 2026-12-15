// End-to-end demo with no accounts: brief → Web Builder → build → QA → approval → preview → briefing.
//   npm run demo                      (dentist demo)
//   npm run demo -- handwerk-demo     (trade business demo)
import { readFile, rm } from "node:fs/promises";
import path from "node:path";
import { loadConfig } from "@agency/shared";
import { openBrain } from "@agency/brain";
import { createCtx } from "../apps/core/src/context.js";
import { processOne } from "../apps/core/src/worker.js";
import { registerHandlers } from "../apps/core/src/handlers/index.js";
import { registerExecutors } from "../apps/core/src/executors.js";
import { buildBriefing } from "../apps/core/src/briefing.js";

const root = path.resolve(import.meta.dirname, "..");
for (const f of [".env.local", ".env"]) { try { process.loadEnvFile(path.join(import.meta.dirname, "..", f)); } catch { /* none */ } }
const fixture = process.argv[2] ?? "zahnarzt-demo";
const brief = JSON.parse(await readFile(path.join(root, "fixtures", "briefs", `${fixture}.json`), "utf8"));

const config = loadConfig({ ...process.env, PGLITE_DIR: path.join(root, "data", "demo"), WORKSPACES_DIR: path.join(root, "workspaces") });
await rm(config.PGLITE_DIR, { recursive: true, force: true });
const brain = await openBrain(config);
const ctx = createCtx(config, brain);
registerHandlers();
registerExecutors(ctx);

console.log(`\n▶ mode: ${config.mock.claude ? "MOCK (no Claude key)" : "CLAUDE"} · brief: ${fixture}\n`);
await brain.createTask({ owner_agent: "web-builder", type: "build_site", payload: { brief }, priority: 2, created_by: "ahmad" });

let t;
while ((t = await processOne(ctx))) {
  const done = await brain.getTask(t.id);
  console.log(`✓ ${t.owner_agent}:${t.type} → ${done?.status}`, JSON.stringify(done?.result ?? {}).slice(0, 300));
}

for (const a of await brain.pendingApprovals("ahmad")) {
  console.log(`\n🔐 approval: ${a.summary}\n   → approving as Ahmad (demo)`);
  console.log("  ", await ctx.approvals.decide(a.id, "approved", "ahmad"));
}

console.log("\n──── morning briefing for Tarek ────\n" + (await buildBriefing(brain, "tarek")).text.replace(/<[^>]+>/g, ""));
const runs = await brain.spendByAgent(1);
console.log("\nagent runs:", runs.map((r) => `${r.agent}×${r.runs} $${Number(r.cost).toFixed(2)}`).join(", ") || "none");
await brain.db.close();
