// Supply the connected client's callTool function. No credential storage or transport here.
import { mapping, projectFor } from "../plugins/vantix-hub/hooks/project.mjs";

const events = new Map(Object.entries({
  SessionStart: "start", UserPromptSubmit: "prompt", PostToolUse: "pulse",
  Stop: "stop", SessionEnd: "stop", SubagentStart: "childStart", SubagentStop: "childStop",
}));

export async function syncEvent(callTool, platform, input, { enabled = false, projects = mapping() } = {}) {
  const event = events.get(input.hook_event_name);
  if (!enabled || input.private || !event) return;
  const args = { platform, event, sessionId: input.session_id };
  if (event.startsWith("child")) args.childId = input.agent_id;
  if (input.cwd) args.project = projectFor(input.cwd, projects);
  const result = await callTool({ name: "sync_session", arguments: args });
  if (!result || result.isError) throw Error("Vantix sync unavailable");
  return result;
}
