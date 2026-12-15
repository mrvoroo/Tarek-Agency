import { readdir, readFile, mkdir } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import path from "node:path";
import { logger } from "@agency/shared";

const log = logger("brain");

/** The smallest interface both Postgres (pg) and PGlite satisfy. Always use $1 placeholders. */
export interface Db {
  query<T = Record<string, unknown>>(sql: string, params?: unknown[]): Promise<T[]>;
  exec(sql: string): Promise<void>;
  close(): Promise<void>;
  kind: "postgres" | "pglite";
}

export async function openDb(opts: { url?: string; pgliteDir?: string; memory?: boolean }): Promise<Db> {
  if (opts.url) {
    const { default: pg } = await import("pg");
    const pool = new pg.Pool({ connectionString: opts.url, max: 5 });
    return {
      kind: "postgres",
      query: async (sql, params) => (await pool.query(sql, params as unknown[])).rows,
      exec: async (sql) => { await pool.query(sql); },
      close: () => pool.end(),
    };
  }
  const { PGlite } = await import("@electric-sql/pglite");
  let dir: string | undefined;
  if (!opts.memory) { dir = path.resolve(opts.pgliteDir || "./data/brain"); await mkdir(dir, { recursive: true }); }
  const db = new PGlite(dir);
  log.info("using embedded PGlite database", { dir: dir ?? "memory" });
  return {
    kind: "pglite",
    query: async (sql, params) => (await db.query(sql, params as unknown[])).rows as never,
    exec: async (sql) => { await db.exec(sql); },
    close: () => db.close(),
  };
}

const MIGRATIONS = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../migrations");

export async function migrate(db: Db) {
  await db.exec(`CREATE TABLE IF NOT EXISTS schema_migrations (name TEXT PRIMARY KEY, applied_at TIMESTAMPTZ NOT NULL DEFAULT now())`);
  const done = new Set((await db.query<{ name: string }>(`SELECT name FROM schema_migrations`)).map((r) => r.name));
  const files = (await readdir(MIGRATIONS)).filter((f) => f.endsWith(".sql")).sort();
  for (const f of files) {
    if (done.has(f)) continue;
    await db.exec(await readFile(path.join(MIGRATIONS, f), "utf8"));
    await db.query(`INSERT INTO schema_migrations (name) VALUES ($1)`, [f]);
    log.info("migration applied", { file: f });
  }
}
