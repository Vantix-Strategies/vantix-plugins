// Offline status only. Never print raw MCP configuration, headers or credentials.
import { execFileSync } from "node:child_process";
import { pathToFileURL } from "node:url";

export function check(run) {
  const matches = JSON.parse(run(["mcp", "list", "--json"])).filter(s => s.name === "vantix");
  if (matches.length > 1) return "Multiple Vantix servers found. Resolve duplicate connections before signing in.";
  const [server] = matches;
  if (!server?.enabled) return "Install and enable Vantix Hub on this host.";
  if (server.transport?.url !== "https://app.vantixstrategies.com/api/mcp")
    return "Unexpected Vantix endpoint. Verify the plugin before connecting.";
  if (!["oauth", "o_auth"].includes(server.auth_status)) return "Reconnect Vantix Hub on this host. Use Codex Plugins or the scoped CLI login in README.md.";
  return null;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  try {
    const issue = check(args => execFileSync("codex", args, {
      encoding: "utf8", stdio: ["ignore", "pipe", "ignore"], timeout: 30000,
    }));
    console.log(issue ?? "OAuth recognized locally. Verify the v2 grant with list_agents and list_projects.");
    if (issue) process.exitCode = 1;
  } catch {
    console.error("Could not inspect Codex. Check PATH and support for codex mcp list --json.");
    process.exitCode = 2;
  }
}
