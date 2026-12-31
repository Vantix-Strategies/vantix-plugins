import { readFileSync } from "node:fs";
import { pathToFileURL } from "node:url";
import { checkDiscovery } from "./check-discovery.mjs";

const read = path => readFileSync(new URL(path, import.meta.url), "utf8");
const server = JSON.parse(read("../plugins/vantix-hub/.mcp.json")).mcpServers.vantix;
export const rule = read("./cloud-instructions.txt").trim();
const legacyRules = [read("./cloud-v1.txt").trim(), read("./cloud-v2.txt").trim(), read("./cloud-v3.txt").trim()];
const scopes = ["agents:read", "projects:read", "updates:read", "sessions:write", "sessions:heartbeat"];

export function compose(existing, mode) {
  if (!["enable", "remove"].includes(mode)) throw Error("Expected enable or remove");
  // Match exact releases only. Any extra or edited tracking block remains
  // visible to the duplicate check, so personal rules are never overwritten.
  const block = legacyRules.find(old => existing.includes(old)) ?? rule;
  const parts = existing.split(block);
  if (parts.length > 2 || parts.some(part => /\[\/?Vantix Cloud tracking/i.test(part)))
    throw Error("Review duplicate or modified Vantix tracking instructions before continuing");
  if (mode === "remove") return parts.length === 1 ? existing : parts[0].replace(/\n\n$/, "") + parts[1];
  if (parts.length === 2) return parts[0] + rule + parts[1];
  return (existing ? existing + "\n\n" : "") + rule;
}

export async function prepare(existing, mode, discover = () => checkDiscovery(fetch, scopes)) {
  const result = compose(existing, mode);
  if (mode === "enable") {
    const trackingScopes = server.scopes.filter(scope => scope !== "pages:read" && scope !== "pages:write");
    if (trackingScopes.length !== scopes.length || !scopes.every(s => trackingScopes.includes(s)))
      throw Error("Unexpected OAuth permissions");
    await discover();
  }
  return result;
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  const [, , mode, input] = process.argv;
  const existing = input === "--stdin" ? readFileSync(0, "utf8") : "";
  if (process.argv.length > 5 || (input && input !== "--stdin") || (mode === "remove" && !input))
    throw Error("Usage: node setup/cloud.mjs enable [--stdin] or remove --stdin");
  const output = await prepare(existing, mode);
  if (mode === "enable") console.error([
    "Connect Vantix Hub MCP once at https://chatgpt.com/plugins using Add custom MCP server.",
    server.url, "OAuth with CIMD. Select only " + scopes.join(", "),
    "Team-visible tracking starts after saving in Personalization → Codex custom instructions.",
    "Preserve any existing instructions. Never paste into a chat.",
  ].join("\n"));
  process.stdout.write(output);
}
