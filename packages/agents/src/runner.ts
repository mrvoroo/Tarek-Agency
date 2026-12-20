import { readFile } from "node:fs/promises";
import path from "node:path";
import { query } from "@anthropic-ai/claude-agent-sdk";
import { logger, type AgentName, type Config } from "@agency/shared";
import type { Brain } from "@agency/brain";
import { DEFINITIONS, REPO_ROOT, agentDir, type ModelTier } from "./definitions.js";
import { checkToolUse } from "./guard.js";
import { brainTools } from "./brain-tools.js";

/** What the agent process may see of the environment: no Telegram/DB/console/Jarvis secrets. */
function safeEnv(): Record<string, string> {
  const keep = ["PATH", "Path", "HOME", "USERPROFILE", "TMPDIR", "TEMP", "TMP", "LANG", "LC_ALL", "TZ", "SystemRoot", "ComSpec", "APPDATA", "LOCALAPPDATA", "NODE_ENV"];
  // npm lifecycle scripts never run inside agent sessions (a package could execute anything)
  return { ...Object.fromEntries(keep.filter((k) => process.env[k] !== undefined).map((k) => [k, process.env[k] as string])), npm_config_ignore_scripts: "true" };
}

const log = logger("runner");

export interface RunInput {
  agent: AgentName;
  prompt: string;
  taskId?: string;
  /** Extra folders the agent may write to (e.g. the client's workspace). */
  workspace?: string;
  /** Deterministic answer used when there is no API key (or in tests). */
  mock?: () => Promise<string> | string;
  tierOverride?: ModelTier;
}

export interface RunOutput {
  text: string;
  mode: "claude" | "mock";
  costUsd: number;
  status: "ok" | "error" | "budget_exceeded";
  error?: string;
}

export function modelFor(config: Config, tier: ModelTier) {
  return tier === "routine" ? config.MODEL_ROUTINE : tier === "review" ? config.MODEL_REVIEW : config.MODEL_WORK;
}

/** Runs one agent turn. Records tokens and cost in agent_runs. Mock mode when ANTHROPIC_API_KEY is missing. */
export async function runAgent(brain: Brain, config: Config, input: RunInput): Promise<RunOutput> {
  const def = DEFINITIONS[input.agent];
  const started = Date.now();
  const model = modelFor(config, input.tierOverride ?? def.tier);

  if (config.mock.claude) {
    const text = input.mock ? await input.mock() : `[mock ${input.agent}] ${input.prompt.slice(0, 120)}`;
    await brain.recordRun({ agent: input.agent, task_id: input.taskId, model: null, mode: "mock", status: "ok", duration_ms: Date.now() - started });
    return { text, mode: "mock", costUsd: 0, status: "ok" };
  }

  const spent = await brain.spendTodayUsd();
  if (spent >= config.DAILY_BUDGET_USD) {
    const error = `daily budget reached (${spent.toFixed(2)} / ${config.DAILY_BUDGET_USD} USD)`;
    await brain.recordRun({ agent: input.agent, task_id: input.taskId, model, mode: "claude", status: "budget_exceeded", error });
    return { text: "", mode: "claude", costUsd: 0, status: "budget_exceeded", error };
  }

  const cwd = agentDir(input.agent);
  const writeRoots = [input.workspace].filter(Boolean) as string[];
  const budget = Math.min(def.maxBudgetUsd, config.AGENT_MAX_BUDGET_USD, config.DAILY_BUDGET_USD - spent);
  let text = "", costUsd = 0, usage = { input: 0, output: 0, cacheRead: 0 }, status: RunOutput["status"] = "ok", error: string | undefined;

  try {
    const q = query({
      prompt: input.prompt,
      options: {
        cwd,
        model,
        additionalDirectories: writeRoots,
        settingSources: ["project"], // loads agents/<name>/CLAUDE.md and .claude/skills
        allowedTools: [...def.tools, "mcp__brain__*"],
        mcpServers: { brain: brainTools(brain, { agent: input.agent, taskId: input.taskId }) },
        maxTurns: def.maxTurns,
        maxBudgetUsd: budget,
        // Minimal env: the agent process never sees Telegram/DB/console/Jarvis secrets.
        env: { ...safeEnv(), ANTHROPIC_API_KEY: config.ANTHROPIC_API_KEY! } as Record<string, string>,
        canUseTool: async (toolName, toolInput) => {
          const r = checkToolUse(toolName, toolInput, { allowedTools: def.tools, writeRoots, bashAllow: def.bashAllow, readRoots: [cwd, path.join(REPO_ROOT, "skills")] });
          if (!r.allow) log.warn("tool denied", { agent: input.agent, toolName, reason: r.reason });
          return r.allow ? { behavior: "allow" } : { behavior: "deny", message: r.reason };
        },
      },
    });
    for await (const m of q) {
      if (m.type === "result") {
        costUsd = m.total_cost_usd ?? 0;
        const u = (m as { usage?: { input_tokens?: number; output_tokens?: number; cache_read_input_tokens?: number } }).usage;
        usage = { input: u?.input_tokens ?? 0, output: u?.output_tokens ?? 0, cacheRead: u?.cache_read_input_tokens ?? 0 };
        if (m.subtype === "success" && !m.is_error) text = m.result;
        else { status = m.subtype === "error_max_budget_usd" ? "budget_exceeded" : "error"; error = m.subtype; }
      }
    }
  } catch (e) {
    status = "error"; error = e instanceof Error ? e.message : String(e);
  }

  await brain.recordRun({
    agent: input.agent, task_id: input.taskId, model, mode: "claude", status, error,
    input_tokens: usage.input, output_tokens: usage.output, cache_read_tokens: usage.cacheRead, cost_usd: costUsd, duration_ms: Date.now() - started,
  });
  if (status !== "ok") log.error("agent run failed", { agent: input.agent, error });
  return { text, mode: "claude", costUsd, status, error };
}

/** Reads an agent's CLAUDE.md (for prompts built outside the SDK, e.g. one-shot Haiku calls). */
export const agentInstructions = (agent: AgentName) => readFile(path.join(agentDir(agent), "CLAUDE.md"), "utf8").catch(() => "");
