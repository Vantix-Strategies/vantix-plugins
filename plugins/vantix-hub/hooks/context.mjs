import { readFileSync } from "node:fs";
import { context, mapping, threadTitle } from "./project.mjs";

try {
  const input = JSON.parse(readFileSync(0, "utf8"));
  const hookEventName = input.hook_event_name ?? "SessionStart";
  const message = context(input, mapping(), threadTitle(input));
  if (message) console.log(JSON.stringify({
    hookSpecificOutput: { hookEventName, additionalContext: message },
  }));
} catch { /* Never echo raw hook input. */ }
