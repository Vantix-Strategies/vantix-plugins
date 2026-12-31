import { setTimeout as wait } from "node:timers/promises";
import { membership, nativeProject, savedDesktopChat, threadTitle } from "./project.mjs";

const events = new Map(Object.entries({
  SessionStart: "start", UserPromptSubmit: "prompt", PostToolUse: "pulse",
  Stop: "stop", SessionEnd: "stop", SubagentStart: "childStart", SubagentStop: "childStop",
  ThreadRenamed: "start", ConversationRenamed: "start",
}));
const valid = id => typeof id === "string" && /^[a-zA-Z0-9_-]{1,128}$/.test(id);

export async function payload(platform, input, { enabled, shareTitles, home, originator } = {}) {
  const event = events.get(input.hook_event_name);
  if (enabled !== true || !event || input.private || input.excluded || input.paused ||
      input.tracking_enabled === false || !valid(input.session_id)) return;
  const args = { platform, event, sessionId: input.session_id };
  // Keep platform stable: it is part of the Hub session and project keys.
  if (platform === "Codex" && (originator === "Codex Desktop" || originator === "Codex Cloud"))
    args.source = originator.slice("Codex ".length);
  const desktop = args.source === "Desktop";
  // A Desktop chat owns one root. Child lifecycle IDs and transient turns
  // must never cause Hub to allocate additional rows.
  if (desktop && (event.startsWith("child") || input.ephemeral || input.is_ephemeral)) return;
  const allowedTitle = shareTitles === true && !input.sensitive && !input.title_sensitive;
  let saved = !desktop || await savedDesktopChat(home, input.session_id);
  let title = saved && allowedTitle && !event.startsWith("child") ? threadTitle(input, home) : undefined;
  // Both persistence and title publication can race the first Stop. Keep the
  // wait inside the 13s budget (the bridge uses at most 10s) and sync once.
  if (desktop && input.hook_event_name === "Stop") {
    for (const delay of [100, 200, 400, 800]) {
      if (saved && (!allowedTitle || title)) break;
      await wait(delay);
      if (!saved) saved = await savedDesktopChat(home, input.session_id);
      if (saved && allowedTitle) title = threadTitle(input, home);
    }
  }
  if (!saved) return;
  if (event.startsWith("child")) {
    if (!valid(input.agent_id)) return;
    return { ...args, childId: input.agent_id };
  }
  if (title) args.title = title;
  const project = membership(input.project) ?? (home && await nativeProject(home, input.session_id, desktop ? input.cwd : undefined));
  return { ...args, ...project };
}
