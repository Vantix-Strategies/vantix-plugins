import { payload } from "../plugins/vantix-hub/hooks/event.mjs";

export async function syncEvent(callTool, platform, input, { enabled, shareTitles } = {}) {
  const args = await payload(platform, input, { enabled, shareTitles });
  if (!args) return;
  const result = await callTool({ name: "sync_session", arguments: args });
  if (!result || result.isError) throw Error("Vantix sync unavailable");
  return result;
}
