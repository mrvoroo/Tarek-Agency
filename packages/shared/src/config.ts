import { z } from "zod";

/**
 * All configuration comes from environment variables (.env on the server, .env.local in dev).
 * Every external service is optional: without its key the matching module runs in MOCK mode,
 * so the whole system starts and can be tested locally with zero accounts.
 */
const blank = (v: unknown) => (typeof v === "string" && v.trim() === "" ? undefined : v);
const opt = () => z.preprocess(blank, z.string().optional());

const schema = z.object({
  NODE_ENV: z.enum(["development", "production", "test"]).default("development"),
  PORT: z.coerce.number().default(8080),
  PUBLIC_BASE_URL: z.preprocess(blank, z.string().url().default("http://localhost:8080")),
  TIMEZONE: z.string().default("Europe/Berlin"),

  // Database: a postgres:// URL in production, or nothing for an embedded PGlite file DB.
  DATABASE_URL: opt(),
  PGLITE_DIR: z.string().default("./data/brain"),

  // Claude. Without a key, agents run in mock mode.
  ANTHROPIC_API_KEY: opt(),
  MODEL_ROUTINE: z.string().default("claude-haiku-5-5"),
  MODEL_WORK: z.string().default("claude-sonnet-5-5"),
  MODEL_REVIEW: z.string().default("claude-opus-5-5"),
  AGENT_MAX_BUDGET_USD: z.coerce.number().default(2),
  DAILY_BUDGET_USD: z.coerce.number().default(5),

  // Telegram. Without a token, messages go to the console and the `outbox` table.
  TELEGRAM_BOT_TOKEN: opt(),
  TELEGRAM_WEBHOOK_SECRET: opt(),
  TELEGRAM_OWNER_CHAT_ID: opt(), // Tarek: business approvals + morning briefing
  TELEGRAM_DEV_CHAT_ID: opt(), // Ahmad: technical approvals + alerts

  // ElevenLabs (Jarvis voice). Without a key, voice is skipped and the briefing goes as text.
  ELEVENLABS_API_KEY: opt(),
  ELEVENLABS_VOICE_ID: opt(),
  ELEVENLABS_MODEL_ID: z.string().default("eleven_multilingual_v2"),
  ELEVENLABS_AGENT_ID: opt(),
  ELEVENLABS_PHONE_NUMBER_ID: opt(), // only if Tarek chooses real phone calls later
  JARVIS_TOOL_SECRET: opt(), // shared secret ElevenLabs sends to /jarvis/tools/*
  OWNER_PHONE_E164: opt(),

  // Briefing schedule (cron, in TIMEZONE)
  BRIEFING_CRON: z.string().default("0 8 * * 1-6"),

  // Console (apps/console). Without a secret, sessions are signed with a random key per start (fine on the laptop).
  CONSOLE_SECRET: opt(),
  CONSOLE_OWNER_EMAIL: opt(), // first start: creates Tarek's owner account if no console user exists yet
  CONSOLE_OWNER_PASSWORD: opt(),
  CONSOLE_REQUIRE_REVIEW: z.preprocess(blank, z.enum(["0", "1"]).default("0")), // 1 = a reviewer must check before the final yes
  TRUST_PROXY: z.preprocess(blank, z.enum(["0", "1"]).default("0")), // 1 = behind Caddy (one proxy hop): trust its X-Forwarded-For
  CONSOLE_DIST: z.string().default("./apps/console/dist"),

  // Forms (lead webhook for client sites)
  FORMS_WEBHOOK_SECRET: opt(),

  // Web builder / QA
  WORKSPACES_DIR: z.string().default("./workspaces"),
  BROWSER_EXECUTABLE: opt(), // e.g. C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe
  PREVIEW_BASE_URL: opt(), // e.g. https://preview.example.de
});

export type Config = z.infer<typeof schema> & { mock: { claude: boolean; telegram: boolean; voice: boolean; db: boolean } };

export function loadConfig(env: NodeJS.ProcessEnv = process.env): Config {
  const c = schema.parse(env);
  return {
    ...c,
    mock: {
      claude: !c.ANTHROPIC_API_KEY,
      telegram: !c.TELEGRAM_BOT_TOKEN,
      voice: !c.ELEVENLABS_API_KEY,
      db: !c.DATABASE_URL,
    },
  };
}
