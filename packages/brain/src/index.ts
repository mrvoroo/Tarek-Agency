export * from "./db.js";
export * from "./brain.js";

import { loadConfig, type Config } from "@agency/shared";
import { openDb, migrate } from "./db.js";
import { Brain } from "./brain.js";

/** Opens the database from config (Postgres if DATABASE_URL is set, else embedded PGlite) and runs migrations. */
export async function openBrain(config: Config = loadConfig(), opts: { memory?: boolean } = {}) {
  const db = await openDb({ url: config.DATABASE_URL, pgliteDir: config.PGLITE_DIR, memory: opts.memory });
  await migrate(db);
  return new Brain(db);
}
