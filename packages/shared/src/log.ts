/** Tiny structured logger. Never pass secrets or personal data (names, phones, emails) into it. */
type Level = "debug" | "info" | "warn" | "error";
const order: Record<Level, number> = { debug: 10, info: 20, warn: 30, error: 40 };
const min = order[(process.env.LOG_LEVEL as Level) || "info"] ?? 20;

function emit(level: Level, scope: string, msg: string, data?: Record<string, unknown>) {
  if (order[level] < min) return;
  const line = { t: new Date().toISOString(), level, scope, msg, ...data };
  (level === "error" ? console.error : console.log)(JSON.stringify(line));
}

export const logger = (scope: string) => ({
  debug: (m: string, d?: Record<string, unknown>) => emit("debug", scope, m, d),
  info: (m: string, d?: Record<string, unknown>) => emit("info", scope, m, d),
  warn: (m: string, d?: Record<string, unknown>) => emit("warn", scope, m, d),
  error: (m: string, d?: Record<string, unknown>) => emit("error", scope, m, d),
});
