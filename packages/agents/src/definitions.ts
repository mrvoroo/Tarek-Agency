import path from "node:path";
import { fileURLToPath } from "node:url";
import type { AgentName } from "@agency/shared";

export const REPO_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../..");
export const agentDir = (name: AgentName) => path.join(REPO_ROOT, "agents", name);

/** Which model tier a run uses. Routine = Haiku (cheap), work = Sonnet, review = Opus (only where judgment matters). */
export type ModelTier = "routine" | "work" | "review";

export interface AgentDefinition {
  name: AgentName;
  tier: ModelTier;
  /** Built-in Claude Code tools the agent may use. External actions are never here: they go through request_approval. */
  tools: string[];
  /** Shell commands allowed when "Bash" is in tools (prefix match). */
  bashAllow?: string[];
  maxTurns: number;
  /** Per-run cap; the global AGENT_MAX_BUDGET_USD is the upper limit. */
  maxBudgetUsd: number;
}

const READ = ["Read", "Glob", "Grep"];
const WRITE = [...READ, "Write", "Edit"];

export const DEFINITIONS: Record<AgentName, AgentDefinition> = {
  jarvis: { name: "jarvis", tier: "routine", tools: READ, maxTurns: 6, maxBudgetUsd: 0.1 },
  inbox: { name: "inbox", tier: "routine", tools: READ, maxTurns: 6, maxBudgetUsd: 0.05 },
  sales: { name: "sales", tier: "work", tools: [...WRITE, "WebFetch"], maxTurns: 20, maxBudgetUsd: 0.5 },
  "web-builder": {
    name: "web-builder", tier: "work", tools: [...WRITE, "Bash"], maxTurns: 60, maxBudgetUsd: 2,
    bashAllow: ["npm install", "npm ci", "npm run build", "npm run lint", "npx tsc --noEmit", "npx next build", "node --version", "ls", "dir"],
  },
  marketing: { name: "marketing", tier: "work", tools: [...WRITE, "WebFetch"], maxTurns: 30, maxBudgetUsd: 1 },
  "qa-delivery": { name: "qa-delivery", tier: "review", tools: READ, maxTurns: 10, maxBudgetUsd: 0.5 },
  finance: { name: "finance", tier: "routine", tools: READ, maxTurns: 8, maxBudgetUsd: 0.1 },
  "client-success": { name: "client-success", tier: "work", tools: WRITE, maxTurns: 15, maxBudgetUsd: 0.3 },
};
