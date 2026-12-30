import { readFileSync } from "node:fs";
import { homedir } from "node:os";
import { join } from "node:path";
import { context, nativeProject, threadTitle } from "./project.mjs";
import { deliver } from "./bridge.mjs";

async function main() {
  if (process.env.VANTIX_PROJECT_BRIDGE) return;
  const input = JSON.parse(readFileSync(0, "utf8"));
  const { session_id: id, hook_event_name: event } = input;
  if (typeof id !== "string" || !/^[a-zA-Z0-9_-]{1,128}$/.test(id)) return;
  if (event === "SessionStart" || event === "UserPromptSubmit") console.log(JSON.stringify({
    hookSpecificOutput: { hookEventName: event, additionalContext: context(input, threadTitle(input)) },
  }));
  const fields = await nativeProject(process.env.CODEX_HOME || join(homedir(), ".codex"), id);
  if (fields) await deliver({ sessionId: id, platform: "Codex", event: "start", ...fields });
}
main().catch(() => console.error("Vantix project sync unavailable. Retrying on the next prompt."));
