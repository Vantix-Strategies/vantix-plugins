import { membership, nativeProject, threadTitle } from "./project.mjs";

const events = new Map(Object.entries({
  SessionStart: "start", UserPromptSubmit: "prompt", PostToolUse: "pulse",
  Stop: "stop", SessionEnd: "stop", SubagentStart: "childStart", SubagentStop: "childStop",
  ThreadRenamed: "start", ConversationRenamed: "start",
}));
const valid = id => typeof id === "string" && /^[a-zA-Z0-9_-]{1,128}$/.test(id);

export async function payload(platform, input, { enabled, shareTitles, home } = {}) {
  const event = events.get(input.hook_event_name);
  if (enabled !== true || !event || input.private || input.excluded || input.paused ||
      input.tracking_enabled === false || !valid(input.session_id)) return;
  const args = { platform, event, sessionId: input.session_id };
  if (event.startsWith("child")) {
    if (!valid(input.agent_id)) return;
    return { ...args, childId: input.agent_id };
  }
  if (shareTitles === true && !input.sensitive && !input.title_sensitive) {
    const title = threadTitle(input, home);
    if (title) args.title = title;
  }
  const project = home ? await nativeProject(home, input.session_id) : membership(input.project);
  return { ...args, ...project };
}
