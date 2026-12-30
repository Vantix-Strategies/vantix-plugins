import { readFileSync } from "node:fs";
import { context, mapping } from "./project.mjs";

try {
  const message = context(JSON.parse(readFileSync(0, "utf8")), mapping());
  if (message) console.log(JSON.stringify({
    hookSpecificOutput: { hookEventName: "SessionStart", additionalContext: message },
  }));
} catch { /* Never echo raw hook input. */ }
