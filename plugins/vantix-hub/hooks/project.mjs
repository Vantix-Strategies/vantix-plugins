import { readFileSync, lstatSync } from "node:fs";
import { homedir } from "node:os";
import { dirname, join, resolve } from "node:path";

export function projectFor(cwd, config) {
  let dir = resolve(cwd);
  let repository;
  let found = false;
  while (true) {
    if (Object.hasOwn(config, dir)) {
      const label = config[dir];
      return typeof label === "string" && /^[A-Za-z0-9][A-Za-z0-9 _-]{0,79}$/.test(label) ? label : undefined;
    }
    // Only recognize known team repositories. Never derive a label from arbitrary path text.
    if (!found && lstatSync(join(dir, ".git"), { throwIfNoEntry: false })?.isDirectory()) {
      found = true;
      try {
        const file = join(dir, ".git", "config");
        const stat = lstatSync(file);
        if (!stat.isFile() || stat.size > 65536) return;
        const config = readFileSync(file, "utf8");
        const origin = config.split(/^\[remote "origin"\]\s*$/mi)[1]?.split(/^\[/m)[0];
        const repo = origin?.match(/^\s*url\s*=\s*(?:https:\/\/github\.com\/|git@github\.com:)Vantix-Strategies\/vantix-(hub|plugins)(?:\.git)?\s*$/mi)?.[1];
        if (repo) repository = repo.toLowerCase() === "hub" ? "Vantix Hub" : "Vantix Plugins";
      } catch { /* Worktrees and inaccessible repositories can use explicit mapping. */ }
    }
    if (dirname(dir) === dir) return repository;
    dir = dirname(dir);
  }
}

export function mapping() {
  try {
    return JSON.parse(readFileSync(join(homedir(), ".vantix-projects.json"), "utf8"));
  } catch { return {}; }
}

export function context(input, config) {
  if (!/^[a-zA-Z0-9_-]{1,128}$/.test(input.session_id ?? "") || !input.cwd) return;
  const project = projectFor(input.cwd, config);
  const args = { sessionId: input.session_id, platform: "Codex", event: "milestone", project };
  return "Vantix Hub automatic session. Keep this identifier private. If tracking is authorized, use sync_session with " +
    JSON.stringify(args) + " to assign the approved project and report meaningful milestones. " +
    "Use only predefined activity categories, truthful progress and status. Never call start_session for this thread. " +
    "Do not infer or send paths, prompts, repository contents or customer data.";
}
