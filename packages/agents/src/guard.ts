import path from "node:path";

/**
 * Decides whether an agent may use a tool with the given input.
 * Pure function so it can be unit-tested. Used as the Agent SDK `canUseTool` callback.
 */
export function checkToolUse(
  toolName: string,
  input: Record<string, unknown>,
  rules: { allowedTools: string[]; writeRoots: string[]; bashAllow?: string[]; readRoots?: string[] },
): { allow: true } | { allow: false; reason: string } {
  if (toolName.startsWith("mcp__brain__")) return { allow: true }; // our own tools, already gated
  if (toolName === "Skill") return { allow: true };
  if (!rules.allowedTools.includes(toolName)) return { allow: false, reason: `tool ${toolName} is not allowed for this agent` };

  if (["Write", "Edit", "NotebookEdit"].includes(toolName)) {
    const p = String(input.file_path ?? input.notebook_path ?? "");
    if (!p) return { allow: false, reason: "no file path" };
    if (!insideAny(p, rules.writeRoots)) return { allow: false, reason: `writes are limited to the project workspace` };
    if (SECRET_PATH.test(p)) return { allow: false, reason: "agents never touch .env or secret files" };
    // build scripts and dependencies decide what `npm run build` executes: agents may not change them
    if (/(^|[\\/])(package\.json|package-lock\.json|npm-shrinkwrap\.json|yarn\.lock|pnpm-lock\.yaml|\.npmrc)$|(^|[\\/])node_modules([\\/]|$)/.test(p)) return { allow: false, reason: "agents may not change package.json, lockfiles or node_modules" };
  }

  // Reads are limited too: agent folder + workspace (+ skills). Never secrets, never /proc.
  if (["Read", "Glob", "Grep"].includes(toolName) && rules.readRoots) {
    const p = String(input.file_path ?? input.path ?? input.pattern ?? "");
    const target = toolName === "Glob" && !path.isAbsolute(p) ? "" : p;
    if (SECRET_PATH.test(p) || /^\/proc(\/|$)|^\/(etc|root|sys|dev)(\/|$)/.test(p)) return { allow: false, reason: "agents never read secrets or system files" };
    if (target && !insideAny(target, [...rules.readRoots, ...rules.writeRoots])) return { allow: false, reason: "reads are limited to the agent folder and the project workspace" };
  }

  if (toolName === "Bash") {
    const cmd = String(input.command ?? "").trim();
    if (/[;&|`$<>\\\r\n\0(){}*?]/.test(cmd)) return { allow: false, reason: "chained or redirected shell commands are not allowed" };
    // installs only exactly as listed: an extra argument could pull in any package
    if (/^npm\s+(i|install|ci|add)\b/.test(cmd) && !(rules.bashAllow ?? []).includes(cmd)) return { allow: false, reason: "only a plain npm install / npm ci is allowed" };
    if (!(rules.bashAllow ?? []).some((p) => cmd === p || cmd.startsWith(p + " "))) return { allow: false, reason: `command not on the allow list: ${cmd.slice(0, 60)}` };
  }
  return { allow: true };
}

const SECRET_PATH = /(^|[\\/])\.env(\.|$|[\\/])|(^|[\\/])(\.ssh|\.aws|\.npmrc|\.git-credentials|credentials\.json|id_rsa)([\\/]|$)|\*\*\/\.env/i;

export function insideAny(p: string, roots: string[]) {
  const abs = path.resolve(p);
  return roots.some((r) => {
    const rel = path.relative(path.resolve(r), abs);
    return rel === "" || (!rel.startsWith("..") && !path.isAbsolute(rel));
  });
}
