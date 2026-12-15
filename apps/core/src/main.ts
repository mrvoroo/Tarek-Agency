import { Cron } from "croner";
import { loadConfig, logger } from "@agency/shared";
import { openBrain } from "@agency/brain";
import { createCtx } from "./context.js";
import { buildServer } from "./server.js";
import { startWorker } from "./worker.js";
import { handleUpdate, type TgUpdate } from "./bot.js";
import { registerHandlers } from "./handlers/index.js";
import { registerExecutors } from "./executors.js";
import { managerCheck } from "./manager.js";

const log = logger("main");
// Laptop: .env.local, then .env (the server gets its env from docker compose). Existing env vars win.
for (const f of [".env.local", ".env"]) { try { process.loadEnvFile(f); } catch { /* file not there */ } }
const config = loadConfig();
const brain = await openBrain(config);
const ctx = createCtx(config, brain);
registerHandlers();
registerExecutors(ctx);

log.info("starting agency-core", { db: brain.db.kind, mock: config.mock, port: config.PORT });

const app = buildServer(ctx);
await app.listen({ port: config.PORT, host: "0.0.0.0" });
const stopWorker = startWorker(ctx);

// Morning briefing (Telegram text + voice note). Default: 08:00 Mon–Sat, Europe/Berlin.
const briefing = new Cron(config.BRIEFING_CRON, { timezone: config.TIMEZONE }, () => {
  ctx.sendBriefing("tarek").catch((e) => log.error("briefing failed", { e: String(e) }));
});
log.info("briefing scheduled", { next: briefing.nextRun()?.toISOString() });

// The Manager checks every agent every 15 minutes and pings Tarek about new serious problems.
const manager = new Cron("*/15 * * * *", { timezone: config.TIMEZONE }, () => {
  managerCheck(ctx).catch((e) => log.error("manager check failed", { e: String(e) }));
});

// Dev: long polling when there is a bot token but no public webhook secret.
let polling = !config.mock.telegram && !config.TELEGRAM_WEBHOOK_SECRET;
if (polling) void (async () => {
  let offset = 0;
  log.info("telegram long polling on");
  while (polling) {
    try {
      const updates = await ctx.notifier.api<TgUpdate[]>("getUpdates", { offset, timeout: 30 });
      for (const u of updates) { offset = u.update_id + 1; await handleUpdate(ctx, u).catch((e) => log.error("update failed", { e: String(e) })); }
    } catch { await new Promise((r) => setTimeout(r, 5000)); }
  }
})();

const shutdown = async () => {
  polling = false; briefing.stop(); manager.stop(); stopWorker();
  await app.close(); await brain.db.close();
  process.exit(0);
};
process.on("SIGINT", shutdown);
process.on("SIGTERM", shutdown);
