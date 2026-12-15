import path from "node:path";

/**
 * Decides whether an agent may use a tool with the given input.
 * Pure function so it can be unit-tested. Used as the Agent SDK `canUseTool` callback.
 */
export function checkToolUse(
  toolName: string,
  input: Record<string, unknown>,
  rules: { allowedTools: string[]; writeRoots: string[]; bashAllow?: string[] },
): { allow: true } | { allow: false; reason: string } {
  if (toolName.startsWith("mcp__brain__")) return { allow: true }; // our own tools, already gated
  if (toolName === "Skill") return { allow: true };
  if (!rules.allowedTools.includes(toolName)) return { allow: false, reason: `tool ${toolName} is not allowed for this agent` };

  if (["Write", "Edit", "NotebookEdit"].includes(toolName)) {
    const p = String(input.file_path ?? input.notebook_path ?? "");
    if (!p) return { allow: false, reason: "no file path" };
    if (!insideAny(p, rules.writeRoots)) return { allow: false, reason: `writes are limited to the project workspace` };
    if (/(^|[\\/])\.env(\.|$)/.test(p)) return { allow: false, reason: "agents never touch .env files" };
  }

  if (toolName === "Bash") {
    const cmd = String(input.command ?? "").trim();
    if (/[;&|`$<>]/.test(cmd)) return { allow: false, reason: "chained or redirected shell commands are not allowed" };
    if (!(rules.bashAllow ?? []).some((p) => cmd === p || cmd.startsWith(p + " "))) return { allow: false, reason: `command not on the allow list: ${cmd.slice(0, 60)}` };
  }
  return { allow: true };
}

export function insideAny(p: string, roots: string[]) {
  const abs = path.resolve(p);
  return roots.some((r) => {
    const rel = path.relative(path.resolve(r), abs);
    return rel === "" || (!rel.startsWith("..") && !path.isAbsolute(rel));
  });
}
