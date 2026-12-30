// Offline status only. Never print raw MCP configuration, headers or credentials.
import { execFileSync } from "node:child_process";
import { pathToFileURL } from "node:url";

export function check(run) {
  const feature = run(["features", "list"]).split(/\r?\n/).find(line => /^secret_auth_storage\s/.test(line));
  if (!feature) return "Unsupported CLI. Check the Codex version before changing settings.";
  if (!/\btrue\s*$/.test(feature)) return "Shared secret storage disabled. Review the setup guide.";
  const server = JSON.parse(run(["mcp", "list", "--json"])).find(s => s.name === "vantix");
  if (!server?.enabled) return "Install and enable Vantix Hub on this host.";
  if (server.transport?.url !== "https://app.vantixstrategies.com/api/mcp")
    return "Unexpected Vantix endpoint. Verify the plugin before connecting.";
  if (!["oauth", "o_auth"].includes(server.auth_status)) return "OAuth unavailable. Check the OS user, Codex home and credential store.";
  return null;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  try {
    const issue = check(args => execFileSync("codex", args, {
      encoding: "utf8", stdio: ["ignore", "pipe", "ignore"], timeout: 30000,
    }));
    console.log(issue ?? "Vantix OAuth recognized. Verify access with list_agents.");
    if (issue) process.exitCode = 1;
  } catch {
    console.error("Could not inspect Codex. Check PATH and support for codex mcp list --json.");
    process.exitCode = 2;
  }
}
