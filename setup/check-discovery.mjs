import { readFileSync } from "node:fs";
import { pathToFileURL } from "node:url";

const origin = "https://app.vantixstrategies.com";
const config = JSON.parse(readFileSync(new URL("../plugins/vantix-hub/.mcp.json", import.meta.url), "utf8"));

export async function checkDiscovery(send = fetch, requiredScopes = config.mcpServers.vantix.scopes) {
  const server = config.mcpServers.vantix;
  if (server.url !== origin + "/api/mcp") throw Error("Unexpected MCP endpoint");
  async function metadata(path) {
    const response = await send(origin + path, {
      credentials: "omit", redirect: "error", signal: AbortSignal.timeout(10000),
    });
    if (!response.ok) throw Error("Discovery failed");
    return response.json();
  }
  const [resource, auth] = await Promise.all([
    metadata("/.well-known/oauth-protected-resource/api/mcp"),
    metadata("/.well-known/oauth-authorization-server"),
  ]);
  if (resource.resource !== server.url || !resource.authorization_servers?.includes(origin) ||
      auth.issuer !== origin || auth.registration_endpoint !== origin + "/oauth/register" ||
      auth.authorization_endpoint !== origin + "/oauth/authorize" || auth.token_endpoint !== origin + "/oauth/token" ||
      auth.authorization_response_iss_parameter_supported !== true ||
      !auth.code_challenge_methods_supported?.includes("S256") ||
      !auth.token_endpoint_auth_methods_supported?.includes("none")) throw Error("Incompatible OAuth metadata");
  for (const doc of [resource, auth]) {
    if (!Array.isArray(doc.scopes_supported) || !requiredScopes.every(s => doc.scopes_supported.includes(s)))
      throw Error("Missing Vantix permissions");
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  try {
    await checkDiscovery();
    console.log("Hub OAuth discovery matches the plugin. User access has not been tested.");
  } catch {
    console.error("Vantix Hub discovery failed. Check network access and the deployed OAuth configuration.");
    process.exitCode = 1;
  }
}
