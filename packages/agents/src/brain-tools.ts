import { createSdkMcpServer, tool } from "@anthropic-ai/claude-agent-sdk";
import { z } from "zod";
import { AGENTS, type AgentName } from "@agency/shared";
import type { Brain } from "@agency/brain";

const ok = (v: unknown) => ({ content: [{ type: "text" as const, text: JSON.stringify(v) }] });

/**
 * The agents' only door to the outside world. There is no send_email / publish / pay tool:
 * an agent can only ASK for those through request_approval, and code runs them after a human says yes.
 */
export function brainTools(brain: Brain, ctx: { agent: AgentName; taskId?: string }) {
  return createSdkMcpServer({
    name: "brain",
    version: "0.1.0",
    tools: [
      tool("create_task", "Hand work to another agent.", {
        owner_agent: z.enum(AGENTS), type: z.string(), payload: z.record(z.string(), z.unknown()).optional(), priority: z.number().int().min(1).max(9).optional(),
      }, async (a) => ok(await brain.createTask({ ...a, created_by: ctx.agent }))),

      tool("request_approval", "Ask a human before any external action (send to client, publish, launch ads, money). approver: tarek for business/client/money/legal, ahmad for technical.", {
        action: z.string(), summary: z.string().describe("One line in Egyptian Arabic for the approver"), payload: z.record(z.string(), z.unknown()), approver: z.enum(["tarek", "ahmad"]),
      }, async (a) => ok(await brain.requestApproval({ ...a, requested_by: ctx.agent, task_id: ctx.taskId }))),

      tool("needs_information", "Stop because information is missing. Never guess facts.", {
        missing: z.array(z.string()), question: z.string(),
      }, async (a) => { if (ctx.taskId) await brain.finishTask(ctx.taskId, "needs_information", a); return ok({ recorded: true }); }),

      tool("log", "Write one line to today's log (used in the morning briefing).", { summary: z.string() },
        async (a) => { await brain.log(ctx.agent, a.summary); return ok({ logged: true }); }),

      tool("save_artifact", "Register a file you produced (copy, screenshot, csv, pdf, site).", {
        kind: z.string(), path: z.string(), project_id: z.string().optional(), meta: z.record(z.string(), z.unknown()).optional(),
      }, async (a) => { await brain.saveArtifact({ ...a, task_id: ctx.taskId }); return ok({ saved: true }); }),
    ],
  });
}
